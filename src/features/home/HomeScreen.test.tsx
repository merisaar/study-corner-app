import { render, screen } from '@testing-library/react-native';

import { HomeScreen } from './HomeScreen';

describe('HomeScreen', () => {
  it('shows the empty state when there are no decks', async () => {
    await render(<HomeScreen />);

    expect(screen.getByRole('header', { name: 'No decks yet' })).toBeOnTheScreen();
    expect(screen.getByText('Decks you add will show up here.')).toBeOnTheScreen();
  });
});
