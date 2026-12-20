import { type CardState, formatInterval, getScheduler, previewGrades } from './scheduling';

const NOW = Date.UTC(2026, 0, 1);
const fresh: CardState = {
  state: 0,
  scheduleStatus: 'new',
  due: NOW,
  lastReview: null,
  stability: 0,
  stabilityFast: 0,
  difficulty: 0,
  scheduledDays: 0,
  learningStep: 0,
  reps: 0,
  lapses: 0,
};

describe('previewGrades', () => {
  it('gives Again, Hard, Good and Easy in order, each later than the one before', async () => {
    const outcomes = previewGrades(await getScheduler(), 'card-1', fresh, NOW);

    expect(outcomes.map((o) => o.label)).toEqual(['Again', 'Hard', 'Good', 'Easy']);
    const dues = outcomes.map((o) => o.next.due);
    expect([...dues].sort((a, b) => a - b)).toEqual(dues);
    expect(dues[0]).toBeGreaterThan(NOW);
    expect(outcomes[0].interval).toBe('1m');
  });

  it('moves the card out of New and logs the state it had before', async () => {
    const [, , good] = previewGrades(await getScheduler(), 'card-1', fresh, NOW);

    expect(good.next).toMatchObject({ reps: 1, lastReview: NOW });
    expect(good.next.state).not.toBe(0);
    expect(good.log).toEqual({ ...fresh, rating: 3, reviewedAt: NOW });
  });

  it('schedules a card that was already reviewed', async () => {
    const scheduler = await getScheduler();
    const [, , good] = previewGrades(scheduler, 'card-1', fresh, NOW);
    const later = good.next.due;

    const [again, , good2] = previewGrades(scheduler, 'card-1', good.next, later);

    expect(good2.next.reps).toBe(2);
    expect(good2.next.due).toBeGreaterThan(good.next.due);
    expect(again.next.due).toBeLessThan(good2.next.due);
  });

  it('reuses one scheduler', () => {
    expect(getScheduler()).toBe(getScheduler());
  });
});

describe('formatInterval', () => {
  it.each([
    [10_000, '1m'],
    [10 * 60_000, '10m'],
    [12 * 3_600_000, '12h'],
    [3 * 86_400_000, '3d'],
    [60 * 86_400_000, '2mo'],
    [800 * 86_400_000, '2y'],
  ])('formats %d ms as %s', (ms, label) => {
    expect(formatInterval(ms)).toBe(label);
  });
});
