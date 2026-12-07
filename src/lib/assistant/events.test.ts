import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { extractCareerEvents, filterCareerEvents, type CareerEvent } from "./events";

const NOW = new Date("2026-12-07T12:00:00.000Z");

function event(overrides: Partial<CareerEvent> = {}): CareerEvent {
  return {
    id: "luma:test",
    title: "Berlin AI Founders Demo Night",
    url: "https://luma.com/test",
    start: "2026-12-10T18:00:00.000+01:00",
    end: "2026-12-10T20:00:00.000+01:00",
    location: "Merantix AI Campus, Berlin",
    online: false,
    host: "Merantix",
    description: "AI founders and startup networking.",
    cost: "Free",
    source: "Luma",
    categories: ["AI", "Startups", "Networking"],
    ...overrides,
  };
}

describe("Berlin career events", () => {
  it("extracts Luma event details from schema.org ItemList data", () => {
    const html = `<script type="application/ld+json">${JSON.stringify({
      "@type": "ItemList",
      itemListElement: [{ item: {
        "@type": "Event",
        name: "AI Product Berlin",
        url: "https://luma.com/ai-product",
        startDate: "2026-12-12T18:00:00.000+01:00",
        endDate: "2026-12-12T20:00:00.000+01:00",
        description: "Product managers and AI builders meet.",
        organizer: [{ name: "ProductTank Berlin" }],
        location: { "@type": "Place", name: "Factory Berlin", address: { streetAddress: "Rheinsberger Str. 76/77", postalCode: "10115", addressLocality: "Berlin" } },
        offers: { price: 0, priceCurrency: "EUR" },
      } }],
    })}</script>`;
    const [parsed] = extractCareerEvents(html, "Luma");
    assert.equal(parsed?.title, "AI Product Berlin");
    assert.equal(parsed?.location, "Factory Berlin, Rheinsberger Str. 76/77, 10115 Berlin");
    assert.equal(parsed?.host, "ProductTank Berlin");
    assert.equal(parsed?.cost, "Free");
    assert.deepEqual(parsed?.categories, ["AI", "Product"]);
  });

  it("extracts Meetup arrays and marks virtual events as online", () => {
    const html = `<script type="application/ld+json">${JSON.stringify([{
      "@type": "Event",
      name: "Machine Learning Networking",
      url: "https://www.meetup.com/berlin-ai/events/123/",
      startDate: "2026-12-15T18:00:00.000+01:00",
      eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
      location: { "@type": "VirtualLocation", url: "https://meetup.com/online" },
      organizer: { name: "Berlin AI Meetup" },
    }])}</script>`;
    const [parsed] = extractCareerEvents(html, "Meetup");
    assert.equal(parsed?.online, true);
    assert.equal(parsed?.location, null);
    assert.equal(parsed?.source, "Meetup");
  });

  it("returns only upcoming career events within the requested window", () => {
    const relevant = event();
    const past = event({ id: "past", url: "https://luma.com/past", start: "2026-12-01T18:00:00.000+01:00" });
    const unrelated = event({ id: "art", url: "https://luma.com/art", title: "Watercolour workshop", description: "Painting together.", categories: [] });
    const result = filterCareerEvents([past, unrelated, relevant], { now: NOW, daysAhead: 14 });
    assert.deepEqual(result.map((item) => item.id), ["luma:test"]);
  });

  it("matches AI as a word instead of the letters inside email", () => {
    const emailEvent = event({ title: "Email Marketing for Business", description: "A business workshop.", categories: ["Business"] });
    const result = filterCareerEvents([emailEvent, event()], { now: NOW, query: "AI" });
    assert.deepEqual(result.map((item) => item.id), ["luma:test"]);
  });
});
