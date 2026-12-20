import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import {
  AccessibilityInfo,
  Animated,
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
import { useCardMotion } from './useCardMotion';
import { useReviewSession } from './useReviewSession';

/** The deck's flashcard view: review due and new cards, then a short summary. */
export function ReviewSession({ deckId }: { deckId: string }) {
  const { session, reveal, grade, studyMore, practiceAgain } = useReviewSession(deckId);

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
          title={session.practice ? 'Practice complete' : 'Session complete'}
          message={`${session.reviewed} ${session.reviewed === 1 ? 'card' : 'cards'} ${
            session.practice ? 'practised' : 'reviewed'
          }`}
          announce
          onStudyMore={session.canStudyMore ? studyMore : undefined}
          onPracticeAgain={session.canPracticeAgain ? practiceAgain : undefined}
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
          practice={session.practice}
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
  practice,
  onReveal,
  onGrade,
}: {
  card: ReviewCard;
  revealed: boolean;
  outcomes: GradeOutcome[];
  position: number;
  total: number;
  practice: boolean;
  onReveal: () => void;
  onGrade: (outcome: GradeOutcome) => void;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const forward = card.direction === 'forward';
  const prompt = forward ? card.front : card.back;
  const answer = forward ? card.back : card.front;
  const motion = useCardMotion(position, revealed);
  const showAnswer = () => motion.flip(onReveal);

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

      {practice ? (
        <Text style={[styles.practice, { color: colors.textMuted }]}>
          Practice · your schedule won’t change
        </Text>
      ) : null}
      <ScrollView contentContainerStyle={styles.cardArea}>
        <Animated.View style={[styles.cardMotion, motion.style]}>
          <Pressable
            accessibilityRole={revealed ? undefined : 'button'}
            accessibilityHint={revealed ? undefined : 'Shows the answer'}
            disabled={revealed}
            onPress={showAnswer}
            style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={styles.core}>
              {revealed ? (
                <>
                  <Text style={[styles.promptRevealed, { color: colors.textMuted }]}>{prompt}</Text>
                  <View style={[styles.promptDivider, { backgroundColor: colors.border }]} />
                  <Text style={[styles.prompt, { color: colors.text }]}>{answer}</Text>
                </>
              ) : (
                <Text style={[styles.prompt, { color: colors.text }]}>{prompt}</Text>
              )}
              {revealed ? null : (
                <Text style={[styles.tapHint, { color: colors.textMuted }]}>
                  Tap to show answer
                </Text>
              )}
            </View>
            {revealed && (card.example || card.note) ? (
              <View style={[styles.details, { borderTopColor: colors.border }]}>
                {card.example ? <Detail label="Example" text={card.example} /> : null}
                {card.note ? <Detail label="Note" text={card.note} /> : null}
              </View>
            ) : null}
            {revealed && card.tags.length > 0 ? (
              <View style={styles.tagRow} accessibilityLabel={`Tags: ${card.tags.join(', ')}`}>
                {card.tags.map((tag) => (
                  <Text
                    key={tag}
                    style={[
                      styles.tagPill,
                      { color: colors.textMuted, backgroundColor: colors.surfaceMuted },
                    ]}
                  >
                    {tag}
                  </Text>
                ))}
              </View>
            ) : null}
          </Pressable>
        </Animated.View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: 20 + insets.bottom }]}>
        {revealed ? (
          <View style={styles.grades}>
            {outcomes.map((outcome) => (
              <GradeButton
                key={outcome.grade}
                outcome={outcome}
                practice={practice}
                onPress={onGrade}
              />
            ))}
          </View>
        ) : (
          <Button label="Show answer" variant="secondary" onPress={showAnswer} />
        )}
      </View>
    </View>
  );
}

/** A quiet, labelled footnote on the answer side; empty fields are not shown. */
function Detail({ label, text }: { label: string; text: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.detail}>
      <Text style={[styles.detailLabel, { color: colors.textMuted }]}>{label.toUpperCase()}</Text>
      <Text style={[styles.detailText, { color: colors.textMuted }]}>{text}</Text>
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
  practice,
  onPress,
}: {
  outcome: GradeOutcome;
  /** In practice nothing is scheduled, so the interval is left out. */
  practice: boolean;
  onPress: (outcome: GradeOutcome) => void;
}) {
  const { colors } = useTheme();
  const color = colors[GRADE_COLOR[outcome.label]];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        practice ? outcome.label : `${outcome.label}, next in ${outcome.interval}`
      }
      onPress={() => onPress(outcome)}
      style={({ pressed }) => [
        styles.grade,
        { borderColor: color, backgroundColor: colors.surface, opacity: pressed ? 0.6 : 1 },
      ]}
    >
      <Text style={[styles.gradeLabel, { color }]}>{outcome.label}</Text>
      {practice ? null : (
        <Text style={[styles.gradeInterval, { color: colors.textMuted }]}>+{outcome.interval}</Text>
      )}
    </Pressable>
  );
}

/** A quiet resting moment with the mascot: all caught up, or the session summary. */
function Resting({
  title,
  message,
  announce,
  onStudyMore,
  onPracticeAgain,
}: {
  title: string;
  message: string;
  announce?: boolean;
  onStudyMore?: () => void;
  onPracticeAgain?: () => void;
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
        {onPracticeAgain ? (
          <Button
            label="Practice again"
            variant={onStudyMore ? 'secondary' : 'primary'}
            onPress={onPracticeAgain}
            accessibilityHint="Goes through these cards again without changing when they are due"
          />
        ) : null}
        <Button
          label="Back to decks"
          variant={onStudyMore || onPracticeAgain ? 'secondary' : 'primary'}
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
  practice: {
    fontSize: 14,
    textAlign: 'center',
    paddingTop: 12,
  },
  cardArea: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  cardMotion: {
    alignSelf: 'stretch',
  },
  card: {
    minHeight: 280,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 24,
    paddingVertical: 28,
    gap: 24,
  },
  prompt: {
    fontSize: 30,
    fontWeight: '700',
    textAlign: 'center',
  },
  promptRevealed: {
    fontSize: 18,
    fontWeight: '500',
    textAlign: 'center',
  },
  promptDivider: {
    alignSelf: 'stretch',
    height: 1,
    marginHorizontal: 24,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagPill: {
    fontSize: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: 'hidden',
  },
  core: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  details: {
    borderTopWidth: 1,
    paddingTop: 16,
    gap: 12,
  },
  detail: {
    gap: 2,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
  },
  detailText: {
    fontSize: 14,
    lineHeight: 20,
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
