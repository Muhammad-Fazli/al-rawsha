import { useEffect, useRef } from 'preact/hooks';

/**
 * Calls `handler(event)` on every keydown while `active`. The listener is bound once; the handler is kept in a
 * ref, so it always sees the latest state without the page re-binding on every render.
 */
export function useKey(handler, active = true) {
  const latest = useRef(handler);
  latest.current = handler;
  useEffect(() => {
    if (!active) return;
    const on = (e) => latest.current(e);
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  }, [active]);
}
