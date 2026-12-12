import { describe, it } from 'node:test';
import { strict as assert } from 'node:assert';
import { getEventLink } from './event-link';

describe('direct event links', () => {
  it('preserves the particular Luma event and its RSVP parameters', () => {
    assert.deepEqual(getEventLink('https://luma.com/ai-berlin?ref=invite'), {
      url: 'https://luma.com/ai-berlin?ref=invite', label: 'Open on Luma',
    });
    assert.equal(getEventLink('https://lu.ma/ai-berlin')?.label, 'Open on Luma');
  });
  it('preserves the particular Meetup event', () => {
    assert.deepEqual(getEventLink('https://www.meetup.com/berlin-ai/events/123/'), {
      url: 'https://www.meetup.com/berlin-ai/events/123/', label: 'Open on Meetup',
    });
  });
  it('rejects unsafe, malformed, and credentialed links', () => {
    for (const value of [undefined, '', 'javascript:alert(1)', 'data:text/html,test', '/event', 'https://user:pass@luma.com/test']) {
      assert.equal(getEventLink(value), null);
    }
    assert.equal(getEventLink('https://luma.com.evil.example/event')?.label, 'Open event');
  });
});