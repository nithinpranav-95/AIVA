import { createAnthropic } from "@ai-sdk/anthropic";
import { GatewayError, streamResponse, type ResponsesInputItem, type OpenAIAstraResponsesFields } from "@lovable.dev/ai-gateway";
import { asSchema, convertToModelMessages, createUIMessageStream, createUIMessageStreamResponse, isStepCount, streamText, type LanguageModel, type ToolSet, type UIMessage } from "ai";
import { canUseAnthropicFallback, safeAiError } from "./ai-fallback";

function gatewayHistory(messages: UIMessage[]): ResponsesInputItem[] {
  const input: ResponsesInputItem[] = [];
  for (const message of messages.slice(-25)) {
    for (const part of message.parts) {
      if (part.type === "text") {
        input.push({ role: message.role, content: part.text });
      } else if ((part.type.startsWith("tool-") || part.type === "dynamic-tool") && "state" in part && part.state === "output-available" && "toolCallId" in part && "input" in part && "output" in part) {
        const name = "toolName" in part ? String(part.toolName) : part.type.slice(5);
        input.push({ type: "function_call", call_id: part.toolCallId, name, arguments: JSON.stringify(part.input) });
        input.push({ type: "function_call_output", call_id: part.toolCallId, output: JSON.stringify(part.output) });
      }
    }
  }
  return input;
}

export function createAssistantResponse(request: Request, messages: UIMessage[], system: string, tools: ToolSet): Response {
  const stream = createUIMessageStream({
    originalMessages: messages,
    onError: safeAiError,
    execute: async ({ writer }) => {
      let started = false;
      const input = gatewayHistory(messages);
      const definitions: NonNullable<OpenAIAstraResponsesFields["tools"]> = await Promise.all(
        Object.entries(tools).map(async ([name, tool]) => ({
          type: "function" as const,
          name,
          description: typeof tool.description === "string" ? tool.description : name,
          parameters: { ...(await asSchema(tool.inputSchema).jsonSchema) },
          strict: false,
        })),
      );
      try {
        for (let step = 0; step < 12; step++) {
          request.signal.throwIfAborted();
          const runId = request.headers.get("X-Lovable-AIG-Run-ID");
          const events = await streamResponse({
            model: "openai/gpt-6-astra",
            instructions: system,
            input,
            tools: definitions,
            include: ["reasoning.encrypted_content"],
          }, { signal: request.signal, ...(runId ? { runId } : {}) });
          const calls: { name: string; call_id: string; arguments: string }[] = [];
          const textIds = new Set<string>();
          let completed = false;
          for await (const event of events) {
            // A credit rejection may arrive inside SSE; lifecycle events alone are not execution.
            if (event.type === "response.output_text.delta") {
              started = true;
              if (!textIds.has(event.item_id)) {
                if (textIds.size === 0) writer.write({ type: "start-step" });
                textIds.add(event.item_id);
                writer.write({ type: "text-start", id: event.item_id });
              }
              writer.write({ type: "text-delta", id: event.item_id, delta: event.delta });
            } else if (event.type === "response.output_item.done") {
              started = true;
              const item = event.item;
              if (item.type === "function_call") {
                calls.push(item);
                input.push({ type: "function_call", name: item.name, call_id: item.call_id, arguments: item.arguments });
              } else if (item.type === "message") {
                input.push({ role: "assistant", content: item.content });
              } else if (item.type === "reasoning") {
                input.push(item);
              }
            } else if (event.type === "response.completed") {
              completed = true;
              if (event.response.status !== "completed") throw new Error("AI response was incomplete");
            }
          }
          for (const id of textIds) writer.write({ type: "text-end", id });
          if (!completed) throw new Error("AI stream ended without completion");
          if (calls.length === 0) {
            writer.write({ type: "finish-step" });
            writer.write({ type: "finish", finishReason: "stop" });
            return;
          }
          if (textIds.size === 0) writer.write({ type: "start-step" });
          await Promise.all(calls.map(async (call) => {
            request.signal.throwIfAborted();
            const tool = tools[call.name];
            if (!tool?.execute) throw new Error("Unknown tool requested");
            const parsedInput: unknown = JSON.parse(call.arguments);
            const schema = asSchema(tool.inputSchema);
            const validation = schema.validate ? await schema.validate(parsedInput) : { success: true as const, value: parsedInput };
            if (!validation.success) throw new Error("Invalid tool input");
            writer.write({ type: "tool-input-available", toolCallId: call.call_id, toolName: call.name, input: validation.value });
            const execute = tool.execute as (value: unknown, options: { toolCallId: string; messages: Awaited<ReturnType<typeof convertToModelMessages>>; abortSignal: AbortSignal }) => unknown;
            const output = await execute(validation.value, { toolCallId: call.call_id, messages: await convertToModelMessages(messages), abortSignal: request.signal });
            writer.write({ type: "tool-output-available", toolCallId: call.call_id, output });
            input.push({ type: "function_call_output", call_id: call.call_id, output: JSON.stringify(output) });
          }));
          writer.write({ type: "finish-step" });
        }
        writer.write({ type: "finish", finishReason: "tool-calls" });
      } catch (error) {
        if (error instanceof GatewayError) {
          console.error("AIVA gateway failure", { code: error.code, httpStatus: error.httpStatus, outcome: error.outcome, recovery: error.recovery, remote: error.remote, ids: error.ids });
        }
        if (!canUseAnthropicFallback(error, started, request.signal.aborted)) throw error;
        const key = process.env["ANTHROPIC_API_KEY"];
        if (!key) throw error;
        const anthropic = createAnthropic({ apiKey: key });
        const result = streamText({
          // The Anthropic provider is newer than the chat UI package type; runtime contract is compatible.
          model: anthropic("claude-sonnet-5-5") as unknown as LanguageModel,
          system,
          messages: await convertToModelMessages(messages.slice(-25)),
          tools,
          stopWhen: isStepCount(12),
          maxRetries: 0,
          abortSignal: request.signal,
        });
        writer.merge(result.toUIMessageStream({ originalMessages: messages, sendReasoning: true, onError: safeAiError }));
      }
    },
  });
  return createUIMessageStreamResponse({ stream });
}