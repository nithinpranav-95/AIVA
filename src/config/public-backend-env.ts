/** Only browser-safe connection settings may be embedded in app bundles. */
export function publicBackendDefines(env: Record<string, string | undefined>) {
  const keys = ["VITE_SUPABASE_URL", "VITE_SUPABASE_PUBLISHABLE_KEY"] as const;
  const missing = keys.filter((key) => !env[key]?.trim());
  if (missing.length) {
    throw new Error(`Cannot start or publish AIVA: missing public Cloud settings (${missing.join(", ")}). Repair the managed Cloud binding first.`);
  }
  const defines: Record<string, string> = {};
  for (const key of keys) {
    const value = JSON.stringify(env[key]);
    defines[`import.meta.env.${key}`] = value;
  }
  return defines;
}