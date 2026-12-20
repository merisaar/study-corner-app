import { act, fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

const DAY = 24 * 60 * 60 * 1000;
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

  it('practises the session again without changing the schedule', async () => {
    await deckWithCards({ front: 'hus', back: 'house' });
    await gradeCurrent('Easy');
    await screen.findByText('Session complete');

    await fireEvent.press(screen.getByRole('button', { name: 'Practice again' }));

    expect(await screen.findByText('Practice · your schedule won’t change')).toBeOnTheScreen();
    expect(screen.getByText('1 / 1')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Show answer' }));
    // No intervals in practice; Again shows the card once more.
    await fireEvent.press(await screen.findByRole('button', { name: 'Again' }));
    expect(await screen.findByText('2 / 2')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Show answer' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Good' }));

    expect(await screen.findByText('Practice complete')).toBeOnTheScreen();
    expect(screen.getByText('2 cards practised')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Back to decks' }));
    // Easy put the card weeks away; practising did not bring it back.
    expect(await screen.findByText('0 due · 0 new')).toBeOnTheScreen();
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
