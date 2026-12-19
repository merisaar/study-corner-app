import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

/**
 * Loads data each time the screen comes into focus, so returning from another
 * screen shows the latest changes. `data` is undefined until the first load.
 * The second value loads again without waiting for a focus change.
 */
export function useFocusLoad<T>(load: () => Promise<T>): [T | undefined, () => void] {
  const [data, setData] = useState<T>();
  const reload = useCallback(() => {
    load().then(setData);
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      load().then((result) => {
        if (active) setData(result);
      });
      return () => {
        active = false;
      };
    }, [load]),
  );

  return [data, reload];
}
