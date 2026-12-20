import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';

const FLIP_HALF = 160;
const ENTER = 220;

/**
 * Card motion for the review screen: each new card slides in, and showing the
 * answer flips the card. With Reduce motion on, cards only fade (DESIGN.md).
 */
export function useCardMotion(position: number, revealed: boolean) {
  const [reduce, setReduce] = useState(false);
  // 0 → 0.5 turns the prompt edge-on; 0.5 → 1 turns the answer side into view.
  const [turn] = useState(() => new Animated.Value(revealed ? 1 : 0));
  const [enter] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (active) setReduce(value);
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  // A new card (or a card coming back) slides in with the prompt side up.
  useEffect(() => {
    turn.setValue(0);
    enter.setValue(0);
    Animated.timing(enter, {
      toValue: 1,
      duration: ENTER,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [position, turn, enter]);

  // Once the answer is in place, finish the flip.
  useEffect(() => {
    if (!revealed) return;
    Animated.timing(turn, {
      toValue: 1,
      duration: reduce ? 0 : FLIP_HALF,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [revealed, reduce, turn]);

  /** Turns the card edge-on, then calls `reveal` to swap in the answer. */
  function flip(reveal: () => void) {
    if (reduce) {
      turn.setValue(0.5);
      reveal();
      return;
    }
    Animated.timing(turn, {
      toValue: 0.5,
      duration: FLIP_HALF,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => reveal());
  }

  const style = reduce
    ? { opacity: enter }
    : {
        opacity: enter,
        transform: [
          { perspective: 1000 },
          {
            translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [48, 0] }),
          },
          {
            rotateY: turn.interpolate({
              inputRange: [0, 0.5, 0.5001, 1],
              outputRange: ['0deg', '90deg', '-90deg', '0deg'],
            }),
          },
        ],
      };

  return { style, flip };
}
