import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

describe('HomeScreen', () => {
  it('shows the empty state when there are no decks', async () => {
    await renderRouter('./app');

    expect(await screen.findByRole('header', { name: 'No decks yet' })).toBeOnTheScreen();
    expect(
      screen.getByText('Create your first deck to start storing your words and phrases.'),
    ).toBeOnTheScreen();
  });

  it('opens the new deck form from Create your first deck', async () => {
    await renderRouter('./app');

    await fireEvent.press(await screen.findByRole('button', { name: 'Create your first deck' }));

    expect(screen).toHavePathname('/decks/new');
    expect(await screen.findByLabelText('Name, required')).toBeOnTheScreen();
  });
});
