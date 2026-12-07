/** Small text helpers shared by the site and the tests. */
export const written = (s: string | undefined | null): s is string => !!s && s.trim().length > 0;
export const paragraphs = (s: string) =>
  s
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

/** A source as MLA-style text, from only the fields that are filled: Author. “Title.” Publisher, date. Accessed date. */
export function sourceLine(s: { title: string; author: string; publisher: string; date: string; accessed?: string }) {
  const parts: string[] = [];
  if (written(s.author)) parts.push(`${s.author.trim().replace(/\.$/, '')}.`);
  if (written(s.title)) parts.push(`“${s.title.trim().replace(/\.$/, '')}.”`);
  const pub = [s.publisher, s.date].filter(written).join(', ');
  if (pub) parts.push(`${pub}.`);
  if (written(s.accessed)) parts.push(`Accessed ${s.accessed}.`);
  return parts.join(' ');
}
