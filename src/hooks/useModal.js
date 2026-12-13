import { useEffect, useRef } from 'preact/hooks';
import { useKey } from './useKey.js';

/**
 * Behaviour of a modal sheet: focus its first control, close on Esc, lock the page scroll (and restore it).
 * Attach the returned ref to the panel. `focusSelector` picks the control that gets the focus.
 */
export function useModal(onClose, focusSelector = 'a,button:not([disabled])') {
  const box = useRef(null);
  useKey((e) => e.key === 'Escape' && onClose());
  useEffect(() => {
    box.current?.querySelector(focusSelector)?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);
  return box;
}
