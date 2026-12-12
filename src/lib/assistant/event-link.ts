/** Preserve a source event URL, but never make executable or credentialed URLs clickable. */
export function getEventLink(value?: string): { url: string; label: string } | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null;
    const host = url.hostname.toLowerCase();
    const isHost = (domain: string) => host === domain || host.endsWith(`.${domain}`);
    const label = isHost('luma.com') || isHost('lu.ma')
      ? 'Open on Luma'
      : isHost('meetup.com') ? 'Open on Meetup' : 'Open event';
    return { url: url.href, label };
  } catch {
    return null;
  }
}