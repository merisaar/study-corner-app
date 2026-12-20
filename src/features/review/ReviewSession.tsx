import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import {
  AccessibilityInfo,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ReviewCard } from '../../db/reviews';
import type { GradeOutcome } from '../../domain/scheduling';
import { Button } from '../../ui/Button';
import { type ThemeColors, useTheme } from '../../ui/theme';
import { NoCards } from '../notes/DeckNotesList';
import { useReviewSession } from './useReviewSession';

/** The deck's flashcard view: review due and new cards, then a short summary. */
export function ReviewSession({ deckId }: { deckId: string }) {
  const { session, reveal, grade, studyMore } = useReviewSession(deckId);

  switch (session.status) {
    case 'loading':
      return null;
    case 'empty':
      return <NoCards deckId={deckId} />;
    case 'caught-up':
      return (
        <Resting
          title="All caught up"
          message="Nothing is due right now. Come back later, or add more cards from the ⋯ menu."
        />
      );
    case 'done':
      return (
        <Resting
          title="Session complete"
          message={
            session.reviewed === 1 ? '1 card reviewed' : `${session.reviewed} cards reviewed`
          }
          announce
          onStudyMore={session.canStudyMore ? studyMore : undefined}
        />
      );
    case 'studying':
      return (
        <Flashcard
          card={session.card}
          revealed={session.revealed}
          outcomes={session.outcomes}
          position={session.position}
          total={session.total}
          onReveal={reveal}
          onGrade={grade}
        />
      );
  }
}

function Flashcard({
  card,
  revealed,
  outcomes,
  position,
  total,
  onReveal,
  onGrade,
}: {
  card: ReviewCard;
  revealed: boolean;
  outcomes: GradeOutcome[];
  position: number;
  total: number;
  onReveal: () => void;
  onGrade: (outcome: GradeOutcome) => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const forward = card.direction === 'forward';
  const prompt = forward ? card.front : card.back;
  const answer = forward ? card.back : card.front;

  return (
    <View style={styles.screen}>
      <View style={styles.progressRow}>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={`Card ${position} of ${total}`}
          style={[styles.track, { backgroundColor: colors.surfaceMuted }]}
        >
          <View
            style={[
              styles.fill,
              { backgroundColor: colors.accent, width: `${((position - 1) / total) * 100}%` },
            ]}
          />
        </View>
        <Text style={[styles.count, { color: colors.textMuted }]}>
          {position} / {total}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.cardArea}>
        <Pressable
          accessibilityRole={revealed ? undefined : 'button'}
          accessibilityHint={revealed ? undefined : 'Shows the answer'}
          disabled={revealed}
          onPress={onReveal}
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Text style={[styles.prompt, { color: colors.text }]}>{prompt}</Text>
          {revealed ? (
            <View style={styles.answerBlock}>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <Text style={[styles.answer, { color: colors.text }]}>{answer}</Text>
              {card.example ? (
                <Text style={[styles.extra, { color: colors.textMuted }]}>{card.example}</Text>
              ) : null}
              {card.note ? (
                <Text style={[styles.extra, { color: colors.textMuted }]}>{card.note}</Text>
              ) : null}
            </View>
          ) : (
            <Text style={[styles.tapHint, { color: colors.textMuted }]}>Tap to show answer</Text>
          )}
        </Pressable>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: 20 + insets.bottom }]}>
        {revealed ? (
          <View style={styles.grades}>
            {outcomes.map((outcome) => (
              <GradeButton key={outcome.grade} outcome={outcome} onPress={onGrade} />
            ))}
          </View>
        ) : (
          <Button label="Show answer" variant="secondary" onPress={onReveal} />
        )}
      </View>
    </View>
  );
}

const GRADE_COLOR: Record<string, keyof ThemeColors> = {
  Again: 'danger',
  Hard: 'hard',
  Good: 'good',
  Easy: 'easy',
};

function GradeButton({
  outcome,
  onPress,
}: {
  outcome: GradeOutcome;
  onPress: (outcome: GradeOutcome) => void;
}) {
  const { colors } = useTheme();
  const color = colors[GRADE_COLOR[outcome.label]];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${outcome.label}, next in ${outcome.interval}`}
      onPress={() => onPress(outcome)}
      style={({ pressed }) => [
        styles.grade,
        { borderColor: color, backgroundColor: colors.surface, opacity: pressed ? 0.6 : 1 },
      ]}
    >
      <Text style={[styles.gradeLabel, { color }]}>{outcome.label}</Text>
      <Text style={[styles.gradeInterval, { color: colors.textMuted }]}>+{outcome.interval}</Text>
    </Pressable>
  );
}

/** A quiet resting moment with the mascot: all caught up, or the session summary. */
function Resting({
  title,
  message,
  announce,
  onStudyMore,
}: {
  title: string;
  message: string;
  announce?: boolean;
  onStudyMore?: () => void;
}) {
  const { colors } = useTheme();
  const router = useRouter();

  useEffect(() => {
    if (announce) AccessibilityInfo.announceForAccessibility(`${title}. ${message}`);
  }, [announce, title, message]);

  return (
    <View style={styles.resting}>
      <Image
        accessible={false}
        source={require('../../../assets/mascot.png')}
        style={styles.mascot}
        resizeMode="contain"
      />
      <Text accessibilityRole="header" style={[styles.restTitle, { color: colors.text }]}>
        {title}
      </Text>
      <Text style={[styles.restMessage, { color: colors.textMuted }]}>{message}</Text>
      <View style={styles.restActions}>
        {onStudyMore ? <Button label="Study more" onPress={onStudyMore} /> : null}
        <Button
          label="Back to decks"
          variant={onStudyMore ? 'secondary' : 'primary'}
          onPress={() => router.back()}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  track: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: {
    height: 6,
  },
  count: {
    fontSize: 14,
  },
  cardArea: {
    flexGrow: 1,
    padding: 20,
  },
  card: {
    flexGrow: 1,
    minHeight: 280,
    borderWidth: 1,
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  prompt: {
    fontSize: 28,
    fontWeight: '600',
    textAlign: 'center',
  },
  answerBlock: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: 10,
  },
  divider: {
    alignSelf: 'stretch',
    height: 1,
    marginBottom: 6,
  },
  answer: {
    fontSize: 22,
    textAlign: 'center',
  },
  extra: {
    fontSize: 15,
    textAlign: 'center',
  },
  tapHint: {
    fontSize: 14,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  grades: {
    flexDirection: 'row',
    gap: 8,
  },
  grade: {
    flex: 1,
    minHeight: 56,
    borderWidth: 1,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  gradeLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  gradeInterval: {
    fontSize: 13,
  },
  resting: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 8,
  },
  mascot: {
    width: 200,
    height: 155,
    marginBottom: 12,
  },
  restTitle: {
    fontSize: 22,
    fontWeight: '600',
  },
  restMessage: {
    fontSize: 15,
    textAlign: 'center',
  },
  restActions: {
    alignSelf: 'stretch',
    gap: 12,
    marginTop: 20,
  },
});
