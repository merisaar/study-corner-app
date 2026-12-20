import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

import * as decks from '../../db/decks';

async function openApp() {
  await renderRouter('./app');
  await screen.findByText('No decks yet');
}

async function openNewDeckForm() {
  await fireEvent.press(
    screen.queryByRole('button', { name: 'Create your first deck' }) ??
      screen.getByRole('button', { name: 'Add deck' }),
  );
  return screen.findByLabelText('Name, required');
}

async function addDeck(name: string, options: { front?: string; back?: string } = {}) {
  await fireEvent.changeText(await openNewDeckForm(), name);
  if (options.front)
    await fireEvent.press(screen.getByLabelText(`Front language: ${options.front}`));
  if (options.back) await fireEvent.press(screen.getByLabelText(`Back language: ${options.back}`));
  await fireEvent.press(screen.getByRole('button', { name: 'Create deck' }));
}

/** Creating a deck opens the card editor on top of it; close it to see the deck. */
async function closeCardEditor() {
  await screen.findByRole('header', { name: 'New card' });
  await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
  await screen.findByText('No cards yet');
}

describe('adding a deck', () => {
  it('saves the deck and opens it', async () => {
    await openApp();

    await addDeck('Norsk', { front: 'Norwegian (Bokmål)', back: 'English' });

    expect(await screen.findByRole('header', { name: 'New card' })).toBeOnTheScreen();
    expect(screen).toHavePathnameWithParams(expect.stringMatching(/\/notes\/new$/));
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));

    expect(await screen.findByText('No cards yet')).toBeOnTheScreen();
    expect(screen).toHavePathnameWithParams(expect.stringMatching(/^\/decks\/[0-9a-f-]{36}$/));
    expect(screen.getByRole('header', { name: 'Norsk' })).toBeOnTheScreen();
    expect(screen.getByText('Norwegian (Bokmål) → English')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: '+  Add cards' })).toBeEnabled();
    expect(screen.queryByText('Front language')).toBeNull();
  });

  it('shows the name with a placeholder and both language choices', async () => {
    await openApp();
    const name = await openNewDeckForm();

    expect(screen.getByRole('header', { name: 'New deck' })).toBeOnTheScreen();
    expect(name.props.placeholder).toBe('e.g. Everyday phrases, Travel & food');
    expect(name.props.autoFocus).toBe(true);
    expect(screen.getByLabelText('Front language: None')).toBeChecked();
    expect(screen.getByLabelText('Back language: None')).toBeChecked();
    expect(screen.getByLabelText('Front language: Norwegian (Bokmål)')).not.toBeChecked();
    expect(screen.queryByLabelText('New cards per day')).toBeNull();
  });

  it('keeps Create deck disabled until the name has text', async () => {
    await openApp();
    const name = await openNewDeckForm();
    const add = screen.getByRole('button', { name: 'Create deck' });

    expect(add).toBeDisabled();
    await fireEvent.changeText(name, '   ');
    expect(add).toBeDisabled();
    await fireEvent.changeText(name, 'N');
    expect(add).toBeEnabled();
  });

  it('says so and stays on the form when saving fails', async () => {
    jest.spyOn(decks, 'createDeck').mockRejectedValueOnce(new Error('disk full'));
    await openApp();

    await addDeck('Norsk');

    expect(await screen.findByText('Could not save the deck. Please try again.')).toBeOnTheScreen();
    expect(screen).toHavePathname('/decks/new');
    expect(screen.getByRole('button', { name: 'Create deck' })).toBeEnabled();
  });

  it('lists added decks on Home by name', async () => {
    await openApp();
    await addDeck('spansk');
    await closeCardEditor();
    await act(() => router.back());
    await addDeck('Norsk', { front: 'Norwegian (Bokmål)', back: 'English' });
    await closeCardEditor();
    await act(() => router.back());

    const names = await screen.findAllByText(/^(Norsk|spansk)$/);
    expect(names.map((node) => node.props.children)).toEqual(['Norsk', 'spansk']);
    // A deck without languages shows no languages line.
    expect(screen.getAllByText(/→/)).toHaveLength(1);
    expect(screen.getByText('Norwegian (Bokmål) → English')).toBeOnTheScreen();
  });

  it('closes straight away when nothing was typed', async () => {
    await openApp();
    await openNewDeckForm();

    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));

    expect(await screen.findByText('No decks yet')).toBeOnTheScreen();
    expect(screen.queryByText('Discard changes?')).toBeNull();
  });

  it('asks before discarding a changed form', async () => {
    await openApp();
    await fireEvent.changeText(await openNewDeckForm(), 'Norsk');

    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    expect(await screen.findByText('Discard changes?')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Keep editing' }));
    expect(screen.queryByText('Discard changes?')).toBeNull();
    expect(screen).toHavePathname('/decks/new');

    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Discard' }));

    expect(await screen.findByText('No decks yet')).toBeOnTheScreen();
  });
});

describe('deck menu', () => {
  async function openNewDeck() {
    await openApp();
    await addDeck('Norsk');
    await closeCardEditor();
  }

  async function openMenu() {
    await fireEvent.press(screen.getByRole('button', { name: 'More actions for Norsk' }));
  }

  it('edits the deck settings', async () => {
    await openNewDeck();

    await openMenu();
    await fireEvent.press(screen.getByRole('button', { name: 'Edit deck' }));
    expect(await screen.findByRole('header', { name: 'Deck settings' })).toBeOnTheScreen();
    const name = await screen.findByLabelText('Name, required');
    expect(name.props.value).toBe('Norsk');
    await fireEvent.changeText(name, 'Norwegian');
    await fireEvent.press(screen.getByLabelText('Front language: English'));
    await fireEvent.press(screen.getByLabelText('Back language: English'));
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('English → English')).toBeOnTheScreen();
    expect(screen).toHavePathnameWithParams(expect.stringMatching(/^\/decks\/[0-9a-f-]{36}$/));
    await act(() => router.back());
    expect(await screen.findByText('Norwegian')).toBeOnTheScreen();
    expect(screen.getByText('English → English')).toBeOnTheScreen();
  });

  it('keeps the deck when the delete is cancelled', async () => {
    await openNewDeck();

    await openMenu();
    await fireEvent.press(screen.getByRole('button', { name: 'Delete deck' }));
    expect(
      screen.getByText(
        '“Norsk” and all of its notes, cards and review history will be deleted. This cannot be undone.',
      ),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByText('Delete deck?')).toBeNull();
    expect(screen.getByText('No cards yet')).toBeOnTheScreen();
  });

  it('deletes the deck after confirmation and returns Home', async () => {
    await openNewDeck();

    await openMenu();
    await fireEvent.press(screen.getByRole('button', { name: 'Delete deck' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Delete deck' }));

    expect(await screen.findByText('No decks yet')).toBeOnTheScreen();
    expect(screen).toHavePathname('/');
  });

  it('deletes a deck from its row on Home', async () => {
    await openNewDeck();
    await act(() => router.back());
    await screen.findByText('Norsk');

    await openMenu();
    await fireEvent.press(screen.getByRole('button', { name: 'Delete deck' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Delete deck' }));

    expect(await screen.findByText('No decks yet')).toBeOnTheScreen();
  });

  it('opens the deck menu when a Home row is long-pressed', async () => {
    await openNewDeck();
    await act(() => router.back());

    await fireEvent(await screen.findByText('Norsk'), 'longPress');

    expect(await screen.findByRole('button', { name: 'Add cards' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Edit deck' })).toBeOnTheScreen();
  });

  it('says so when the deck does not exist', async () => {
    await renderRouter('./app', { initialUrl: '/decks/missing' });

    expect(await screen.findByText('This deck no longer exists.')).toBeOnTheScreen();
  });

  it('says so when the settings link points at a missing deck', async () => {
    await renderRouter('./app', { initialUrl: '/decks/missing/settings' });

    expect(await screen.findByText('This deck no longer exists.')).toBeOnTheScreen();
  });
});
