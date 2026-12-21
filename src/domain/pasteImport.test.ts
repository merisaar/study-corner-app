import {
  detectDelimiter,
  duplicateKey,
  MAX_PASTE_ROWS,
  PasteTooLongError,
  previewPaste,
  splitLine,
} from './pasteImport';

const none = new Set<string>();

describe('splitLine', () => {
  it('splits on the delimiter and trims each field', () => {
    expect(splitLine(' hus ; house ;  ', ';')).toEqual(['hus', 'house', '']);
  });

  it('keeps the delimiter inside double quotes and reads "" as a quote', () => {
    expect(splitLine('hus,"a house, big","say ""hi"""', ',')).toEqual([
      'hus',
      'a house, big',
      'say "hi"',
    ]);
  });

  it('leaves quotes in the middle of a field alone', () => {
    expect(splitLine('it\'s,5" long', ',')).toEqual(["it's", '5" long']);
  });
});

describe('detectDelimiter', () => {
  it.each([
    ['hus\thouse\nbil\tcar', '\t'],
    ['hus;house\nbil;car', ';'],
    ['hus,house\nbil,car', ','],
    ['hus|house\nbil|car', '|'],
  ])('detects %j', (text, delimiter) => {
    expect(detectDelimiter(text)).toBe(delimiter);
  });

  it('prefers the delimiter that splits more lines, ignoring commas in text', () => {
    expect(detectDelimiter('hus\ta house, big\nbil\tcar')).toBe('\t');
  });

  it('falls back to comma when nothing splits', () => {
    expect(detectDelimiter('just words')).toBe(',');
  });
});

describe('previewPaste', () => {
  it('reads all five columns and skips blank lines', () => {
    const preview = previewPaste('\nhus,house,Et hus.,neuter,substantiv A1\n\n', none);

    expect(preview.delimiter).toBe(',');
    expect(preview.toAdd).toEqual([
      {
        front: 'hus',
        back: 'house',
        example: 'Et hus.',
        note: 'neuter',
        tags: ['substantiv', 'A1'],
      },
    ]);
    expect(preview.rows[0]).toMatchObject({ line: 2, status: 'add' });
  });

  it('skips a header row that names the columns', () => {
    const preview = previewPaste('Front;Back;Tags\nhus;house', none);
    // "Tags" in the third column is not the header order, so it is a row.
    expect(preview.toAdd).toHaveLength(2);

    const header = previewPaste('front;back;example\nhus;house', none);
    expect(header.toAdd.map((fields) => fields.front)).toEqual(['hus']);
  });

  it('marks rows without a front or back, or with too many columns, as invalid', () => {
    const preview = previewPaste(',house\nhus,\nhus\na,b,c,d,e,f', none);

    expect(preview.invalid).toBe(4);
    expect(preview.toAdd).toEqual([]);
    expect(preview.rows.map((row) => (row.status === 'invalid' ? row.reason : ''))).toEqual([
      'Missing front',
      'Missing back',
      'Missing back',
      'Too many columns',
    ]);
  });

  it('skips duplicates of the deck and of earlier rows', () => {
    const existing = new Set([duplicateKey('hus', 'house')]);
    const preview = previewPaste('hus,house\nbil,car\nbil,car\nbil,auto', existing);

    expect(preview.duplicates).toBe(2);
    expect(preview.toAdd.map((fields) => fields.back)).toEqual(['car', 'auto']);
  });

  it('matches duplicates whatever the Unicode normalisation', () => {
    const existing = new Set([duplicateKey('sjø', 'sea')]);
    const decomposed = 'sjø'.normalize('NFD');

    expect(previewPaste(`${decomposed},sea`, existing).duplicates).toBe(1);
  });

  it('keeps accents and non-Latin scripts as they are', () => {
    const preview = previewPaste('blåbær\tblueberry\n犬\tdog\nкошка\tcat', none);
    expect(preview.toAdd.map((fields) => fields.front)).toEqual(['blåbær', '犬', 'кошка']);
  });

  it('uses the delimiter it is given', () => {
    const preview = previewPaste('hus;house,big', none, ',');
    expect(preview.toAdd[0]).toMatchObject({ front: 'hus;house', back: 'big' });
  });

  it(`accepts ${MAX_PASTE_ROWS} rows and rejects more`, () => {
    const rows = Array.from({ length: MAX_PASTE_ROWS }, (_, i) => `w${i},v${i}`);
    expect(previewPaste(rows.join('\n'), none).toAdd).toHaveLength(MAX_PASTE_ROWS);

    expect(() => previewPaste([...rows, 'x,y'].join('\n'), none)).toThrow(PasteTooLongError);
    expect(() => previewPaste([...rows, 'x,y'].join('\n'), none)).toThrow(
      'Paste at most 2,000 rows at a time.',
    );
  });
});
