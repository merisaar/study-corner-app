import { DefaultScheduler, Rating } from 'ts-fsrs';

/**
 * The only place that talks to ts-fsrs (AGENTS.md). Uses the library's default
 * scheduler with desired retention 0.9 (SPEC.md §4.3). Times are epoch ms and
 * are always passed in; nothing here reads the clock.
 */

/** A card's scheduling state as stored in the database. */
export interface CardState {
  /** ts-fsrs State: 0 New, 1 Learning, 2 Review, 3 Relearning. */
  state: number;
  scheduleStatus: string;
  due: number;
  lastReview: number | null;
  stability: number;
  stabilityFast: number;
  difficulty: number;
  scheduledDays: number;
  learningStep: number;
  reps: number;
  lapses: number;
}

/** One grade's review log row: the rating and the card state before it. */
export interface ReviewLogEntry extends CardState {
  rating: Grade;
  reviewedAt: number;
}

export type Grade = 1 | 2 | 3 | 4;

/** The Again rating: the card was forgotten. */
export const AGAIN: Grade = Rating.Again;

/** Rating buttons in display order. */
export const GRADES: readonly { grade: Grade; label: string }[] = [
  { grade: Rating.Again, label: 'Again' },
  { grade: Rating.Hard, label: 'Hard' },
  { grade: Rating.Good, label: 'Good' },
  { grade: Rating.Easy, label: 'Easy' },
];

/** What a new card's state is before its first review. */
export const NEW_CARD_STATE = { state: 0, scheduleStatus: 'new' } as const;

type Scheduler = Awaited<ReturnType<typeof DefaultScheduler>>;

let scheduler: Promise<Scheduler> | undefined;

/** The shared scheduler; created on first use. */
export function getScheduler(): Promise<Scheduler> {
  scheduler ??= DefaultScheduler({ desiredRetention: 0.9 });
  return scheduler;
}

function toFsrs(id: string, card: CardState) {
  return {
    cardId: id,
    state: card.state,
    scheduleStatus: card.scheduleStatus,
    dueAt: new Date(card.due),
    lastReviewAt: card.lastReview === null ? null : new Date(card.lastReview),
    stability: card.stability,
    stabilityFast: card.stabilityFast,
    difficulty: card.difficulty,
    scheduledDays: card.scheduledDays,
    learningStep: card.learningStep,
    reps: card.reps,
    lapses: card.lapses,
  };
}

type FsrsState = {
  reps: number;
  lapses: number;
  state: number;
  scheduleStatus: string;
  dueAt: Date;
  lastReviewAt: Date | null;
  stability: number;
  stabilityFast: number;
  difficulty: number;
  scheduledDays: number;
  learningStep: number;
};

function fromFsrs(card: FsrsState): CardState {
  return {
    state: card.state,
    scheduleStatus: card.scheduleStatus,
    due: card.dueAt.getTime(),
    lastReview: card.lastReviewAt ? card.lastReviewAt.getTime() : null,
    stability: card.stability,
    stabilityFast: card.stabilityFast,
    difficulty: card.difficulty,
    scheduledDays: card.scheduledDays,
    learningStep: card.learningStep,
    reps: card.reps,
    lapses: card.lapses,
  };
}

/** The outcome of one grade: the card's next state, its log row and a short interval. */
export interface GradeOutcome {
  grade: Grade;
  label: string;
  next: CardState;
  log: ReviewLogEntry;
  /** How long until the card is due again, such as "1m", "12h", "3d" or "2mo". */
  interval: string;
}

/** What each of Again, Hard, Good and Easy would do to the card at `now`. */
export function previewGrades(
  fsrs: Scheduler,
  id: string,
  card: CardState,
  now: number,
): GradeOutcome[] {
  const results = new Map<number, GradeOutcome>();
  // The default scheduler's card type depends on its FSRS version; ours is FSRS-7.
  const card7 = toFsrs(id, card) as never;
  for (const item of fsrs.preview({ card: card7, now: new Date(now) })) {
    const next = fromFsrs(item.card as unknown as FsrsState);
    const grade = item.grade as Grade;
    results.set(grade, {
      grade,
      label: GRADES.find((g) => g.grade === grade)?.label ?? '',
      next,
      log: { ...card, rating: grade, reviewedAt: now },
      interval: formatInterval(next.due - now),
    });
  }
  return GRADES.map(({ grade }) => results.get(grade) as GradeOutcome);
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** A compact interval label: minutes, hours, days, months or years. */
export function formatInterval(ms: number): string {
  if (ms < HOUR) return `${Math.max(1, Math.round(ms / MINUTE))}m`;
  if (ms < DAY) return `${Math.round(ms / HOUR)}h`;
  if (ms < 30 * DAY) return `${Math.round(ms / DAY)}d`;
  if (ms < 365 * DAY) return `${Math.round(ms / (30 * DAY))}mo`;
  return `${Math.round(ms / (365 * DAY))}y`;
}
