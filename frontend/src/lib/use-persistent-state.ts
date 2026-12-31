"use client";

import { useCallback, useEffect, useState } from "react";

const PREFIX = "aquafarm:";

function read<T>(key: string, fallback: T, isValid: (value: unknown) => value is T): T {
  try {
    const stored = window.localStorage.getItem(PREFIX + key);
    if (stored === null) return fallback;
    const parsed: unknown = JSON.parse(stored);
    return isValid(parsed) ? parsed : fallback;
  } catch {
    // Unreadable or blocked storage: the default state is always usable.
    return fallback;
  }
}

/**
 * State mirrored in localStorage. Only call it below `ClientOnly`, because the
 * first render already reads the stored value. `isValid` guards against stale
 * or hand-edited data.
 */
export function usePersistentState<T>(
  key: string,
  fallback: T,
  isValid: (value: unknown) => value is T
) {
  const [value, setValue] = useState<T>(() => read(key, fallback, isValid));

  useEffect(() => {
    try {
      window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      // Private mode or full quota: the app keeps working for this visit.
    }
  }, [key, value]);

  // Another tab changed it: without this, the next change here would erase theirs.
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === PREFIX + key || event.key === null) setValue(read(key, fallback, isValid));
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [key, fallback, isValid]);

  const reset = useCallback(() => setValue(fallback), [fallback]);
  return [value, setValue, reset] as const;
}
