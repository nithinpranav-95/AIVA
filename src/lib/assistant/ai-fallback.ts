import { GatewayError, PaymentRequiredError } from "@lovable.dev/ai-gateway";

// Never replay ambiguous failures, partial answers, or already-executed tools.
export function canUseAnthropicFallback(error: unknown, started: boolean, aborted: boolean): boolean {
  return !started && !aborted && error instanceof PaymentRequiredError;
}

export function safeAiError(error: unknown): string {
  if (error instanceof GatewayError) {
    if (error instanceof PaymentRequiredError) return "Lovable AI credits have run out and Anthropic could not take over. Check your Anthropic key and billing, then retry.";
    return "AIVA's built-in AI could not complete this request. Your conversation is saved; please try again later.";
  }
  return "AIVA could not complete this request. Check your Anthropic key and billing if fallback was needed, then retry.";
}