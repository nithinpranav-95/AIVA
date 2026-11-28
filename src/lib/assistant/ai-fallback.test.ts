import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { PaymentRequiredError, NetworkError } from "@lovable.dev/ai-gateway";
import { canUseAnthropicFallback } from "./ai-fallback";

describe("Lovable-first Anthropic fallback", () => {
  it("switches to Anthropic when Lovable credits are exhausted before execution", () => {
    assert.equal(canUseAnthropicFallback(new PaymentRequiredError("Credits exhausted"), false, false), true);
  });
  it("does not replay an answer or tools already started", () => {
    assert.equal(canUseAnthropicFallback(new PaymentRequiredError("Credits exhausted"), true, false), false);
  });
  it("does not switch providers for an ambiguous network failure", () => {
    assert.equal(canUseAnthropicFallback(new NetworkError("Connection lost"), false, false), false);
  });
  it("does not restart after the user stops", () => {
    assert.equal(canUseAnthropicFallback(new PaymentRequiredError("Credits exhausted"), false, true), false);
  });
});