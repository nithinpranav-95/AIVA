import { createFileRoute } from "@tanstack/react-router";

// ElevenLabs premade voice "Matilda"
const VOICE_ID = "XrExE9yKIg1WjnnlVkGX";

export const Route = createFileRoute("/api/tts")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apiKey = process.env["ELEVENLABS_API_KEY"];
        if (!apiKey) return Response.json({ error: "ElevenLabs is not configured" }, { status: 500 });

        let text: string;
        try {
          const body = (await request.json()) as { text?: string };
          text = (body.text ?? "").slice(0, 1200);
        } catch {
          return Response.json({ error: "Invalid request" }, { status: 400 });
        }
        if (!text.trim()) return Response.json({ error: "Nothing to say" }, { status: 400 });

        const res = await fetch(
          `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}/stream?output_format=mp3_44100_128`,
          {
            method: "POST",
            headers: { "xi-api-key": apiKey, "Content-Type": "application/json" },
            body: JSON.stringify({
              text,
              model_id: "eleven_turbo_v2_5",
              voice_settings: { stability: 0.5, similarity_boost: 0.75 },
            }),
            signal: request.signal,
          },
        );
        if (!res.ok || !res.body) {
          const err = await res.text().catch(() => "");
          console.warn(`ElevenLabs TTS unavailable [${res.status}]: ${err}`);
          // Tell the client to use the browser voice instead of failing the request.
          const reason = err.includes("quota_exceeded") ? "quota_exceeded" : `status_${res.status}`;
          return Response.json({ fallback: true, reason }, { status: 200 });
        }
        return new Response(res.body, {
          headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" },
        });
      },
    },
  },
});
