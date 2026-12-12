import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { searchBerlinCareerEvents } from "./events.server";

const options = { now: new Date("2026-12-12T12:00:00Z"), daysAhead: 30 };
const eventUrl = "https://www.meetup.com/berlin-founders/events/123/?ref=invite";
const html = `<script type="application/ld+json">${JSON.stringify({
  "@type": "Event", name: "Berlin Startup Networking", url: eventUrl,
  startDate: "2026-12-15T18:00:00+01:00", location: "Berlin",
})}</script>`;

describe("free career-event source expansion", () => {
  it("fetches all five professional Meetup topics and technology alongside Luma without keys", async (t) => {
    const urls: string[] = [];
    t.mock.method(globalThis, "fetch", async (input: string) => {
      urls.push(input);
      return new Response(html);
    });
    const result = await searchBerlinCareerEvents(options);
    assert.equal(urls.length, 7);
    assert.ok(urls.includes("https://luma.com/berlin"));
    assert.ok(urls.some((url) => new URL(url).searchParams.get("categoryId") === "546"));
    assert.deepEqual(urls.map((url) => new URL(url).searchParams.get("keywords")).filter(Boolean),
      ["AI", "product management", "startups", "business", "networking"]);
    assert.ok(urls.every((url) => !new URL(url).searchParams.has("api_key")));
    assert.equal(result.events.length, 1);
    assert.equal(result.events[0]?.url, eventUrl);
    assert.deepEqual(result.errors, []);
  });

  it("keeps direct event links from working feeds when one topic fails", async (t) => {
    t.mock.method(globalThis, "fetch", async (input: string) =>
      new URL(input).searchParams.get("keywords") === "business"
        ? new Response("Unavailable", { status: 503 }) : new Response(html));
    const result = await searchBerlinCareerEvents(options);
    assert.equal(result.events[0]?.url, eventUrl);
    assert.equal(result.events.length, 1);
    assert.deepEqual(result.errors, ["Meetup business: Meetup returned 503"]);
  });
});