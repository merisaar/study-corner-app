import { normalizeTags, tagKey } from './tags';

describe('tagKey', () => {
  it('ignores case, including accented and non-Latin letters', () => {
    expect(tagKey('Verb')).toBe(tagKey('verb'));
    expect(tagKey('ØVELSE')).toBe(tagKey('øvelse'));
    expect(tagKey('ГЛАГОЛ')).toBe(tagKey('глагол'));
  });
});

describe('normalizeTags', () => {
  it('splits text on any whitespace', () => {
    expect(normalizeTags(' verb  A1\tmat\n')).toEqual(['verb', 'A1', 'mat']);
  });

  it('splits entries of a list that contain spaces', () => {
    expect(normalizeTags(['verb', 'irregular past'])).toEqual(['verb', 'irregular', 'past']);
  });

  it('drops duplicates ignoring case and keeps the first spelling', () => {
    expect(normalizeTags(['Verb', 'verb', 'VERB', 'noun'])).toEqual(['Verb', 'noun']);
  });

  it('returns an empty list for blank input', () => {
    expect(normalizeTags('   ')).toEqual([]);
    expect(normalizeTags([])).toEqual([]);
  });
});
