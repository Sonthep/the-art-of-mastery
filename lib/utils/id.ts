/** Random, URL-safe primary key (UUID v4). Works in Workers, browsers and Node 20+. */
export function newId(): string {
  return crypto.randomUUID();
}
