import { render, screen } from '@testing-library/react-native';
import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import { DatabaseProvider, useRepoContext } from './DatabaseProvider';
import type { RepoContext } from './types';

function Probe({ onContext }: { onContext: (context: RepoContext) => void }) {
  const context = useRepoContext();
  const [tables, setTables] = useState<string | null>(null);

  useEffect(() => {
    onContext(context);
    context.db
      .getAllAsync<{ name: string }>(
        "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
        [],
      )
      .then((rows) => setTables(rows.map((row) => row.name).join(',')));
  }, [context, onContext]);

  return tables === null ? null : <Text>tables: {tables}</Text>;
}

describe('DatabaseProvider', () => {
  it('migrates the database before rendering children', async () => {
    const onContext = jest.fn();

    await render(
      <DatabaseProvider>
        <Probe onContext={onContext} />
      </DatabaseProvider>,
    );

    expect(await screen.findByText('tables: cards,decks,note_tags,notes,review_logs,tags')).toBeOnTheScreen();
    const context: RepoContext = onContext.mock.calls[0][0];
    expect(context.newId()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(context.newId()).not.toBe(context.newId());
    expect(context.now()).toBeGreaterThan(Date.UTC(2026, 0, 1));
  });
});
