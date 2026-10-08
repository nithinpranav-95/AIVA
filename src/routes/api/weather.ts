import { createFileRoute } from "@tanstack/react-router";
import { getWeather } from "@/lib/assistant/info.server";

export const Route = createFileRoute("/api/weather")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const city = url.searchParams.get("city") || "Berlin";
        try {
          const data = await getWeather(city);
          return Response.json(data);
        } catch (error) {
          console.error("Weather fetch failed:", error);
          return Response.json({ error: "Failed to fetch weather" }, { status: 500 });
        }
      },
    },
  },
});
