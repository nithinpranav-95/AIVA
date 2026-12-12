import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { publicBackendDefines } from "./public-backend-env";

describe("AIVA public Cloud configuration", () => {
  it("embeds only browser-safe connection settings", () => {
    const defines = publicBackendDefines({
      VITE_SUPABASE_URL: "https://example.lovable.cloud",
      VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
      SUPABASE_SERVICE_ROLE_KEY: "private-test-value",
    });
    assert.equal(defines["import.meta.env.VITE_SUPABASE_URL"], '"https://example.lovable.cloud"');
    assert.equal(defines["import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY"], '"sb_publishable_test"');
    assert.equal(Object.keys(defines).length, 2);
    assert.equal(JSON.stringify(defines).includes("private-test-value"), false);
  });

  it("rejects a publish with either browser connection setting missing", () => {
    assert.throws(() => publicBackendDefines({ VITE_SUPABASE_URL: "https://example.lovable.cloud" }), /VITE_SUPABASE_PUBLISHABLE_KEY/);
    assert.throws(() => publicBackendDefines({ VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test" }), /VITE_SUPABASE_URL/);
    assert.throws(() => publicBackendDefines({ VITE_SUPABASE_URL: " ", VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test" }), /VITE_SUPABASE_URL/);
  });
});