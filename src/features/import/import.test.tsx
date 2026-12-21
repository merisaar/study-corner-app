import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

import { MAX_PASTE_ROWS } from '../../domain/pasteImport';

/** Creates the deck "Norsk", optionally with cards, and opens Paste import from the deck. */
async function openPasteImport(...cards: { front: string; back: string }[]) {
  await renderRouter('./app');
  await fireEvent.press(await screen.findByRole('button', { name: 'Create your first deck' }));
  await fireEvent.changeText(await screen.findByLabelText('Name, required'), 'Norsk');
  await fireEvent.press(screen.getByRole('button', { name: 'Create deck' }));
  for (const card of cards) {
    await fireEvent.changeText(await screen.findByLabelText('Front, required'), card.front);
    await fireEvent.changeText(screen.getByLabelText('Back, required'), card.back);
    await fireEvent.press(screen.getByRole('button', { name: 'Save card' }));
    await screen.findByText('Card saved', { includeHiddenElements: true });
  }
  await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
  if (cards.length === 0) {
    await fireEvent.press(await screen.findByRole('button', { name: 'Paste import' }));
  } else {
    await fireEvent.press(await screen.findByRole('button', { name: 'More actions for Norsk' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Paste import' }));
  }
  await screen.findByLabelText('Rows to import');
}

async function paste(text: string) {
  await fireEvent.changeText(screen.getByLabelText('Rows to import'), text);
  await fireEvent.press(screen.getByRole('button', { name: 'Preview' }));
}

describe('paste import', () => {
  it('previews the rows, then imports them into the deck', async () => {
    await openPasteImport();
    expect(screen.getByRole('button', { name: 'Preview' })).toBeDisabled();

    await paste('front;back;example\nhus;house;Et hus.\nbil;car\n;mangler\nkatt');

    expect(await screen.findByLabelText('To add: 2')).toBeOnTheScreen();
    expect(screen.getByLabelText('Duplicates: 0')).toBeOnTheScreen();
    expect(screen.getByLabelText('Invalid: 2')).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Separator: Semicolon' })).toBeChecked();
    expect(screen.getByText('Missing front')).toBeOnTheScreen();
    expect(screen.getByText('Missing back')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Import 2 notes' }));

    // Back on the deck: two notes, so the session starts with two new cards.
    expect(await screen.findByText('1 / 2')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Rows to import')).toBeNull();
  });

  it('skips duplicates of cards already in the deck', async () => {
    await openPasteImport({ front: 'hus', back: 'house' });

    await paste('hus,house\nbil,car');

    expect(await screen.findByLabelText('To add: 1')).toBeOnTheScreen();
    expect(screen.getByLabelText('Duplicates: 1')).toBeOnTheScreen();
    expect(screen.getByText('Duplicate, skipped')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Import 1 note' }));
    // Two notes now: the review introduces two new cards.
    expect(await screen.findByText('1 / 2')).toBeOnTheScreen();
  });

  it('lets the separator be changed in the preview', async () => {
    await openPasteImport();
    await paste('hus;house,big');
    expect(await screen.findByLabelText('To add: 1')).toBeOnTheScreen();
    expect(screen.getByText('hus · house,big')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('radio', { name: 'Separator: Comma' }));

    expect(await screen.findByText('hus;house · big')).toBeOnTheScreen();
  });

  it('cannot import when no row is valid, and Edit goes back to the text', async () => {
    await openPasteImport();
    await paste('hus');

    expect(await screen.findByRole('button', { name: 'Import 0 notes' })).toBeDisabled();
    await fireEvent.press(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByLabelText('Rows to import')).toHaveDisplayValue('hus');
  });

  it(`rejects more than ${MAX_PASTE_ROWS} rows with a message under the box`, async () => {
    await openPasteImport();
    const rows = Array.from({ length: MAX_PASTE_ROWS + 1 }, (_, i) => `w${i},v${i}`);

    await paste(rows.join('\n'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'That is 2,001 rows. Paste at most 2,000 at a time.',
    );
    expect(screen.getByLabelText('Rows to import')).toBeOnTheScreen();
  });

  it('asks before discarding pasted rows', async () => {
    await openPasteImport();
    await fireEvent.changeText(screen.getByLabelText('Rows to import'), 'hus,house');

    await act(() => router.back());

    expect(await screen.findByText('Discard changes?')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Discard' }));
    expect(await screen.findByText('No cards yet')).toBeOnTheScreen();
  });
});
