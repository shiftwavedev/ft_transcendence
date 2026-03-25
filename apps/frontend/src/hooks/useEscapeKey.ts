import { useEffect } from 'react';

/**
 * Calls callback when Escape is pressed, only while active.
 */
export function useEscapeKey(callback: () => void, active: boolean) {
  useEffect(() => {
    if (!active) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') callback();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [active, callback]);
}
