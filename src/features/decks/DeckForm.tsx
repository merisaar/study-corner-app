import { useNavigation, usePreventRemove } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DEFAULT_BACK_LANG, DEFAULT_FRONT_LANG, LANGUAGES } from '../../domain/languages';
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
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  // Set once saved or discarded, so leaving does not ask again.
  const [leave, setLeave] = useState<(() => void) | null>(null);
  const [discardAction, setDiscardAction] = useState<(() => void) | null>(null);

  const start = {
    name: initial?.name ?? '',
    frontLang: initial ? (initial.frontLang ?? null) : DEFAULT_FRONT_LANG,
    backLang: initial ? (initial.backLang ?? null) : DEFAULT_BACK_LANG,
  };
  const changed =
    name !== start.name || frontLang !== start.frontLang || backLang !== start.backLang;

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
      // The daily limit for new cards is not editable for now; keep the deck's value.
      const newPerDay = initial?.newPerDay ?? DEFAULT_NEW_PER_DAY;
      const next = await onSubmit({ name, frontLang, backLang, newPerDay });
      setLeave(() => next);
    } catch (error) {
      if (error instanceof ValidationError) {
        setErrors({ [error.field]: error.message });
      } else {
        setErrors({ form: 'Could not save the deck. Please try again.' });
      }
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView
      // Android already shrinks the window for the keyboard; padding on top of that
      // pushed the form off screen. Only iOS needs the extra padding.
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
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
          placeholder="e.g. Everyday phrases, Travel & food"
          autoFocus={initial === undefined}
          required
        />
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
        <Button label="Keep editing" onPress={() => setDiscardAction(null)} />
        <Button
          label="Discard"
          variant="secondary"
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
      <View style={[styles.segments, { backgroundColor: colors.surfaceMuted }]}>
        {[{ tag: null, name: 'None' }, ...LANGUAGES].map((option) => {
          const selected = option.tag === value;
          return (
            <Pressable
              key={option.tag ?? 'none'}
              accessibilityRole="radio"
              accessibilityLabel={`${label}: ${option.name}`}
              accessibilityState={{ checked: selected }}
              onPress={() => onChange(option.tag)}
              style={[styles.segment, selected ? { backgroundColor: colors.accentStrong } : null]}
            >
              <Text
                numberOfLines={2}
                style={[styles.segmentText, { color: selected ? colors.bg : colors.text }]}
              >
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
  segments: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  segment: {
    flex: 1,
    minHeight: 48,
    borderRadius: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: {
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  formError: {
    fontSize: 15,
  },
});
