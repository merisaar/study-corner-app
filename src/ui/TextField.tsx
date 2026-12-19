import type { Ref } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  type TextInputInstance,
  type TextInputProps,
  View,
} from 'react-native';

import { useTheme } from './theme';

type Props = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string | null;
  required?: boolean;
  /** Short help shown under the field. */
  hint?: string;
  ref?: Ref<TextInputInstance>;
} & Pick<
  TextInputProps,
  | 'keyboardType'
  | 'autoFocus'
  | 'maxLength'
  | 'placeholder'
  | 'multiline'
  | 'autoCapitalize'
  | 'returnKeyType'
  | 'submitBehavior'
  | 'onSubmitEditing'
>;

export function TextField({
  label,
  value,
  onChangeText,
  error,
  required,
  hint,
  ref,
  ...inputProps
}: Props) {
  const { colors } = useTheme();

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <TextInput
        ref={ref}
        accessibilityLabel={required ? `${label}, required` : label}
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={colors.textMuted}
        style={[
          styles.input,
          { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text },
          inputProps.multiline ? styles.multiline : null,
        ]}
        {...inputProps}
      />
      {hint ? <Text style={[styles.hint, { color: colors.textMuted }]}>{hint}</Text> : null}
      {error ? (
        <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 6,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    fontSize: 16,
  },
  multiline: {
    paddingTop: 12,
    paddingBottom: 12,
    textAlignVertical: 'top',
  },
  hint: {
    fontSize: 14,
  },
  error: {
    fontSize: 15,
  },
});
