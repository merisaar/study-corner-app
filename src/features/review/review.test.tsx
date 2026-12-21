import { act, fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

const DAY = 24 * 60 * 60 * 1000;
const PRACTICE = /^Practice (all|this deck)$/;
// Noon local time, so "the next day" is never the same calendar day.
const START = new Date(2026, 0, 5, 12).getTime();

// renderRouter turns on Jest's fake timers, which also control Date.now.
beforeEach(() => {
  jest.useFakeTimers({ now: START });
});

// The clock is frozen, so cards saved together share a creation time and their
// order between notes is not fixed; tests do not rely on it.

/** Creates the deck "Norsk" with these cards and returns to its flashcard view. */
async function deckWithCards(
  ...cards: { front: string; back: string; example?: string; tags?: string }[]
) {
  await renderRouter('./app');
  await fireEvent.press(await screen.findByRole('button', { name: 'Create your first deck' }));
  await fireEvent.changeText(await screen.findByLabelText('Name, required'), 'Norsk');
  await fireEvent.press(screen.getByRole('button', { name: 'Create deck' }));
  for (const card of cards) {
    await fireEvent.changeText(await screen.findByLabelText('Front, required'), card.front);
    await fireEvent.changeText(screen.getByLabelText('Back, required'), card.back);
    if (card.example) await fireEvent.changeText(screen.getByLabelText('Example'), card.example);
    if (card.tags) await fireEvent.changeText(screen.getByLabelText('Tags'), card.tags);
    await fireEvent.press(screen.getByRole('button', { name: 'Save card' }));
    await screen.findByText('Card saved', { includeHiddenElements: true });
  }
  await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
}

async function gradeCurrent(label: 'Again' | 'Hard' | 'Good' | 'Easy') {
  await fireEvent.press(await screen.findByRole('button', { name: 'Show answer' }));
  await fireEvent.press(
    await screen.findByRole('button', { name: new RegExp(`^${label}, next in`) }),
  );
}

describe('reviewing a deck', () => {
  it('shows the prompt, then the answer with its example and four ratings', async () => {
    await deckWithCards({
      front: 'hus',
      back: 'house',
      example: 'Et rødt hus.',
      tags: 'substantiv A1',
    });

    expect(await screen.findByText('hus')).toBeOnTheScreen();
    expect(screen.getByText('1 / 1')).toBeOnTheScreen();
    expect(screen.queryByText('house')).toBeNull();

    await fireEvent.press(screen.getByText('hus'));

    expect(await screen.findByText('house')).toBeOnTheScreen();
    expect(screen.getByText('Et rødt hus.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Tags: A1, substantiv')).toBeOnTheScreen();
    for (const label of ['Again', 'Hard', 'Good', 'Easy']) {
      expect(screen.getByRole('button', { name: new RegExp(`^${label}, next in`) })).toBeTruthy();
    }
    expect(screen.getByRole('button', { name: 'Again, next in 1m' })).toBeOnTheScreen();
  });

  it('shows the answer straight away when Reduce motion is on', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    await deckWithCards({ front: 'hus', back: 'house' });

    await fireEvent.press(await screen.findByRole('button', { name: 'Show answer' }));

    expect(await screen.findByText('house')).toBeOnTheScreen();
    jest.restoreAllMocks();
  });

  it('introduces one card per note a day and ends with a summary', async () => {
    await deckWithCards({ front: 'hus', back: 'house' }, { front: 'bil', back: 'car' });

    expect(await screen.findByText('1 / 2')).toBeOnTheScreen();
    await gradeCurrent('Good');
    expect(await screen.findByText('2 / 2')).toBeOnTheScreen();
    await gradeCurrent('Good');

    expect(await screen.findByText('Session complete')).toBeOnTheScreen();
    expect(screen.getByText('2 cards reviewed')).toBeOnTheScreen();
    // The reverse cards wait until tomorrow, so there is nothing more to study.
    expect(screen.queryByRole('button', { name: 'Study more' })).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Back to decks' }));
    expect(await screen.findByText('0 due · 0 new')).toBeOnTheScreen();
  });

  it('brings a card graded Again back later in the session', async () => {
    await deckWithCards({ front: 'hus', back: 'house' });

    await gradeCurrent('Again');

    expect(await screen.findByText('2 / 2')).toBeOnTheScreen();
    expect(screen.getByText('hus')).toBeOnTheScreen();
    await gradeCurrent('Easy');
    expect(await screen.findByText('2 cards reviewed')).toBeOnTheScreen();
  });

  it('moves on after Hard, even when a card graded Again gets a short interval', async () => {
    await deckWithCards({ front: 'hus', back: 'house' });

    await gradeCurrent('Again');
    expect(await screen.findByText('2 / 2')).toBeOnTheScreen();
    // After Again the card is relearning, so Hard gives it only minutes.
    await fireEvent.press(screen.getByRole('button', { name: 'Show answer' }));
    expect(await screen.findByRole('button', { name: /^Hard, next in \d+m$/ })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: /^Hard, next in/ }));

    expect(await screen.findByText('Session complete')).toBeOnTheScreen();
    expect(screen.getByText('2 cards reviewed')).toBeOnTheScreen();
  });

  it('shows the reverse card the next day, with the back as the prompt', async () => {
    await deckWithCards({ front: 'hus', back: 'house' });
    await gradeCurrent('Good');
    await screen.findByText('Session complete');
    await fireEvent.press(screen.getByRole('button', { name: 'Back to decks' }));
    expect(await screen.findByText('0 due · 0 new')).toBeOnTheScreen();

    jest.setSystemTime(START + DAY);
    await act(() => router.push('/'));
    await fireEvent.press(await screen.findByText('Norsk'));

    expect(await screen.findByText('house')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Show answer' }));
    expect(await screen.findByText('hus')).toBeOnTheScreen();
  });

  it('says all caught up when nothing is due', async () => {
    await deckWithCards({ front: 'hus', back: 'house' });
    await gradeCurrent('Easy');
    await screen.findByText('Session complete');
    await fireEvent.press(screen.getByRole('button', { name: 'Back to decks' }));

    await fireEvent.press(await screen.findByText('Norsk'));

    expect(await screen.findByText('All caught up')).toBeOnTheScreen();
  });

  it('practises every card in the deck without changing the schedule', async () => {
    await deckWithCards({ front: 'hus', back: 'house' });
    await gradeCurrent('Easy');
    await screen.findByText('Session complete');
    expect(screen.getByText('Doesn’t affect your schedule')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Practice this deck' }));

    // Both cards of the note, including the reverse one that is not due yet.
    expect(await screen.findByText('Practice · your schedule won’t change')).toBeOnTheScreen();
    expect(screen.getByText('1 / 2')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Show answer' }));
    // Nothing is rated in practice: one Next button instead of the ratings.
    expect(await screen.findByRole('button', { name: 'Next' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Again/ })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByText('2 / 2')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Show answer' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Next' }));

    expect(await screen.findByText('Practice complete')).toBeOnTheScreen();
    expect(screen.getByText('2 cards practised')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Back to decks' }));
    // Practising did not bring anything forward.
    expect(await screen.findByText('0 due · 0 new')).toBeOnTheScreen();
  });

  it('does not offer Practice all for a deck without cards', async () => {
    await deckWithCards();
    await fireEvent.press(await screen.findByRole('button', { name: 'More actions for Norsk' }));
    expect(await screen.findByRole('button', { name: 'Edit deck' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: PRACTICE })).toBeNull();
  });

  it('offers Practice all only in the ⋯ menu while cards are waiting', async () => {
    await deckWithCards({ front: 'hus', back: 'house' });
    expect(await screen.findByText('1 / 1')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: PRACTICE })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'More actions for Norsk' }));
    expect(await screen.findByRole('button', { name: 'Practice all' })).toBeOnTheScreen();
  });

  it('offers Practice all when caught up and from the ⋯ menu', async () => {
    await deckWithCards({ front: 'hus', back: 'house' });
    await gradeCurrent('Easy');
    await fireEvent.press(await screen.findByRole('button', { name: 'Back to decks' }));
    await fireEvent.press(await screen.findByText('Norsk'));

    expect(await screen.findByText('All caught up')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Practice this deck' }));
    expect(await screen.findByText('1 / 2')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'More actions for Norsk' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Practice this deck' }));
    expect(await screen.findByText('1 / 2')).toBeOnTheScreen();
    await act(() => router.back());

    await fireEvent.press(await screen.findByRole('button', { name: 'More actions for Norsk' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Practice this deck' }));
    expect(await screen.findByText('Practice · your schedule won’t change')).toBeOnTheScreen();
  });

  it('resets a deck’s progress from its ⋯ menu after confirming', async () => {
    await deckWithCards({ front: 'hus', back: 'house' });
    await gradeCurrent('Easy');
    await screen.findByText('Session complete');

    await fireEvent.press(screen.getByRole('button', { name: 'More actions for Norsk' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Reset progress' }));
    expect(await screen.findByText('Reset progress?')).toBeOnTheScreen();
    const buttons = screen.getAllByRole('button', { name: 'Reset progress' });
    await fireEvent.press(buttons[buttons.length - 1]);

    // The session starts over with the card as new.
    expect(await screen.findByText('1 / 1')).toBeOnTheScreen();
    await gradeCurrent('Easy');
    await fireEvent.press(await screen.findByRole('button', { name: 'Back to decks' }));
    expect(await screen.findByText('0 due · 0 new')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'More actions for Norsk' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Reset progress' }));
    const again = await screen.findAllByRole('button', { name: 'Reset progress' });
    await fireEvent.press(again[again.length - 1]);
    expect(await screen.findByText('0 due · 1 new')).toBeOnTheScreen();
  });

  it('offers Study more when more new cards are waiting', async () => {
    const cards = Array.from({ length: 11 }, (_, i) => ({ front: `ord ${i}`, back: `word ${i}` }));
    await deckWithCards(...cards);

    expect(await screen.findByText('1 / 10')).toBeOnTheScreen();
    for (let i = 0; i < 10; i++) await gradeCurrent('Easy');
    await fireEvent.press(await screen.findByRole('button', { name: 'Study more' }));

    // All cards were saved at the same moment, so which one is left over varies.
    expect(await screen.findByText('11 / 11')).toBeOnTheScreen();
  });

  it('shows due and new counts on Home', async () => {
    await deckWithCards({ front: 'hus', back: 'house' }, { front: 'bil', back: 'car' });
    await screen.findByText('1 / 2');

    await act(() => router.back());

    expect(await screen.findByText('0 due · 2 new')).toBeOnTheScreen();
  });
});
