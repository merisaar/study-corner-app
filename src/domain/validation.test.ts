import { DEFAULT_NEW_PER_DAY, ValidationError, validateDeck, validateNote } from './validation';

function fieldOf(run: () => unknown): string | undefined {
  try {
    run();
  } catch (error) {
    if (error instanceof ValidationError) return error.field;
    throw error;
  }
  return undefined;
}

describe('validateDeck', () => {
  it('trims the name and applies defaults', () => {
    expect(validateDeck({ name: '  Norsk  ' })).toEqual({
      name: 'Norsk',
      frontLang: null,
      backLang: null,
      newPerDay: DEFAULT_NEW_PER_DAY,
    });
  });

  it('keeps valid language tags and treats blank ones as unset', () => {
    const deck = validateDeck({ name: 'Norsk', frontLang: ' nb-NO ', backLang: '' });

    expect(deck.frontLang).toBe('nb-NO');
    expect(deck.backLang).toBeNull();
  });

  it('accepts language tags with a script and region', () => {
    expect(validateDeck({ name: 'Chinese', frontLang: 'zh-Hant-TW' }).frontLang).toBe(
      'zh-Hant-TW',
    );
  });

  it('rejects a blank name', () => {
    expect(fieldOf(() => validateDeck({ name: '   ' }))).toBe('name');
  });

  it.each(['Norwegian', 'nb_NO', 'n', 'nb-'])('rejects the language tag %p', (tag) => {
    expect(fieldOf(() => validateDeck({ name: 'Deck', backLang: tag }))).toBe('backLang');
  });

  it.each([-1, 1.5, Number.NaN, 10000])('rejects %p new cards per day', (newPerDay) => {
    expect(fieldOf(() => validateDeck({ name: 'Deck', newPerDay }))).toBe('newPerDay');
  });

  it('allows zero new cards per day', () => {
    expect(validateDeck({ name: 'Deck', newPerDay: 0 }).newPerDay).toBe(0);
  });
});

describe('validateNote', () => {
  it('trims fields, turns blank optional fields into null and cleans tags', () => {
    expect(
      validateNote({ front: ' hus ', back: ' house ', example: '  ', tags: 'noun Noun A1' }),
    ).toEqual({ front: 'hus', back: 'house', example: null, note: null, tags: ['noun', 'A1'] });
  });

  it('keeps accented and non-Latin text unchanged', () => {
    const note = validateNote({ front: 'blåbærsyltetøy', back: 'черничный джем', note: '果酱' });

    expect(note).toMatchObject({ front: 'blåbærsyltetøy', back: 'черничный джем', note: '果酱' });
  });

  it('requires front and back', () => {
    expect(fieldOf(() => validateNote({ front: ' ', back: 'house' }))).toBe('front');
    expect(fieldOf(() => validateNote({ front: 'hus', back: '' }))).toBe('back');
  });
});
