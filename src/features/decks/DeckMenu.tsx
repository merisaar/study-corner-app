import { useRouter } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';

import { useRepoContext } from '../../db/DatabaseProvider';
import { type Deck, deleteDeck } from '../../db/decks';
import { resetDeckProgress } from '../../db/reviews';
import { BottomSheet } from '../../ui/BottomSheet';
import { Button } from '../../ui/Button';
import { useTheme } from '../../ui/theme';

type Sheet = 'menu' | 'confirm' | 'reset' | null;

type Props = {
  deck: Deck;
  onDeleted: () => void;
  /** Called after the deck's progress has been reset, so counts and sessions can reload. */
  onReset?: () => void;
  /** Starts Practice all; without it, the menu opens the deck in Practice all. */
  onPracticeAll?: () => void;
  /** Label for the practice item ("Practice all" or "Practice this deck"); hidden when absent. */
  practiceLabel?: string;
  /** Called when the menu opens, so the caller can refresh what it shows. */
  onOpen?: () => void;
  /** Rendered before the ⋯ button; gets a function that opens the menu (e.g. on long press). */
  children?: (openMenu: () => void) => ReactNode;
};

/** The ⋯ button for a deck: add cards, list cards, practise, edit, reset progress or delete. */
export function DeckMenu({
  deck,
  onDeleted,
  onReset,
  onPracticeAll,
  practiceLabel,
  onOpen,
  children,
}: Props) {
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

  async function reset() {
    try {
      await resetDeckProgress(context, deck.id);
      setSheet(null);
      AccessibilityInfo.announceForAccessibility('Progress reset');
      onReset?.();
    } catch {
      setError('Could not reset progress. Please try again.');
    }
  }

  function open() {
    onOpen?.();
    setSheet('menu');
  }

  return (
    <>
      {children?.(open)}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`More actions for ${deck.name}`}
        hitSlop={4}
        onPress={open}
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
          label="Paste import"
          variant="secondary"
          onPress={() => {
            setSheet(null);
            router.push({ pathname: '/decks/[id]/import', params: { id: deck.id } });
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
        {practiceLabel ? (
          <Button
            label={practiceLabel}
            variant="secondary"
            accessibilityHint="Goes through every card in this deck without changing when they are due"
            onPress={() => {
              setSheet(null);
              if (onPracticeAll) onPracticeAll();
              else router.push({ pathname: '/decks/[id]', params: { id: deck.id, practice: '1' } });
            }}
          />
        ) : null}
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <Button
          label="Edit deck"
          variant="secondary"
          onPress={() => {
            setSheet(null);
            router.push({ pathname: '/decks/[id]/settings', params: { id: deck.id } });
          }}
        />
        <Button
          label="Reset progress"
          variant="secondary"
          onPress={() => {
            setError(null);
            setSheet('reset');
          }}
        />
        <Button
          label="Delete deck"
          variant="dangerOutline"
          onPress={() => {
            setError(null);
            setSheet('confirm');
          }}
        />
      </BottomSheet>
      <BottomSheet
        visible={sheet === 'reset'}
        title="Reset progress?"
        message={`Every card in “${deck.name}” becomes new again and its review history is deleted. Your notes and tags stay. This cannot be undone.`}
        onClose={() => setSheet(null)}
      >
        {error ? (
          <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>
            {error}
          </Text>
        ) : null}
        <Button label="Reset progress" variant="danger" onPress={reset} />
        <Button label="Cancel" variant="secondary" onPress={() => setSheet(null)} />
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
  // Separates content and practice from deck management.
  divider: {
    height: 1,
    marginVertical: 4,
  },
  error: {
    fontSize: 15,
  },
});
