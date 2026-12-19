import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { Alert, type AlertButton } from 'react-native';

async function openNewDeck() {
  await renderRouter('./app');
  await fireEvent.press(await screen.findByRole('button', { name: 'Add deck' }));
  await fireEvent.changeText(await screen.findByLabelText('Name'), 'Norsk');
  await fireEvent.press(screen.getByRole('button', { name: 'Add deck' }));
  await screen.findByText('No notes yet.');
}

async function addNote(fields: { front: string; back: string; example?: string; tags?: string }) {
  await fireEvent.press(screen.getByRole('button', { name: 'Add note' }));
  await fireEvent.changeText(await screen.findByLabelText('Front'), fields.front);
  await fireEvent.changeText(screen.getByLabelText('Back'), fields.back);
  if (fields.example) {
    await fireEvent.changeText(screen.getByLabelText('Example (optional)'), fields.example);
  }
  if (fields.tags) await fireEvent.changeText(screen.getByLabelText('Tags'), fields.tags);
  await fireEvent.press(screen.getByRole('button', { name: 'Add note' }));
}

function pressAlertButton(text: string) {
  const buttons = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2] as AlertButton[];
  return buttons.find((button) => button.text === text)?.onPress?.();
}

beforeEach(() => {
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('notes in a deck', () => {
  it('adds a note and lists it with its tags', async () => {
    await openNewDeck();

    await addNote({ front: 'blåbær', back: 'blueberry', tags: 'mat A1' });

    expect(await screen.findByText('blåbær')).toBeOnTheScreen();
    expect(screen.getByText('blueberry')).toBeOnTheScreen();
    expect(screen.getByText('#A1 #mat')).toBeOnTheScreen();
    expect(screen.queryByText('No notes yet.')).toBeNull();
  });

  it('requires a front and a back', async () => {
    await openNewDeck();

    await addNote({ front: 'hus', back: ' ' });

    expect(await screen.findByText('Back is required.')).toBeOnTheScreen();
  });

  it('filters the list by tag', async () => {
    await openNewDeck();
    await addNote({ front: 'hus', back: 'house', tags: 'noun' });
    await screen.findByText('hus');
    await addNote({ front: 'gå', back: 'walk', tags: 'verb' });
    await screen.findByText('gå');

    await fireEvent.press(screen.getByLabelText('Tag filter: verb'));

    expect(await screen.findByText('gå')).toBeOnTheScreen();
    expect(screen.queryByText('hus')).toBeNull();

    await fireEvent.press(screen.getByLabelText('Tag filter: All'));
    expect(await screen.findByText('hus')).toBeOnTheScreen();
  });

  it('edits a note', async () => {
    await openNewDeck();
    await addNote({ front: 'hus', back: 'hose' });
    await fireEvent.press(await screen.findByText('hus'));

    const back = await screen.findByLabelText('Back');
    expect(back.props.value).toBe('hose');
    await fireEvent.changeText(back, 'house');
    await fireEvent.changeText(screen.getByLabelText('Tags'), 'noun');
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('house')).toBeOnTheScreen();
    expect(screen.getByText('#noun')).toBeOnTheScreen();
  });

  it('deletes a note after confirmation', async () => {
    await openNewDeck();
    await addNote({ front: 'hus', back: 'house' });
    await fireEvent.press(await screen.findByText('hus'));

    await fireEvent.press(await screen.findByRole('button', { name: 'Delete note' }));
    await pressAlertButton('Cancel');
    expect(screen.getByRole('button', { name: 'Save' })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Delete note' }));
    await pressAlertButton('Delete');

    expect(await screen.findByText('No notes yet.')).toBeOnTheScreen();
  });

  it('shows a message for a note that does not exist', async () => {
    await renderRouter('./app', { initialUrl: '/notes/missing' });

    expect(await screen.findByText('This note no longer exists.')).toBeOnTheScreen();
  });

  it('keeps the notes after leaving and reopening the deck', async () => {
    await openNewDeck();
    await addNote({ front: 'hus', back: 'house' });
    await screen.findByText('hus');

    await act(() => router.back());
    await fireEvent.press(await screen.findByText('Norsk'));

    expect(await screen.findByText('hus')).toBeOnTheScreen();
  });
});
