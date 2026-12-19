import { fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

describe('HomeScreen', () => {
  it('shows the empty state when there are no decks', async () => {
    await renderRouter('./app');

    expect(await screen.findByRole('header', { name: 'No decks yet' })).toBeOnTheScreen();
    expect(screen.getByText('Decks you add will show up here.')).toBeOnTheScreen();
  });

  it('opens the new deck form from Add deck', async () => {
    await renderRouter('./app');

    await fireEvent.press(await screen.findByRole('button', { name: 'Add deck' }));

    expect(screen).toHavePathname('/decks/new');
    expect(await screen.findByLabelText('Name')).toBeOnTheScreen();
  });
});
