import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

import * as notes from '../../db/notes';

// The test deck has Norwegian (Bokmål) on the front and English on the back.
const FRONT = 'Front, Norwegian (Bokmål), required';
const BACK = 'Back, English, required';

/** Creates the deck "Norsk"; the card editor then opens on top of it. */
async function createDeck() {
  await renderRouter('./app');
  await fireEvent.press(await screen.findByRole('button', { name: 'Create your first deck' }));
  await fireEvent.changeText(await screen.findByLabelText('Name, required'), 'Norsk');
  await fireEvent.press(screen.getByLabelText('Front language: Norwegian (Bokmål)'));
  await fireEvent.press(screen.getByLabelText('Back language: English'));
  await fireEvent.press(screen.getByRole('button', { name: 'Create deck' }));
  return screen.findByLabelText(FRONT);
}

async function fillCard(fields: { front: string; back: string; example?: string; tags?: string }) {
  await fireEvent.changeText(await screen.findByLabelText(FRONT), fields.front);
  await fireEvent.changeText(screen.getByLabelText(BACK), fields.back);
  if (fields.example) await fireEvent.changeText(screen.getByLabelText('Example'), fields.example);
  if (fields.tags) await fireEvent.changeText(screen.getByLabelText('Tags'), fields.tags);
}

/** Saves the cards one after another in the open editor, then closes it. */
async function saveCards(...list: { front: string; back: string; tags?: string }[]) {
  for (const fields of list) {
    await fillCard(fields);
    await fireEvent.press(screen.getByRole('button', { name: 'Save card' }));
    await screen.findByText('Card saved', { includeHiddenElements: true });
  }
  await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
}

async function openMenuItem(item: string) {
  await fireEvent.press(await screen.findByRole('button', { name: 'More actions for Norsk' }));
  await fireEvent.press(screen.getByRole('button', { name: item }));
}

/** Creates a deck with these cards and opens its Cards list. */
async function openCards(...list: { front: string; back: string; tags?: string }[]) {
  await createDeck();
  await saveCards(...list);
  await openMenuItem('Cards');
  await screen.findByRole('button', { name: 'Add cards' });
}

describe('adding cards', () => {
  it('opens the card editor as soon as a deck is created', async () => {
    const front = await createDeck();

    expect(screen.getByRole('header', { name: 'New card' })).toBeOnTheScreen();
    expect(front.props.autoFocus).toBe(true);
    expect(screen.getByLabelText(BACK)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Save card' })).toBeDisabled();
  });

  it('keeps Save card disabled until front and back have text', async () => {
    await createDeck();
    const save = screen.getByRole('button', { name: 'Save card' });

    await fireEvent.changeText(screen.getByLabelText(FRONT), 'hus');
    expect(save).toBeDisabled();
    await fireEvent.changeText(screen.getByLabelText(BACK), '  ');
    expect(save).toBeDisabled();
    await fireEvent.changeText(screen.getByLabelText(BACK), 'house');
    expect(save).toBeEnabled();
  });

  it('stays open and clears the form after each save', async () => {
    await createDeck();
    await fillCard({ front: 'blåbær', back: 'blueberry', example: 'Jeg liker blåbær.' });

    await fireEvent.press(screen.getByRole('button', { name: 'Save card' }));

    expect(await screen.findByText('Card saved', { includeHiddenElements: true })).toBeTruthy();
    expect(screen).toHavePathnameWithParams(expect.stringMatching(/\/notes\/new$/));
    expect(screen.getByLabelText(FRONT).props.value).toBe('');
    expect(screen.getByLabelText('Example').props.value).toBe('');
  });

  it('starts reviewing the new cards when the editor is closed', async () => {
    await createDeck();

    await saveCards({ front: 'hus', back: 'house' });

    expect(await screen.findByRole('button', { name: 'Show answer' })).toBeOnTheScreen();
    expect(screen.getByText('hus')).toBeOnTheScreen();
  });

  it('adds more cards from the deck’s ⋯ menu', async () => {
    await createDeck();
    await saveCards({ front: 'hus', back: 'house' });
    await screen.findByRole('button', { name: 'Show answer' });

    await openMenuItem('Add cards');
    await saveCards({ front: 'bil', back: 'car' });
    await openMenuItem('Cards');

    expect(await screen.findByText('bil')).toBeOnTheScreen();
    expect(screen.getByText('hus')).toBeOnTheScreen();
  });

  it('says so and keeps the text when saving fails', async () => {
    jest.spyOn(notes, 'createNote').mockRejectedValueOnce(new Error('disk full'));
    await createDeck();
    await fillCard({ front: 'hus', back: 'house' });

    await fireEvent.press(screen.getByRole('button', { name: 'Save card' }));

    expect(await screen.findByText('Could not save the card. Please try again.')).toBeOnTheScreen();
    expect(screen.getByLabelText(FRONT).props.value).toBe('hus');
  });

  it('asks before discarding a typed card', async () => {
    await createDeck();
    await fillCard({ front: 'hus', back: 'house' });

    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Keep editing' }));
    expect(screen.getByLabelText(FRONT).props.value).toBe('hus');

    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Discard' }));

    expect(await screen.findByText('No cards yet')).toBeOnTheScreen();
  });
});

it('shows plain Front and Back fields for a deck without languages', async () => {
  await renderRouter('./app');
  await fireEvent.press(await screen.findByRole('button', { name: 'Create your first deck' }));
  await fireEvent.changeText(await screen.findByLabelText('Name, required'), 'Ord');
  await fireEvent.press(screen.getByRole('button', { name: 'Create deck' }));

  const front = await screen.findByLabelText('Front, required');
  expect(front.props.placeholder).toBeUndefined();
  expect(screen.getByLabelText('Back, required')).toBeOnTheScreen();
});

describe('the Cards list', () => {
  it('lists cards with their tags and filters by tag', async () => {
    await openCards(
      { front: 'hus', back: 'house', tags: 'noun A1' },
      { front: 'løpe', back: 'run', tags: 'verb' },
    );

    expect(screen.getByText('house')).toBeOnTheScreen();
    expect(screen.getByText('#A1 #noun')).toBeOnTheScreen();

    await fireEvent.press(screen.getByLabelText('Tag filter: verb'));
    expect(await screen.findByText('løpe')).toBeOnTheScreen();
    expect(screen.queryByText('hus')).toBeNull();

    await fireEvent.press(screen.getByLabelText('Tag filter: All'));
    expect(await screen.findByText('hus')).toBeOnTheScreen();
  });

  it('edits a card and returns to the list', async () => {
    await openCards({ front: 'hus', back: 'house', tags: 'noun' });

    await fireEvent.press(screen.getByText('hus'));
    expect(await screen.findByRole('header', { name: 'Edit card' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Tags').props.value).toBe('noun');
    await fireEvent.changeText(screen.getByLabelText(BACK), 'a house');
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('a house')).toBeOnTheScreen();
    expect(screen).toHavePathnameWithParams(expect.stringMatching(/\/cards$/));
  });

  it('opens Edit card from a card’s ⋯ menu', async () => {
    await openCards({ front: 'hus', back: 'house' });

    await fireEvent.press(screen.getByRole('button', { name: 'More actions for hus' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Edit card' }));

    expect(await screen.findByRole('header', { name: 'Edit card' })).toBeOnTheScreen();
  });

  it('deletes a card after confirmation', async () => {
    await openCards({ front: 'hus', back: 'house' }, { front: 'bil', back: 'car' });

    await fireEvent.press(screen.getByRole('button', { name: 'More actions for hus' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Delete card' }));
    expect(
      screen.getByText('“hus” and its review history will be deleted. This cannot be undone.'),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Delete card' }));

    expect(await screen.findByText('bil')).toBeOnTheScreen();
    expect(screen.queryByText('hus')).toBeNull();
  });

  it('says so when a card link points at a missing card', async () => {
    await renderRouter('./app', { initialUrl: '/notes/missing' });

    expect(await screen.findByText('This card no longer exists.')).toBeOnTheScreen();
  });

  it('says so when a deck link points at a missing deck', async () => {
    await renderRouter('./app', { initialUrl: '/decks/missing/notes/new' });
    expect(await screen.findByText('This deck no longer exists.')).toBeOnTheScreen();
  });

  it('says so when the Cards link points at a missing deck', async () => {
    await renderRouter('./app', { initialUrl: '/decks/missing/cards' });
    expect(await screen.findByText('This deck no longer exists.')).toBeOnTheScreen();
  });
});

describe('the Deck picker', () => {
  /** Creates "Norsk" and then "Spansk" (English on both sides), and leaves the editor open on Spansk. */
  async function createTwoDecks() {
    await createDeck();
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    await screen.findByText('No cards yet');
    await act(() => router.back());
    await fireEvent.press(await screen.findByRole('button', { name: 'Add deck' }));
    await fireEvent.changeText(await screen.findByLabelText('Name, required'), 'Spansk');
    await fireEvent.press(screen.getByLabelText('Front language: English'));
    await fireEvent.press(screen.getByLabelText('Back language: English'));
    await fireEvent.press(screen.getByRole('button', { name: 'Create deck' }));
    await screen.findByRole('header', { name: 'New card' });
  }

  it('is hidden when there is only one deck', async () => {
    await createDeck();

    expect(screen.queryByRole('button', { name: /^Deck:/ })).toBeNull();
  });

  it('starts on the deck the editor was opened from and labels fields with its languages', async () => {
    await createTwoDecks();

    expect(screen.getByRole('button', { name: 'Deck: Spansk' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Front, English, required')).toBeOnTheScreen();
  });

  it('keeps the chosen deck for every card in a batch', async () => {
    await createTwoDecks();

    await fireEvent.press(screen.getByRole('button', { name: 'Deck: Spansk' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Norsk' }));
    expect(await screen.findByLabelText(FRONT)).toBeOnTheScreen();
    await saveCards({ front: 'hus', back: 'house' }, { front: 'bil', back: 'car' });
    // Closing returns to Spansk, which stays empty.
    expect(await screen.findByText('No cards yet')).toBeOnTheScreen();

    await act(() => router.back());
    await openMenuItem('Cards');
    expect(await screen.findByText('hus')).toBeOnTheScreen();
    expect(screen.getByText('bil')).toBeOnTheScreen();
  });

  it('moves an existing card to another deck', async () => {
    await createTwoDecks();
    await fireEvent.changeText(screen.getByLabelText('Front, English, required'), 'casa');
    await fireEvent.changeText(screen.getByLabelText(BACK), 'house');
    await fireEvent.press(screen.getByRole('button', { name: 'Save card' }));
    await screen.findByText('Card saved', { includeHiddenElements: true });
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    await screen.findByRole('button', { name: 'Show answer' });

    await fireEvent.press(screen.getByRole('button', { name: 'More actions for Spansk' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cards' }));
    await fireEvent.press(await screen.findByText('casa'));
    await fireEvent.press(await screen.findByRole('button', { name: 'Deck: Spansk' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Norsk' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));

    // Spansk's Cards list is now empty; Norsk has the card.
    expect(await screen.findByText('No cards yet')).toBeOnTheScreen();
    await act(() => router.back());
    await act(() => router.back());
    await openMenuItem('Cards');
    expect(await screen.findByText('casa')).toBeOnTheScreen();
  });
});
