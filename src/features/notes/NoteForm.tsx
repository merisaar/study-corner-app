import { useNavigation, usePreventRemove } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  type TextInputInstance,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type NoteInput, ValidationError } from '../../domain/validation';
import { BottomSheet } from '../../ui/BottomSheet';
import { Button } from '../../ui/Button';
import { TextField } from '../../ui/TextField';
import { useTheme } from '../../ui/theme';
import { Toast } from '../../ui/Toast';

export type NoteValues = {
  front: string;
  back: string;
  example: string;
  note: string;
  tags: string;
};

const BLANK: NoteValues = { front: '', back: '', example: '', note: '', tags: '' };

type Props = {
  initial?: NoteValues;
  /** The deck's language names, shown on the Front and Back labels; null when unset. */
  frontLanguage: string | null;
  backLanguage: string | null;
  submitLabel: string;
  /**
   * Saves the note. Return where to go next to leave the form; return nothing to
   * stay, clear the fields and get ready for the next note.
   */
  onSubmit: (input: NoteInput) => Promise<(() => void) | void>;
};

type Errors = Partial<Record<keyof NoteValues | 'form', string>>;

export function NoteForm({
  initial = BLANK,
  frontLanguage,
  backLanguage,
  submitLabel,
  onSubmit,
}: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [start, setStart] = useState(initial);
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  // Set once saved or discarded, so leaving does not ask again.
  const [leave, setLeave] = useState<(() => void) | null>(null);
  const [discardAction, setDiscardAction] = useState<(() => void) | null>(null);

  const front = useRef<TextInputInstance>(null);
  const back = useRef<TextInputInstance>(null);
  const example = useRef<TextInputInstance>(null);
  const note = useRef<TextInputInstance>(null);
  const tags = useRef<TextInputInstance>(null);

  const changed = (Object.keys(values) as (keyof NoteValues)[]).some(
    (key) => values[key] !== start[key],
  );
  const ready = values.front.trim() !== '' && values.back.trim() !== '';

  usePreventRemove(changed && leave === null, ({ data }) => {
    setDiscardAction(() => () => navigation.dispatch(data.action));
  });

  useEffect(() => {
    leave?.();
  }, [leave]);

  function set(key: keyof NoteValues) {
    return (text: string) => {
      setValues((current) => ({ ...current, [key]: text }));
      setErrors(({ [key]: _cleared, ...rest }) => rest);
    };
  }

  async function submit() {
    setSaving(true);
    setErrors({});
    try {
      const next = await onSubmit(values);
      if (next) {
        setLeave(() => next);
        return;
      }
      setStart(BLANK);
      setValues(BLANK);
      setSavedCount((count) => count + 1);
      front.current?.focus();
    } catch (error) {
      if (error instanceof ValidationError) {
        setErrors({ [error.field]: error.message });
      } else {
        setErrors({ form: 'Could not save the card. Please try again.' });
      }
    }
    setSaving(false);
  }

  return (
    <KeyboardAvoidingView
      // Android already shrinks the window for the keyboard; only iOS needs padding.
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.screen, { backgroundColor: colors.bg }]}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TextField
          ref={front}
          label={frontLanguage ? `Front · ${frontLanguage}` : 'Front'}
          value={values.front}
          onChangeText={set('front')}
          error={errors.front}
          required
          multiline
          autoFocus
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => back.current?.focus()}
        />
        <TextField
          ref={back}
          label={backLanguage ? `Back · ${backLanguage}` : 'Back'}
          value={values.back}
          onChangeText={set('back')}
          error={errors.back}
          required
          multiline
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => example.current?.focus()}
        />
        <TextField
          ref={example}
          label="Example"
          value={values.example}
          onChangeText={set('example')}
          placeholder="Optional"
          multiline
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => note.current?.focus()}
        />
        <TextField
          ref={note}
          label="Note"
          value={values.note}
          onChangeText={set('note')}
          placeholder="Optional"
          multiline
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => tags.current?.focus()}
        />
        <TextField
          ref={tags}
          label="Tags"
          value={values.tags}
          onChangeText={set('tags')}
          placeholder="e.g. verb A1"
          hint="Separate tags with spaces."
          autoCapitalize="none"
          returnKeyType="done"
          submitBehavior="blurAndSubmit"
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
        <Button label={submitLabel} onPress={submit} disabled={saving || !ready} />
      </View>
      <Toast message="Card saved" id={savedCount} />
      <BottomSheet
        visible={discardAction !== null}
        title="Discard changes?"
        message="Your changes to this card have not been saved."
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

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    padding: 20,
    gap: 20,
  },
  footer: {
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  formError: {
    fontSize: 15,
  },
});
