/**
 * Languages a deck side can be set to. Add a language by adding an entry here;
 * nothing else in the app assumes a particular language.
 */
export const LANGUAGES: readonly { tag: string; name: string }[] = [
  { tag: 'nb-NO', name: 'Norwegian (Bokmål)' },
  { tag: 'en', name: 'English' },
];

/** A readable name for a deck language; unknown tags are shown as they are. */
export function languageName(tag: string | null): string {
  if (tag === null) return 'None';
  return LANGUAGES.find((language) => language.tag === tag)?.name ?? tag;
}
