import { dueCards, nextNewBatch, type QueueCard } from './queue';

const DAY = 24 * 60 * 60 * 1000;
const dayStart = 10 * DAY;
const now = dayStart + 12 * 60 * 60 * 1000;

function card(id: string, noteId: string, extra: Partial<QueueCard> = {}): QueueCard {
  return { id, noteId, isNew: true, due: 0, introducedAt: null, ...extra };
}

describe('dueCards', () => {
  it('returns reviewed cards that are due, oldest first, with no cap', () => {
    const cards = [
      card('later', 'n1', { isNew: false, due: now - 10 }),
      card('older', 'n2', { isNew: false, due: now - 100 }),
      card('future', 'n3', { isNew: false, due: now + 1 }),
      card('new', 'n4', { due: 0 }),
      ...Array.from({ length: 30 }, (_, i) => card(`d${i}`, `m${i}`, { isNew: false, due: 1 })),
    ];

    const due = dueCards(cards, now);

    expect(due).toHaveLength(32);
    expect(due.slice(-2).map((c) => c.id)).toEqual(['older', 'later']);
    expect(due.map((c) => c.id)).not.toContain('future');
    expect(due.map((c) => c.id)).not.toContain('new');
  });
});

describe('nextNewBatch', () => {
  it('takes at most 10 new cards, counting cards rather than notes', () => {
    const cards = Array.from({ length: 15 }, (_, i) => card(`c${i}`, `n${i}`));

    expect(nextNewBatch(cards, dayStart).map((c) => c.id)).toEqual(
      cards.slice(0, 10).map((c) => c.id),
    );
  });

  it('never puts both cards of a note in one batch', () => {
    const cards = [card('a-fwd', 'a'), card('a-rev', 'a'), card('b-fwd', 'b')];

    expect(nextNewBatch(cards, dayStart).map((c) => c.id)).toEqual(['a-fwd', 'b-fwd']);
  });

  it('skips a card whose sibling was first reviewed today, but not on an earlier day', () => {
    const cards = [
      card('a-fwd', 'a', { isNew: false, introducedAt: dayStart + 5 }),
      card('a-rev', 'a'),
      card('b-fwd', 'b', { isNew: false, introducedAt: dayStart - 5 }),
      card('b-rev', 'b'),
    ];

    expect(nextNewBatch(cards, dayStart).map((c) => c.id)).toEqual(['b-rev']);
  });

  it('skips cards and their siblings already queued earlier in the session', () => {
    const cards = [card('a-fwd', 'a'), card('a-rev', 'a'), card('b-fwd', 'b'), card('b-rev', 'b')];

    const second = nextNewBatch(cards, dayStart, new Set(['a-fwd', 'b-fwd']));

    expect(second).toEqual([]);
  });

  it('returns an empty batch when there are no new cards', () => {
    expect(nextNewBatch([card('a', 'a', { isNew: false })], dayStart)).toEqual([]);
  });
});
