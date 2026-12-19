import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { type NoteInput, ValidationError } from '../../domain/validation';
import { Button } from '../../ui/Button';
import { TextField } from '../../ui/TextField';
import { useTheme } from '../../ui/theme';

type Props = {
  initial?: {
    front: string;
    back: string;
    example: string | null;
    note: string | null;
    tags: string[];
  };
  submitLabel: string;
  onSubmit: (input: NoteInput) => Promise<void>;
  onDelete?: () => void;
};

export function NoteForm({ initial, submitLabel, onSubmit, onDelete }: Props) {
  const { colors } = useTheme();
  const [front, setFront] = useState(initial?.front ?? '');
  const [back, setBack] = useState(initial?.back ?? '');
  const [example, setExample] = useState(initial?.example ?? '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [tags, setTags] = useState(initial?.tags.join(' ') ?? '');
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [saving, setSaving] = useState(false);

  async function submit() {
    setSaving(true);
    setErrors({});
    try {
      await onSubmit({ front, back, example, note, tags });
    } catch (error) {
      setErrors(
        error instanceof ValidationError
          ? { [error.field]: error.message }
          : { form: 'Could not save the note. Please try again.' },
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
      <TextField
        label="Front"
        value={front}
        onChangeText={setFront}
        error={errors.front}
        multiline
      />
      <TextField label="Back" value={back} onChangeText={setBack} error={errors.back} multiline />
      <TextField label="Example (optional)" value={example} onChangeText={setExample} multiline />
      <TextField label="Note (optional)" value={note} onChangeText={setNote} multiline />
      <TextField label="Tags" value={tags} onChangeText={setTags} autoCapitalize="none" />
      <Text style={[styles.hint, { color: colors.textMuted }]}>
        Separate tags with spaces. A tag is one word.
      </Text>
      {errors.form ? (
        <Text accessibilityRole="alert" style={[styles.hint, { color: colors.text }]}>
          {errors.form}
        </Text>
      ) : null}
      <Button label={submitLabel} onPress={submit} disabled={saving} />
      {onDelete ? (
        <Button
          label="Delete note"
          variant="secondary"
          accessibilityHint="Asks for confirmation first"
          onPress={onDelete}
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    gap: 16,
  },
  hint: {
    fontSize: 15,
    marginTop: -8,
  },
});
