import { useRouter } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text } from 'react-native';

import { useRepoContext } from '../../db/DatabaseProvider';
import { type Deck, deleteDeck } from '../../db/decks';
import { BottomSheet } from '../../ui/BottomSheet';
import { Button } from '../../ui/Button';
import { useTheme } from '../../ui/theme';

type Sheet = 'menu' | 'confirm' | null;

type Props = {
  deck: Deck;
  onDeleted: () => void;
  /** Rendered before the ⋯ button; gets a function that opens the menu (e.g. on long press). */
  children?: (openMenu: () => void) => ReactNode;
};

/** The ⋯ button for a deck: add cards, list cards, edit or delete the deck. */
export function DeckMenu({ deck, onDeleted, children }: Props) {
  const { colors } = useTheme();
  const router = useRouter();
  const context = useRepoContext();
  const [sheet, setSheet] = useState<Sheet>(null);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    try {
      await deleteDeck(context, deck.id);
      setSheet(null);
      AccessibilityInfo.announceForAccessibility('Deck deleted');
      onDeleted();
    } catch {
      setError('Could not delete the deck. Please try again.');
    }
  }

  return (
    <>
      {children?.(() => setSheet('menu'))}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`More actions for ${deck.name}`}
        hitSlop={4}
        onPress={() => setSheet('menu')}
        style={({ pressed }) => [styles.more, { opacity: pressed ? 0.6 : 1 }]}
      >
        <Text style={[styles.dots, { color: colors.text }]}>⋯</Text>
      </Pressable>
      <BottomSheet visible={sheet === 'menu'} title={deck.name} onClose={() => setSheet(null)}>
        <Button
          label="Add cards"
          onPress={() => {
            setSheet(null);
            router.push({ pathname: '/decks/[id]/notes/new', params: { id: deck.id } });
          }}
        />
        <Button
          label="Cards"
          variant="secondary"
          onPress={() => {
            setSheet(null);
            router.push({ pathname: '/decks/[id]/cards', params: { id: deck.id } });
          }}
        />
        <Button
          label="Edit deck"
          variant="secondary"
          onPress={() => {
            setSheet(null);
            router.push({ pathname: '/decks/[id]/settings', params: { id: deck.id } });
          }}
        />
        <Button
          label="Delete deck"
          variant="secondary"
          onPress={() => {
            setError(null);
            setSheet('confirm');
          }}
        />
      </BottomSheet>
      <BottomSheet
        visible={sheet === 'confirm'}
        title="Delete deck?"
        message={`“${deck.name}” and all of its notes, cards and review history will be deleted. This cannot be undone.`}
        onClose={() => setSheet(null)}
      >
        {error ? (
          <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>
            {error}
          </Text>
        ) : null}
        <Button label="Delete deck" variant="danger" onPress={remove} />
        <Button label="Cancel" variant="secondary" onPress={() => setSheet(null)} />
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  more: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: {
    fontSize: 24,
    fontWeight: '600',
  },
  error: {
    fontSize: 15,
  },
});
