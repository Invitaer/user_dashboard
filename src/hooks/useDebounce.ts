import { useEffect, useState } from 'react';

/**
 * Debounces a value: the returned value only updates once `value` has
 * stayed the same for `delayMs`. Every time `value` changes before the
 * delay elapses, the pending timer is cancelled and restarted — so only
 * the LATEST value ever settles (no stale/out-of-order updates).
 */
export function useDebounce<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
