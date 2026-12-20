import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Deck } from '../../db/decks';
import { BottomSheet } from '../../ui/BottomSheet';
import { useTheme } from '../../ui/theme';

type Props = {
  decks: Deck[];
  selectedId: string;
  onSelect: (id: string) => void;
};

/** A compact "Deck" row that opens a bottom sheet to pick which deck a card goes in. */
export function DeckPicker({ decks, selectedId, onSelect }: Props) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const selected = decks.find((deck) => deck.id === selectedId);

  return (
    <>
      <View style={styles.field}>
        <Text style={[styles.label, { color: colors.text }]}>Deck</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Deck: ${selected?.name ?? ''}`}
          accessibilityHint="Choose which deck the card goes in"
          onPress={() => setOpen(true)}
          style={({ pressed }) => [
            styles.box,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity: pressed ? 0.6 : 1,
            },
          ]}
        >
          <Text style={[styles.value, { color: colors.text }]} numberOfLines={1}>
            {selected?.name}
          </Text>
          <Text style={[styles.arrow, { color: colors.text }]}>▼</Text>
        </Pressable>
      </View>
      <BottomSheet visible={open} title="Choose deck" onClose={() => setOpen(false)}>
        <View accessibilityRole="radiogroup">
          {decks.map((deck) => {
            const active = deck.id === selectedId;
            return (
              <Pressable
                key={deck.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                onPress={() => {
                  onSelect(deck.id);
                  setOpen(false);
                }}
                style={({ pressed }) => [
                  styles.option,
                  { borderColor: colors.border, opacity: pressed ? 0.6 : 1 },
                ]}
              >
                <Text style={[styles.optionText, { color: colors.text }]}>{deck.name}</Text>
                {active ? (
                  <Text style={[styles.check, { color: colors.accentStrong }]}>✓</Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  // Matches TextField: label above a rounded box.
  field: {
    gap: 6,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
  },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    gap: 12,
  },
  value: {
    flex: 1,
    fontSize: 16,
  },
  arrow: {
    fontSize: 11,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    borderBottomWidth: 1,
  },
  optionText: {
    flex: 1,
    fontSize: 17,
  },
  check: {
    fontSize: 18,
  },
});
