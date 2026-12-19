import { useEffect } from 'react';

// Runs `callback` once `value` has been stable for `delay` ms; the timer restarts on every change.
export function useDebouncedEffect(callback, value, delay = 300) {
  useEffect(() => {
    const timer = setTimeout(() => callback(value), delay);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, delay]);
}