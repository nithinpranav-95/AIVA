/** Union of two lists by id: cloud entries win, local-only entries are kept. */
export function mergeById<T extends { id: string }>(cloud: T[], local: T[]): T[] {
  const map = new Map<string, T>();
  for (const x of cloud) map.set(x.id, x);
  for (const x of local) if (!map.has(x.id)) map.set(x.id, x);
  return Array.from(map.values());
}
