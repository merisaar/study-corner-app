import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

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

async function addDeck(name: string, options: { language?: string; newPerDay?: string } = {}) {
  await fireEvent.changeText(await openNewDeckForm(), name);
  if (options.language || options.newPerDay !== undefined) {
    await fireEvent.press(screen.getByRole('button', { name: 'Language & daily goal' }));
  }
  if (options.language) {
    await fireEvent.press(screen.getByLabelText(`Front language: ${options.language}`));
  }
  if (options.newPerDay !== undefined) {
    await fireEvent.changeText(screen.getByLabelText('New cards per day'), options.newPerDay);
  }
  await fireEvent.press(screen.getByRole('button', { name: 'Add deck' }));
}

describe('adding a deck', () => {
  it('saves the deck and opens it', async () => {
    await openApp();

    await addDeck('Norsk', { language: 'Norwegian (Bokmål)', newPerDay: '15' });

    expect(await screen.findByText('Norwegian (Bokmål)')).toBeOnTheScreen();
    expect(screen).toHavePathnameWithParams(expect.stringMatching(/^\/decks\/[0-9a-f-]{36}$/));
    expect(screen.getByText('15')).toBeOnTheScreen();
    expect(screen.getByText('English')).toBeOnTheScreen();
  });

  it('shows only the name until the options are opened', async () => {
    await openApp();
    await openNewDeckForm();

    expect(screen.getByText('Norwegian (Bokmål) → English · 10 new per day')).toBeOnTheScreen();
    expect(screen.queryByLabelText('New cards per day')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Language & daily goal' }));
    expect(screen.getByLabelText('New cards per day')).toBeOnTheScreen();
  });

  it('keeps Add deck disabled until the name has text', async () => {
    await openApp();
    const name = await openNewDeckForm();
    const add = screen.getByRole('button', { name: 'Add deck' });

    expect(add).toBeDisabled();
    await fireEvent.changeText(name, '   ');
    expect(add).toBeDisabled();
    await fireEvent.changeText(name, 'N');
    expect(add).toBeEnabled();
  });

  it('rejects a new-cards-per-day value that is not a whole number', async () => {
    await openApp();

    await addDeck('Norsk', { newPerDay: '' });

    expect(
      await screen.findByText('New cards per day must be a whole number from 0 to 9999.'),
    ).toBeOnTheScreen();
    expect(screen).toHavePathname('/decks/new');
  });

  it('lists added decks on Home by name', async () => {
    await openApp();
    await addDeck('spansk');
    await screen.findByText('Front language');
    await act(() => router.back());
    await addDeck('Norsk', { language: 'Norwegian (Bokmål)' });
    await screen.findByText('Front language');
    await act(() => router.back());

    const names = await screen.findAllByText(/^(Norsk|spansk)$/);
    expect(names.map((node) => node.props.children)).toEqual(['Norsk', 'spansk']);
    expect(screen.getAllByText('Norwegian (Bokmål) → English')).toHaveLength(2);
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
    await screen.findByText('Front language');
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
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findAllByText('English')).toHaveLength(2);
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
    expect(screen.getByText('Front language')).toBeOnTheScreen();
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

  it('says so when the deck does not exist', async () => {
    await renderRouter('./app', { initialUrl: '/decks/missing' });

    expect(await screen.findByText('This deck no longer exists.')).toBeOnTheScreen();
  });

  it('says so when the settings link points at a missing deck', async () => {
    await renderRouter('./app', { initialUrl: '/decks/missing/settings' });

    expect(await screen.findByText('This deck no longer exists.')).toBeOnTheScreen();
  });
});
