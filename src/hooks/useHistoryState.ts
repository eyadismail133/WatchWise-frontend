import { useCallback, useState } from "react";
import { useLocation } from "react-router";

const PREFIX = "watchwise:hs:";

/**
 * useState that is remembered per browser-history entry, so Back/Forward
 * restores it (for example how many "Load more" pages were open, which the
 * scroll restore needs). A new visit to the same URL starts fresh.
 */
export function useHistoryState<T>(name: string, initial: T): [T, (next: T | ((prev: T) => T)) => void] {
  const { key } = useLocation();
  const storageKey = `${PREFIX}${key}:${name}`;

  const [value, setValue] = useState<T>(() => {
    try {
      const raw = sessionStorage.getItem(storageKey);
      return raw == null ? initial : (JSON.parse(raw) as T);
    } catch {
      return initial;
    }
  });

  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const resolved = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        try {
          sessionStorage.setItem(storageKey, JSON.stringify(resolved));
        } catch {
          // Storage unavailable: still works, just not across Back.
        }
        return resolved;
      });
    },
    [storageKey],
  );

  return [value, set];
}
