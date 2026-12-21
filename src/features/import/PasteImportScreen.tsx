import { useLocalSearchParams, useNavigation, usePreventRemove, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AccessibilityInfo,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useRepoContext } from '../../db/DatabaseProvider';
import { importNotes, listNotePairs } from '../../db/notes';
import {
  type Delimiter,
  DELIMITERS,
  detectDelimiter,
  duplicateKey,
  MAX_PASTE_ROWS,
  type PastePreview,
  type PasteRow,
  PasteTooLongError,
  previewPaste,
} from '../../domain/pasteImport';
import { BottomSheet } from '../../ui/BottomSheet';
import { Button } from '../../ui/Button';
import { ModalHeader } from '../../ui/ModalHeader';
import { useTheme } from '../../ui/theme';
import { useFocusLoad } from '../../ui/useFocusLoad';
import { MissingDeck } from '../decks/MissingDeck';
import { useDeck } from '../decks/useDecks';

const DELIMITER_NAMES: Record<Delimiter, { label: string; name: string }> = {
  '\t': { label: 'Tab', name: 'Tab' },
  ';': { label: ';', name: 'Semicolon' },
  ',': { label: ',', name: 'Comma' },
  '|': { label: '|', name: 'Pipe' },
};

function notes(count: number) {
  return `${count} ${count === 1 ? 'note' : 'notes'}`;
}

/** Paste import (SPEC.md §4.4, DESIGN.md §7): paste rows, preview them, then import. */
export function PasteImportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const context = useRepoContext();
  const router = useRouter();
  const navigation = useNavigation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const deck = useDeck(id);

  const loadPairs = useCallback(async () => {
    const pairs = await listNotePairs(context, id);
    return new Set(pairs.map(({ front, back }) => duplicateKey(front, back)));
  }, [context, id]);
  const [existing] = useFocusLoad(loadPairs);

  const [text, setText] = useState('');
  const [step, setStep] = useState<'input' | 'preview'>('input');
  const [delimiter, setDelimiter] = useState<Delimiter>(',');
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  // Set once imported or discarded, so leaving does not ask again.
  const [leave, setLeave] = useState<(() => void) | null>(null);
  const [discardAction, setDiscardAction] = useState<(() => void) | null>(null);

  usePreventRemove(text.trim() !== '' && leave === null, ({ data }) => {
    setDiscardAction(() => () => navigation.dispatch(data.action));
  });

  useEffect(() => {
    leave?.();
  }, [leave]);

  const preview = useMemo<PastePreview | null>(() => {
    if (step !== 'preview' || existing === undefined) return null;
    try {
      return previewPaste(text, existing, delimiter);
    } catch {
      return null;
    }
  }, [step, existing, text, delimiter]);

  function showPreview() {
    if (existing === undefined) return;
    const detected = detectDelimiter(text);
    try {
      previewPaste(text, existing, detected);
    } catch (problem) {
      setError(
        problem instanceof PasteTooLongError
          ? `That is ${problem.rows.toLocaleString('en')} rows. Paste at most ${MAX_PASTE_ROWS.toLocaleString('en')} at a time.`
          : 'Could not read these rows.',
      );
      return;
    }
    setDelimiter(detected);
    setStep('preview');
  }

  async function confirm() {
    if (preview === null) return;
    setImporting(true);
    setError(null);
    try {
      const count = await importNotes(context, id, preview.toAdd);
      AccessibilityInfo.announceForAccessibility(`Imported ${notes(count)}`);
      setLeave(() => () => router.back());
    } catch {
      setError('Could not import. Nothing was added; please try again.');
      setImporting(false);
    }
  }

  if (deck === null) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.bg }]}>
        <ModalHeader title="Paste import" onClose={() => router.back()} />
        <MissingDeck />
      </View>
    );
  }

  const footer = { borderColor: colors.border, paddingBottom: 12 + insets.bottom };

  return (
    <KeyboardAvoidingView
      // Android already shrinks the window for the keyboard; only iOS needs padding.
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.screen, { backgroundColor: colors.bg }]}
    >
      <ModalHeader title="Paste import" onClose={() => router.back()} />
      {step === 'input' ? (
        <>
          <View style={styles.content}>
            <Text style={[styles.hint, { color: colors.textMuted }]}>
              One card per line, in this order: front, back, example, note, tags. Separate the
              columns with a tab, semicolon, comma or |.
            </Text>
            <TextInput
              accessibilityLabel="Rows to import"
              multiline
              autoCapitalize="none"
              autoCorrect={false}
              textAlignVertical="top"
              placeholder={'hus, house, Et hus., , substantiv\nbil, car'}
              placeholderTextColor={colors.textMuted}
              value={text}
              onChangeText={(value) => {
                setText(value);
                setError(null);
              }}
              style={[
                styles.input,
                {
                  color: colors.text,
                  backgroundColor: colors.surface,
                  borderColor: error ? colors.danger : colors.border,
                },
              ]}
            />
            {error ? (
              <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>
                {error}
              </Text>
            ) : null}
          </View>
          <View style={[styles.footer, footer]}>
            <Button
              label="Preview"
              onPress={showPreview}
              disabled={text.trim() === '' || existing === undefined}
            />
          </View>
        </>
      ) : (
        <>
          <FlatList
            data={preview?.rows ?? []}
            keyExtractor={(row) => String(row.line)}
            contentContainerStyle={styles.content}
            ListHeaderComponent={
              preview ? (
                <View style={styles.previewHeader}>
                  <Text style={[styles.label, { color: colors.text }]}>Columns separated by</Text>
                  <View
                    accessibilityRole="radiogroup"
                    style={[styles.segments, { backgroundColor: colors.surfaceMuted }]}
                  >
                    {DELIMITERS.map((option) => {
                      const selected = option === delimiter;
                      return (
                        <Pressable
                          key={option}
                          accessibilityRole="radio"
                          accessibilityLabel={`Separator: ${DELIMITER_NAMES[option].name}`}
                          accessibilityState={{ checked: selected }}
                          onPress={() => setDelimiter(option)}
                          style={[
                            styles.segment,
                            selected ? { backgroundColor: colors.accentStrong } : null,
                          ]}
                        >
                          <Text
                            style={[
                              styles.segmentText,
                              { color: selected ? colors.bg : colors.text },
                            ]}
                          >
                            {DELIMITER_NAMES[option].label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <View style={styles.summary}>
                    <Count label="To add" value={preview.toAdd.length} />
                    <Count label="Duplicates" value={preview.duplicates} />
                    <Count label="Invalid" value={preview.invalid} />
                  </View>
                  {error ? (
                    <Text
                      accessibilityRole="alert"
                      style={[styles.error, { color: colors.danger }]}
                    >
                      {error}
                    </Text>
                  ) : null}
                </View>
              ) : undefined
            }
            renderItem={({ item }) => <PreviewRow row={item} />}
          />
          <View style={[styles.footer, styles.footerRow, footer]}>
            <View style={styles.footerButton}>
              <Button label="Edit" variant="secondary" onPress={() => setStep('input')} />
            </View>
            <View style={styles.footerButtonWide}>
              <Button
                label={`Import ${notes(preview?.toAdd.length ?? 0)}`}
                onPress={confirm}
                disabled={importing || !preview || preview.toAdd.length === 0}
              />
            </View>
          </View>
        </>
      )}
      <BottomSheet
        visible={discardAction !== null}
        title="Discard changes?"
        message="The pasted rows have not been imported."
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

function Count({ label, value }: { label: string; value: number }) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      style={[styles.count, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <Text style={[styles.countValue, { color: colors.text }]}>{value}</Text>
      <Text style={[styles.countLabel, { color: colors.textMuted }]}>{label}</Text>
    </View>
  );
}

function PreviewRow({ row }: { row: PasteRow }) {
  const { colors } = useTheme();
  const front = row.status === 'invalid' ? (row.cells[0] ?? '') : row.fields.front;
  const back = row.status === 'invalid' ? (row.cells[1] ?? '') : row.fields.back;
  const status =
    row.status === 'add' ? null : row.status === 'duplicate' ? 'Duplicate, skipped' : row.reason;

  return (
    <View style={[styles.row, { borderColor: colors.border }]}>
      <Text style={[styles.rowLine, { color: colors.textMuted }]}>{row.line}</Text>
      <View style={styles.rowText}>
        <Text
          numberOfLines={2}
          style={[
            styles.rowCells,
            { color: row.status === 'add' ? colors.text : colors.textMuted },
          ]}
        >
          {front || '—'} · {back || '—'}
        </Text>
        {status ? (
          <Text
            style={[
              styles.rowStatus,
              { color: row.status === 'invalid' ? colors.danger : colors.textMuted },
            ]}
          >
            {status}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    padding: 20,
    gap: 12,
  },
  hint: {
    fontSize: 15,
  },
  input: {
    flex: 1,
    minHeight: 200,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    fontSize: 16,
  },
  error: {
    fontSize: 15,
  },
  footer: {
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 12,
  },
  footerButton: {
    flex: 1,
  },
  footerButtonWide: {
    flex: 2,
  },
  previewHeader: {
    gap: 12,
    paddingBottom: 8,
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: {
    fontSize: 16,
    fontWeight: '600',
  },
  summary: {
    flexDirection: 'row',
    gap: 8,
  },
  count: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: 'center',
  },
  countValue: {
    fontSize: 22,
    fontWeight: '700',
  },
  countLabel: {
    fontSize: 13,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  rowLine: {
    width: 32,
    fontSize: 13,
    textAlign: 'right',
    paddingTop: 2,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowCells: {
    fontSize: 16,
  },
  rowStatus: {
    fontSize: 13,
  },
});
