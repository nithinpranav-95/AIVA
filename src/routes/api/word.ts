import { createFileRoute } from "@tanstack/react-router";
import { getWordOfDay } from "@/lib/assistant/info.server";

export const Route = createFileRoute("/api/word")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const wotd = await getWordOfDay();
          return Response.json({ word: wotd.word, details: wotd.details, link: wotd.link });
        } catch (error) {
          console.error("Failed to fetch word of the day:", error);
          return Response.json({ error: "Could not fetch word" }, { status: 500 });
        }
      },
    },
  },
});
