import { type NoteFields, validateNote } from './validation';

/**
 * Paste import (SPEC.md §4.4): one note per line in a fixed column order
 * (front, back, example, note, tags). Pure functions; no React or database.
 */

export const MAX_PASTE_ROWS = 2000;

export const DELIMITERS = ['\t', ';', ',', '|'] as const;
export type Delimiter = (typeof DELIMITERS)[number];

const COLUMNS = ['front', 'back', 'example', 'note', 'tags'];

export type PasteRow =
  | { line: number; status: 'add'; fields: NoteFields }
  | { line: number; status: 'duplicate'; fields: NoteFields }
  | { line: number; status: 'invalid'; reason: string; cells: string[] };

export interface PastePreview {
  delimiter: Delimiter;
  rows: PasteRow[];
  toAdd: NoteFields[];
  duplicates: number;
  invalid: number;
}

/** Thrown when the paste as a whole cannot be imported. */
export class PasteTooLongError extends Error {
  constructor(readonly rows: number) {
    super(`Paste at most ${MAX_PASTE_ROWS.toLocaleString('en')} rows at a time.`);
    this.name = 'PasteTooLongError';
  }
}

/** The non-blank lines of the paste, with their 1-based line numbers. */
function lines(text: string): { line: number; text: string }[] {
  return text
    .split(/\r\n|\r|\n/)
    .map((value, index) => ({ line: index + 1, text: value }))
    .filter(({ text: value }) => value.trim() !== '');
}

/** Splits one line on `delimiter`. Double quotes wrap a field; `""` inside is a quote. */
export function splitLine(line: string, delimiter: Delimiter): string[] {
  const cells: string[] = [];
  let cell = '';
  let quoted = false;
  let wasQuoted = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"' && cell.trim() === '' && !wasQuoted) {
      quoted = true;
      wasQuoted = true;
      cell = '';
    } else if (char === delimiter) {
      cells.push(cell);
      cell = '';
      wasQuoted = false;
    } else {
      cell += char;
    }
  }
  cells.push(cell);
  return cells.map((value) => value.trim());
}

/**
 * Picks the delimiter that splits the most lines into at least two columns,
 * preferring tab, then semicolon, comma and pipe. Defaults to comma.
 */
export function detectDelimiter(text: string): Delimiter {
  const sample = lines(text).slice(0, 50);
  let best: Delimiter = ',';
  let bestScore = 0;
  for (const delimiter of DELIMITERS) {
    const score = sample.filter(({ text: line }) => splitLine(line, delimiter).length >= 2).length;
    if (score > bestScore) {
      best = delimiter;
      bestScore = score;
    }
  }
  return best;
}

function isHeader(cells: string[]): boolean {
  return (
    cells.length >= 2 &&
    cells.every((cell, index) => cell.toLowerCase() === COLUMNS[index]) &&
    cells.length <= COLUMNS.length
  );
}

/** The key notes are matched on for duplicates: same front and back. */
export function duplicateKey(front: string, back: string): string {
  return `${front.normalize('NFC')}\u0000${back.normalize('NFC')}`;
}

/**
 * Parses a paste into rows to add, duplicates to skip and invalid rows.
 * `existing` holds the duplicate keys of the deck's notes. Throws
 * PasteTooLongError when there are more than MAX_PASTE_ROWS rows.
 */
export function previewPaste(
  text: string,
  existing: ReadonlySet<string>,
  delimiter: Delimiter = detectDelimiter(text),
): PastePreview {
  const input = lines(text);
  const first = input[0];
  if (first && isHeader(splitLine(first.text, delimiter))) input.shift();
  if (input.length > MAX_PASTE_ROWS) throw new PasteTooLongError(input.length);

  const seen = new Set(existing);
  const rows: PasteRow[] = [];
  const toAdd: NoteFields[] = [];
  let duplicates = 0;
  let invalid = 0;

  for (const { line, text: value } of input) {
    const cells = splitLine(value, delimiter);
    if (cells.length > COLUMNS.length) {
      invalid++;
      rows.push({ line, status: 'invalid', reason: 'Too many columns', cells });
      continue;
    }
    const [front = '', back = '', example, note, tags] = cells;
    if (front === '' || back === '') {
      invalid++;
      rows.push({
        line,
        status: 'invalid',
        reason: front === '' ? 'Missing front' : 'Missing back',
        cells,
      });
      continue;
    }
    const fields = validateNote({ front, back, example, note, tags: tags ?? [] });
    const key = duplicateKey(fields.front, fields.back);
    if (seen.has(key)) {
      duplicates++;
      rows.push({ line, status: 'duplicate', fields });
      continue;
    }
    seen.add(key);
    toAdd.push(fields);
    rows.push({ line, status: 'add', fields });
  }

  return { delimiter, rows, toAdd, duplicates, invalid };
}
