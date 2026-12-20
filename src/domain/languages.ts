/**
 * Languages a deck side can be set to. Add a language by adding an entry here;
 * nothing else in the app assumes a particular language.
 */
export const LANGUAGES: readonly { tag: string; name: string; example: string }[] = [
  { tag: 'nb-NO', name: 'Norwegian (Bokmål)', example: 'god morgen' },
  { tag: 'en', name: 'English', example: 'good morning' },
];

/** Languages a new deck starts with: none, until the user picks them. */
export const DEFAULT_FRONT_LANG: string | null = null;
export const DEFAULT_BACK_LANG: string | null = null;

/** A readable name for a deck language; unknown tags are shown as they are. */
export function languageName(tag: string | null): string {
  if (tag === null) return 'None';
  return LANGUAGES.find((language) => language.tag === tag)?.name ?? tag;
}

/** A sample phrase in the language, for placeholders; undefined for unknown or unset tags. */
export function languageExample(tag: string | null): string | undefined {
  const example = LANGUAGES.find((language) => language.tag === tag)?.example;
  return example === undefined ? undefined : `e.g., ${example}`;
}
