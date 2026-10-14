import { useEffect, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';

/** useState that persists to localStorage automatically. */
export function useLocalStorage<T>(key: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        const isObj = (v: unknown) => typeof v === 'object' && v !== null && !Array.isArray(v);
        return isObj(initial) && isObj(parsed) ? ({ ...initial, ...parsed } as T) : (parsed as T);
      }
    } catch {
      /* ignore corrupt data */
    }
    return initial;
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage full or unavailable */
    }
  }, [key, value]);

  return [value, setValue];
}
