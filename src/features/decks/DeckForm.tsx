import { useNavigation, usePreventRemove } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  DEFAULT_BACK_LANG,
  DEFAULT_FRONT_LANG,
  LANGUAGES,
  languageName,
} from '../../domain/languages';
import { DEFAULT_NEW_PER_DAY, type DeckInput, ValidationError } from '../../domain/validation';
import { BottomSheet } from '../../ui/BottomSheet';
import { Button } from '../../ui/Button';
import { TextField } from '../../ui/TextField';
import { useTheme } from '../../ui/theme';

type Props = {
  initial?: DeckInput;
  /** Shown above the fields where the screen has no header, as in a sheet. */
  title?: string;
  submitLabel: string;
  /** Saves the deck and returns where to go next. */
  onSubmit: (input: DeckInput) => Promise<() => void>;
};

type Errors = Partial<Record<string, string>>;

export function DeckForm({ initial, title, submitLabel, onSubmit }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [name, setName] = useState(initial?.name ?? '');
  const [frontLang, setFrontLang] = useState(
    initial ? (initial.frontLang ?? null) : DEFAULT_FRONT_LANG,
  );
  const [backLang, setBackLang] = useState(
    initial ? (initial.backLang ?? null) : DEFAULT_BACK_LANG,
  );
  const [newPerDay, setNewPerDay] = useState(String(initial?.newPerDay ?? DEFAULT_NEW_PER_DAY));
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  // New decks show only the name; editing a deck opens straight to its settings.
  const [showOptions, setShowOptions] = useState(initial !== undefined);
  // Set once saved or discarded, so leaving does not ask again.
  const [leave, setLeave] = useState<(() => void) | null>(null);
  const [discardAction, setDiscardAction] = useState<(() => void) | null>(null);

  const start = {
    name: initial?.name ?? '',
    frontLang: initial ? (initial.frontLang ?? null) : DEFAULT_FRONT_LANG,
    backLang: initial ? (initial.backLang ?? null) : DEFAULT_BACK_LANG,
    newPerDay: String(initial?.newPerDay ?? DEFAULT_NEW_PER_DAY),
  };
  const changed =
    name !== start.name ||
    frontLang !== start.frontLang ||
    backLang !== start.backLang ||
    newPerDay !== start.newPerDay;

  usePreventRemove(changed && leave === null, ({ data }) => {
    setDiscardAction(() => () => navigation.dispatch(data.action));
  });

  useEffect(() => {
    leave?.();
  }, [leave]);

  async function submit() {
    setSaving(true);
    setErrors({});
    try {
      // An empty or non-numeric entry becomes NaN, which validation rejects.
      const count = /^\d+$/.test(newPerDay.trim()) ? Number(newPerDay.trim()) : Number.NaN;
      const next = await onSubmit({ name, frontLang, backLang, newPerDay: count });
      setLeave(() => next);
    } catch (error) {
      if (error instanceof ValidationError) {
        setErrors({ [error.field]: error.message });
        if (error.field !== 'name') setShowOptions(true);
      } else {
        setErrors({ form: 'Could not save the deck. Please try again.' });
      }
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[styles.screen, { backgroundColor: colors.bg }]}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {title ? (
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
            {title}
          </Text>
        ) : null}
        <TextField
          label="Name"
          value={name}
          onChangeText={(text) => {
            setName(text);
            setErrors(({ name: _cleared, ...rest }) => rest);
          }}
          error={errors.name}
          required
        />
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showOptions }}
          accessibilityLabel="Language & daily goal"
          onPress={() => setShowOptions((shown) => !shown)}
          style={styles.toggle}
        >
          <Text style={[styles.label, { color: colors.text }]}>
            {showOptions ? '▾' : '▸'} Language & daily goal
          </Text>
          {showOptions ? null : (
            <Text style={[styles.summary, { color: colors.textMuted }]}>
              {languageName(frontLang)} → {languageName(backLang)} · {newPerDay} new per day
            </Text>
          )}
        </Pressable>
        {showOptions ? (
          <>
            <LanguagePicker
              label="Front language"
              value={frontLang}
              onChange={setFrontLang}
              error={errors.frontLang}
            />
            <LanguagePicker
              label="Back language"
              value={backLang}
              onChange={setBackLang}
              error={errors.backLang}
            />
            <TextField
              label="New cards per day"
              value={newPerDay}
              onChangeText={setNewPerDay}
              keyboardType="number-pad"
              maxLength={4}
              error={errors.newPerDay}
            />
          </>
        ) : null}
        {errors.form ? (
          <Text accessibilityRole="alert" style={[styles.formError, { color: colors.danger }]}>
            {errors.form}
          </Text>
        ) : null}
      </ScrollView>
      <View
        style={[styles.footer, { borderColor: colors.border, paddingBottom: 12 + insets.bottom }]}
      >
        <Button label={submitLabel} onPress={submit} disabled={saving || name.trim() === ''} />
      </View>
      <BottomSheet
        visible={discardAction !== null}
        title="Discard changes?"
        message="Your changes to this deck have not been saved."
        onClose={() => setDiscardAction(null)}
      >
        <Button label="Keep editing" variant="secondary" onPress={() => setDiscardAction(null)} />
        <Button
          label="Discard"
          variant="danger"
          onPress={() => {
            // Stop guarding first, then leave once that has taken effect.
            setLeave(() => discardAction);
            setDiscardAction(null);
          }}
        />
      </BottomSheet>
    </KeyboardAvoidingView>
  );
}

function LanguagePicker({
  label,
  value,
  onChange,
  error,
}: {
  label: string;
  value: string | null;
  onChange: (tag: string | null) => void;
  error?: string;
}) {
  const { colors } = useTheme();

  return (
    <View style={styles.field} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <View style={styles.chips}>
        {LANGUAGES.map((option) => {
          const selected = option.tag === value;
          return (
            <Pressable
              key={option.tag}
              accessibilityRole="radio"
              accessibilityLabel={`${label}: ${option.name}`}
              accessibilityState={{ checked: selected }}
              onPress={() => onChange(option.tag)}
              style={[
                styles.chip,
                {
                  backgroundColor: selected ? colors.accentStrong : colors.surfaceMuted,
                  borderColor: selected ? colors.accentStrong : colors.border,
                },
              ]}
            >
              <Text style={{ color: selected ? colors.bg : colors.text, fontSize: 15 }}>
                {selected ? '✓ ' : ''}
                {option.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {error ? (
        <Text accessibilityRole="alert" style={[styles.formError, { color: colors.danger }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  footer: {
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  content: {
    padding: 20,
    gap: 20,
  },
  field: {
    gap: 6,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    minHeight: 48,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  toggle: {
    minHeight: 48,
    justifyContent: 'center',
    gap: 4,
  },
  summary: {
    fontSize: 15,
  },
  formError: {
    fontSize: 15,
  },
});
