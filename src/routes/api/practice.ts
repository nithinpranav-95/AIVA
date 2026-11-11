import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { logArticulationPractice } from "@/lib/assistant/info.server";

const bodySchema = z.object({
  word: z.string().min(1).max(200),
  speech: z.string().min(1).max(20000),
  date: z.string().max(40),
});

export const Route = createFileRoute("/api/practice")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const { word, speech, date } = bodySchema.parse(await request.json());
          const result = await logArticulationPractice({ word, speechText: speech, date });
          return Response.json({ sentToDoc: result.sentToDoc });
        } catch (error) {
          console.error("Failed to log articulation practice:", error);
          return Response.json({ sentToDoc: false }, { status: 400 });
        }
      },
    },
  },
});
