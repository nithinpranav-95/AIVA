import { createFileRoute } from "@tanstack/react-router";
import { getSyncedStore, saveSyncedStore } from "@/lib/assistant/tasks.server";

export const Route = createFileRoute("/api/tasks")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const store = await getSyncedStore();
          return Response.json(store);
        } catch (error) {
          console.error("GET /api/tasks error:", error);
          return Response.json({ error: "Failed to load tasks" }, { status: 500 });
        }
      },
      POST: async ({ request }) => {
        try {
          const body = (await request.json()) as { tasks?: any[]; reminders?: any[] };
          const store = await saveSyncedStore(body);
          return Response.json(store);
        } catch (error) {
          console.error("POST /api/tasks error:", error);
          return Response.json({ error: "Failed to save tasks" }, { status: 500 });
        }
      },
    },
  },
});
