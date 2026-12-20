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
  /** A small pill next to the label, such as the field's language. */
  badge?: string;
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
  badge,
  hint,
  ref,
  ...inputProps
}: Props) {
  const { colors } = useTheme();

  return (
    <View style={styles.field}>
      <View style={styles.labelRow}>
        <Text style={[styles.label, { color: colors.text }]}>
          {label}
          {required ? <Text style={{ color: colors.danger }}> *</Text> : null}
        </Text>
        {badge ? (
          <Text
            style={[
              styles.badge,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.border,
                color: colors.textMuted,
              },
            ]}
          >
            {badge}
          </Text>
        ) : null}
      </View>
      <TextInput
        ref={ref}
        accessibilityLabel={[label, badge, required ? 'required' : null].filter(Boolean).join(', ')}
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
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
  },
  badge: {
    fontSize: 13,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    overflow: 'hidden',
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
