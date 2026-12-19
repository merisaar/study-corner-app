import { renderRouter, screen } from 'expo-router/testing-library';

describe('app routes', () => {
  it('opens on the home screen', async () => {
    await renderRouter('./app');

    expect(screen).toHavePathname('/');
    expect(screen.getByText('No decks yet')).toBeOnTheScreen();
  });
});
