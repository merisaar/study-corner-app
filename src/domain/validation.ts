import { normalizeTags } from './tags';

/** Thrown when user input breaks a rule; `field` names the input at fault. */
export class ValidationError extends Error {
  constructor(
    readonly field: string,
    message: string,
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

export const DEFAULT_NEW_PER_DAY = 10;
export const MAX_NEW_PER_DAY = 9999;

export interface DeckInput {
  name: string;
  frontLang?: string | null;
  backLang?: string | null;
  newPerDay?: number;
}

export interface DeckFields {
  name: string;
  frontLang: string | null;
  backLang: string | null;
  newPerDay: number;
}

// Shape of a BCP 47 tag such as "nb", "nb-NO" or "zh-Hant-TW".
const LANGUAGE_TAG = /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;

function cleanLanguage(field: string, value: string | null | undefined): string | null {
  const tag = value?.trim() ?? '';
  if (tag === '') return null;
  if (!LANGUAGE_TAG.test(tag)) {
    throw new ValidationError(field, 'Language must be a code such as nb-NO.');
  }
  return tag;
}

export function validateDeck(input: DeckInput): DeckFields {
  const name = input.name.trim();
  if (name === '') throw new ValidationError('name', 'Deck name is required.');

  const newPerDay = input.newPerDay ?? DEFAULT_NEW_PER_DAY;
  if (!Number.isInteger(newPerDay) || newPerDay < 0 || newPerDay > MAX_NEW_PER_DAY) {
    throw new ValidationError(
      'newPerDay',
      `New cards per day must be a whole number from 0 to ${MAX_NEW_PER_DAY}.`,
    );
  }

  return {
    name,
    frontLang: cleanLanguage('frontLang', input.frontLang),
    backLang: cleanLanguage('backLang', input.backLang),
    newPerDay,
  };
}

export interface NoteInput {
  front: string;
  back: string;
  example?: string | null;
  note?: string | null;
  tags?: string | readonly string[];
}

export interface NoteFields {
  front: string;
  back: string;
  example: string | null;
  note: string | null;
  tags: string[];
}

function optional(value: string | null | undefined): string | null {
  const text = value?.trim() ?? '';
  return text === '' ? null : text;
}

export function validateNote(input: NoteInput): NoteFields {
  const front = input.front.trim();
  const back = input.back.trim();
  if (front === '') throw new ValidationError('front', 'Front is required.');
  if (back === '') throw new ValidationError('back', 'Back is required.');

  return {
    front,
    back,
    example: optional(input.example),
    note: optional(input.note),
    tags: normalizeTags(input.tags ?? []),
  };
}
