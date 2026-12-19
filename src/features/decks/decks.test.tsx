import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { Alert, type AlertButton } from 'react-native';

async function openApp() {
  await renderRouter('./app');
  await screen.findByText('No decks yet');
}

async function addDeck(name: string, options: { language?: string; newPerDay?: string } = {}) {
  await fireEvent.press(
    screen.queryByRole('button', { name: 'Create your first deck' }) ??
      screen.getByRole('button', { name: 'Add deck' }),
  );
  await fireEvent.changeText(await screen.findByLabelText('Name'), name);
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

function pressAlertButton(text: string) {
  const alert = jest.mocked(Alert.alert);
  const buttons = alert.mock.calls.at(-1)?.[2] as AlertButton[];
  return buttons.find((button) => button.text === text)?.onPress?.();
}

beforeEach(() => {
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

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
    await fireEvent.press(screen.getByRole('button', { name: 'Create your first deck' }));

    expect(await screen.findByLabelText('Name')).toBeOnTheScreen();
    expect(screen.getByText('Norwegian (Bokmål) → English · 10 new per day')).toBeOnTheScreen();
    expect(screen.queryByLabelText('New cards per day')).toBeNull();
    expect(screen.queryByText('Deck name is required.')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Language & daily goal' }));
    expect(screen.getByLabelText('New cards per day')).toBeOnTheScreen();
  });

  it('clears the name error once the user types a name', async () => {
    await openApp();
    await addDeck('   ');
    await screen.findByText('Deck name is required.');

    await fireEvent.changeText(screen.getByLabelText('Name'), 'N');

    expect(screen.queryByText('Deck name is required.')).toBeNull();
  });

  it('shows a plain error and saves nothing when the name is blank', async () => {
    await openApp();

    await addDeck('   ');

    expect(await screen.findByText('Deck name is required.')).toBeOnTheScreen();
    expect(screen).toHavePathname('/decks/new');
  });

  it('rejects a new-cards-per-day value that is not a whole number', async () => {
    await openApp();

    await addDeck('Norsk', { newPerDay: '' });

    expect(
      await screen.findByText('New cards per day must be a whole number from 0 to 9999.'),
    ).toBeOnTheScreen();
  });

  it('lists added decks on Home by name', async () => {
    await openApp();
    await addDeck('spansk');
    await screen.findByText('Deck settings');
    await act(() => router.back());
    await addDeck('Norsk', { language: 'Norwegian (Bokmål)' });
    await screen.findByText('Deck settings');
    await act(() => router.back());

    const names = await screen.findAllByText(/^(Norsk|spansk)$/);
    expect(names.map((node) => node.props.children)).toEqual(['Norsk', 'spansk']);
    expect(screen.getAllByText('Norwegian (Bokmål) → English')).toHaveLength(2);
  });
});

describe('deck screen', () => {
  async function openNewDeck() {
    await openApp();
    await addDeck('Norsk');
    await screen.findByText('Deck settings');
  }

  it('edits the deck settings', async () => {
    await openNewDeck();

    await fireEvent.press(screen.getByRole('button', { name: 'Deck settings' }));
    const name = await screen.findByLabelText('Name');
    expect(name.props.value).toBe('Norsk');
    await fireEvent.changeText(name, 'Norwegian');
    await fireEvent.press(screen.getByLabelText('Front language: English'));
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findAllByText('English')).toHaveLength(2);
    expect(screen).toHavePathnameWithParams(expect.stringMatching(/^\/decks\/[0-9a-f-]{36}$/));
    await act(() => router.back());
    expect(await screen.findByText('Norwegian')).toBeOnTheScreen();
    expect(screen.getByText('English → English')).toBeOnTheScreen();
  });

  it('keeps the deck when the delete is cancelled', async () => {
    await openNewDeck();

    await fireEvent.press(screen.getByRole('button', { name: 'Delete deck' }));
    expect(Alert.alert).toHaveBeenCalledWith(
      'Delete deck?',
      '“Norsk” and everything in it will be deleted. This cannot be undone.',
      expect.any(Array),
    );
    await pressAlertButton('Cancel');

    expect(screen.getByText('Deck settings')).toBeOnTheScreen();
  });

  it('deletes the deck after confirmation and returns Home', async () => {
    await openNewDeck();

    await fireEvent.press(screen.getByRole('button', { name: 'Delete deck' }));
    await pressAlertButton('Delete');

    expect(await screen.findByText('No decks yet')).toBeOnTheScreen();
    expect(screen).toHavePathname('/');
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
