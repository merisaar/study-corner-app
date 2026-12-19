import { DEFAULT_BACK_LANG, DEFAULT_FRONT_LANG, LANGUAGES, languageName } from './languages';
import { validateDeck } from './validation';

describe('languageName', () => {
  it('names a listed language', () => {
    expect(languageName('nb-NO')).toBe('Norwegian (Bokmål)');
  });

  it('shows an unlisted tag as it is', () => {
    expect(languageName('fi-FI')).toBe('fi-FI');
  });

  it('says None when no language is set', () => {
    expect(languageName(null)).toBe('None');
  });

  it('lists only tags that deck validation accepts', () => {
    for (const { tag } of LANGUAGES) {
      expect(validateDeck({ name: 'Deck', frontLang: tag }).frontLang).toBe(tag);
    }
  });

  it('uses listed languages as the new-deck defaults', () => {
    const tags = LANGUAGES.map((language) => language.tag);
    expect(tags).toContain(DEFAULT_FRONT_LANG);
    expect(tags).toContain(DEFAULT_BACK_LANG);
  });
});
