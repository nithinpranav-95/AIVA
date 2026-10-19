/**
 * AIVA — API & service registry
 * -----------------------------
 * Add every external service AIVA uses here. This file holds ONLY
 * non-secret configuration (names, endpoints, which env var holds the key).
 *
 * PRIVATE KEY VALUES GO IN LOVABLE'S SECRET STORE, NEVER IN THIS FILE:
 *   Project Settings → Secrets (or ask me to add one — I'll open a secure form).
 *   The value is then available to server code as process.env["NAME"].
 *
 * Publishable/public keys (safe to expose in the browser) may be set directly
 * in the `publicValue` field below.
 */

export type ApiEntry = {
  /** Human-readable name shown in settings UIs */
  label: string;
  /** What AIVA uses it for */
  usedFor: string;
  /** Name of the env var / secret that holds the private key (server-side only) */
  secretName?: string;
  /** Publishable value that is safe to ship to the browser (optional) */
  publicValue?: string;
  /** Base URL the app calls */
  endpoint?: string;
  /** Where to get a key */
  getKeyUrl?: string;
  /** Whether the key is already configured */
  status: "connected" | "needs-key" | "built-in";
};

export const APIS: Record<string, ApiEntry> = {
  // --- Already working, no action needed ---
  gmail: {
    label: "Gmail",
    usedFor: "Reading and sending your email",
    endpoint: "https://connector-gateway.lovable.dev/google_mail/gmail/v1",
    status: "connected",
  },
  googleCalendar: {
    label: "Google Calendar",
    usedFor: "Listing, booking and deleting events",
    endpoint: "https://connector-gateway.lovable.dev/google_calendar/calendar/v3",
    status: "connected",
  },
  lovableAi: {
    label: "Lovable AI Gateway",
    usedFor: "AIVA's brain (chat, reasoning, tool use)",
    secretName: "LOVABLE_API_KEY",
    endpoint: "https://ai.gateway.lovable.dev/v1",
    status: "built-in",
  },
  groq: {
    label: "Groq Cloud (Qwen 27B / Llama)",
    usedFor: "High-speed free AI engine for chat, scanning & tools",
    secretName: "GROQ_API_KEY",
    endpoint: "https://api.groq.com/openai/v1",
    status: "connected",
  },
  weather: {
    label: "Open-Meteo",
    usedFor: "Live weather and forecasts (free, no key needed)",
    endpoint: "https://api.open-meteo.com/v1/forecast",
    status: "built-in",
  },
  news: {
    label: "BBC News RSS",
    usedFor: "Top headlines (free, no key needed)",
    endpoint: "https://feeds.bbci.co.uk/news/rss.xml",
    status: "built-in",
  },

  // --- Add your keys here ---
  gemini: {
    label: "Google Gemini",
    usedFor: "Optional alternative AI model / embeddings / TTS",
    secretName: "GEMINI_API_KEY",
    endpoint: "https://generativelanguage.googleapis.com/v1beta",
    getKeyUrl: "https://aistudio.google.com/apikey",
    status: "connected",
  },
  elevenLabs: {
    label: "ElevenLabs",
    usedFor: "Premium 'Matilda' voice for AIVA's speech",
    secretName: "ELEVENLABS_API_KEY",
    endpoint: "https://api.elevenlabs.io/v1",
    getKeyUrl: "https://elevenlabs.io/app/settings/api-keys",
    status: "connected",
  },
  merriamWebster: {
    label: "Merriam-Webster",
    usedFor: "Official dictionary definitions (optional; free RSS is built in)",
    secretName: "MERRIAM_WEBSTER_API_KEY",
    endpoint: "https://dictionaryapi.com/api/v3",
    getKeyUrl: "https://dictionaryapi.com/register/index",
    status: "connected",
  },
};

/** Server-side helper: read a configured secret, or null if not set. */
export function getApiSecret(name: string): string | null {
  return process.env[name] ?? null;
}
