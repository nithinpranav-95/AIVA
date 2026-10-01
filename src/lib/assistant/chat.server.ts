import { createOpenAI } from "@ai-sdk/openai";
import { convertToModelMessages, isStepCount, streamText, tool, type UIMessage } from "ai";
import { z } from "zod";

import {
  createLovableAiGatewayRunIdFetch,
  getLovableAiGatewayRunId,
  withLovableAiGatewayRunIdHeader,
} from "@/lib/ai/run-id.server";
import { createEvent, listEvents, searchEmails } from "./google.server";
import type { Task } from "./tasks";

const MODEL = "openai/gpt-6-astra";
const GATEWAY = "https://ai.gateway.lovable.dev/v1";

const bodySchema = z.object({
  messages: z.array(z.any()),
  tasks: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        done: z.boolean(),
        due: z.string().nullable().optional(),
        createdAt: z.string(),
      }),
    )
    .default([]),
  timeZone: z.string().default("UTC"),
  now: z.string().optional(),
});

export async function handleChat(request: Request) {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) return Response.json({ error: "AI is not configured" }, { status: 500 });

  let parsed: z.infer<typeof bodySchema>;
  try {
    parsed = bodySchema.parse(await request.json());
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  const messages = parsed.messages as UIMessage[];
  const tz = parsed.timeZone;
  const now = parsed.now ?? new Date().toISOString();
  let tasks: Task[] = [...parsed.tasks];

  const tools = {
    search_emails: tool({
      description:
        "Search the user's Gmail inbox. Use Gmail search syntax, e.g. 'is:unread newer_than:1d', 'in:inbox newer_than:7d', 'from:alice'. Returns sender, subject, date, snippet.",
      inputSchema: z.object({
        query: z.string().describe("Gmail search query"),
        maxResults: z.number().describe("How many emails, 1-25"),
      }),
      execute: async ({ query, maxResults }) => ({ emails: await searchEmails(query, maxResults) }),
    }),
    list_calendar_events: tool({
      description: "List events on the user's primary Google Calendar between two ISO 8601 datetimes.",
      inputSchema: z.object({
        timeMin: z.string().describe("ISO 8601 start, with offset"),
        timeMax: z.string().describe("ISO 8601 end, with offset"),
      }),
      execute: async ({ timeMin, timeMax }) => ({ events: await listEvents(timeMin, timeMax, tz) }),
    }),
    book_calendar_slot: tool({
      description:
        "Create an event on the user's Google Calendar. Only call after the user explicitly confirmed the exact title and time.",
      inputSchema: z.object({
        summary: z.string(),
        start: z.string().describe("ISO 8601 local datetime, e.g. 2026-10-02T14:00:00"),
        end: z.string().describe("ISO 8601 local datetime"),
        description: z.string().nullable(),
        location: z.string().nullable(),
      }),
      execute: async (input) => ({ event: await createEvent({ ...input, timeZone: tz }) }),
    }),
    list_tasks: tool({
      description: "List the user's to-dos and tasks.",
      inputSchema: z.object({}),
      execute: async () => ({ tasks }),
    }),
    add_task: tool({
      description: "Add one or more to-dos/tasks.",
      inputSchema: z.object({
        items: z.array(
          z.object({ title: z.string(), due: z.string().nullable().describe("YYYY-MM-DD or null") }),
        ),
      }),
      execute: async ({ items }) => {
        const added = items.map((i) => ({
          id: crypto.randomUUID(),
          title: i.title,
          due: i.due,
          done: false,
          createdAt: new Date().toISOString(),
        }));
        tasks = [...tasks, ...added];
        return { added: added.map((a) => a.title), tasks };
      },
    }),
    update_task: tool({
      description: "Mark a task done/undone or rename it / change its due date. Use the task id from list_tasks.",
      inputSchema: z.object({
        id: z.string(),
        done: z.boolean().nullable(),
        title: z.string().nullable(),
        due: z.string().nullable(),
      }),
      execute: async ({ id, done, title, due }) => {
        if (!tasks.some((t) => t.id === id)) throw new Error("Task not found");
        tasks = tasks.map((t) =>
          t.id === id
            ? { ...t, done: done ?? t.done, title: title ?? t.title, due: due ?? t.due }
            : t,
        );
        return { tasks };
      },
    }),
    remove_task: tool({
      description: "Delete a task by id.",
      inputSchema: z.object({ id: z.string() }),
      execute: async ({ id }) => {
        tasks = tasks.filter((t) => t.id !== id);
        return { tasks };
      },
    }),
  };

  const system = `You are Sage, the user's warm, concise personal assistant.
Current time: ${now} (user's time zone: ${tz}). Always reason about dates in this time zone.

Capabilities:
- Summarize email: use search_emails (e.g. "in:inbox newer_than:1d"). Group by importance, call out anything needing a reply, keep it skimmable.
- Calendar: use list_calendar_events to see the schedule and find free slots (assume working hours 09:00-18:00 unless told otherwise). To book, propose a specific slot and ask the user to confirm; only call book_calendar_slot after they say yes.
- Word of the day: give one interesting, uncommon English word with pronunciation, part of speech, definition, an example sentence and a short origin. No tool needed. Vary it using the date.
- Week summary: fetch this week's calendar events (Monday to Sunday), recent emails (newer_than:7d), and the task list, then write a short recap: highlights, meetings, open tasks, what's coming up.
- Tasks: manage the user's to-do list with the task tools. The current list is: ${JSON.stringify(tasks)}.

Format answers in tidy markdown with short headings and bullets. Never invent emails, events or tasks. If a tool fails, say so plainly.`;

  const runIdFetch = createLovableAiGatewayRunIdFetch(getLovableAiGatewayRunId(request));
  const provider = createOpenAI({
    baseURL: GATEWAY,
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: runIdFetch.fetch,
  });

  const result = streamText({
    model: provider.responses(MODEL),
    system,
    messages: await convertToModelMessages(messages),
    tools,
    stopWhen: isStepCount(50),
    abortSignal: request.signal,
    providerOptions: {
      openai: {
        forceReasoning: true,
        reasoningEffort: "low",
        reasoningSummary: "auto",
        store: false,
        include: ["reasoning.encrypted_content"],
      },
    },
  });

  return withLovableAiGatewayRunIdHeader(
    result.toUIMessageStreamResponse({
      originalMessages: messages,
      sendReasoning: true,
      onError: (err) => {
        console.error("chat error", err);
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes("402")) return "You're out of AI credits. Add credits in your workspace billing settings.";
        if (msg.includes("429")) return "Too many requests right now — please try again in a moment.";
        return msg;
      },
    }),
    runIdFetch,
  );
}
