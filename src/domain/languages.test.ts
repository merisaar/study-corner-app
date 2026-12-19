import { LANGUAGES, languageName } from './languages';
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
});
