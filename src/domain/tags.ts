/** The key tags are matched on: tags are compared case-insensitively. */
export function tagKey(name: string): string {
  return name.toLowerCase();
}

/**
 * Turns user input into a clean tag list. A tag is a single word, so every
 * entry is split on whitespace. Empty entries are dropped and duplicates
 * (ignoring case) keep the first spelling.
 */
export function normalizeTags(input: string | readonly string[]): string[] {
  const words = (typeof input === 'string' ? [input] : input).flatMap((entry) =>
    entry.split(/\s+/u),
  );
  const seen = new Set<string>();
  const tags: string[] = [];

  for (const word of words) {
    const key = tagKey(word);
    if (word === '' || seen.has(key)) continue;
    seen.add(key);
    tags.push(word);
  }

  return tags;
}
