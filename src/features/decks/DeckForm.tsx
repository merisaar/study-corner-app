import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { DEFAULT_BACK_LANG, DEFAULT_FRONT_LANG, LANGUAGES } from '../../domain/languages';
import { DEFAULT_NEW_PER_DAY, type DeckInput, ValidationError } from '../../domain/validation';
import { Button } from '../../ui/Button';
import { TextField } from '../../ui/TextField';
import { useTheme } from '../../ui/theme';

type Props = {
  initial?: DeckInput;
  submitLabel: string;
  onSubmit: (input: DeckInput) => Promise<void>;
};

type Errors = Partial<Record<string, string>>;

export function DeckForm({ initial, submitLabel, onSubmit }: Props) {
  const { colors } = useTheme();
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

  async function submit() {
    setSaving(true);
    setErrors({});
    try {
      // An empty or non-numeric entry becomes NaN, which validation rejects.
      const count = /^\d+$/.test(newPerDay.trim()) ? Number(newPerDay.trim()) : Number.NaN;
      await onSubmit({ name, frontLang, backLang, newPerDay: count });
    } catch (error) {
      setErrors(
        error instanceof ValidationError
          ? { [error.field]: error.message }
          : { form: 'Could not save the deck. Please try again.' },
      );
      setSaving(false);
    }
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <TextField label="Name" value={name} onChangeText={setName} error={errors.name} />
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
      {errors.form ? (
        <Text accessibilityRole="alert" style={[styles.formError, { color: colors.text }]}>
          {errors.form}
        </Text>
      ) : null}
      <Button label={submitLabel} onPress={submit} disabled={saving} />
    </ScrollView>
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
        <Text accessibilityRole="alert" style={[styles.formError, { color: colors.text }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    gap: 20,
  },
  field: {
    gap: 6,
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
  formError: {
    fontSize: 15,
  },
});
