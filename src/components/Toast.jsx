import { useEffect, useState } from 'preact/hooks';
import { CircleCheck } from 'lucide-preact';
import { cx, PRESS } from './ui.jsx';

const TOAST_MS = 3000;
const ACTION_TOAST_MS = 6000; // a toast with a button stays longer

/**
 * One short, quiet confirmation at a time (newest replaces the old one).
 * toast({ text, action?: { label, run?, href? }, ms? })
 */
let push = null;
let seq = 0;
export function toast(t) {
  push?.({ ...t, id: ++seq });
}

export function Toaster() {
  const [t, setT] = useState(null);
  const [hold, setHold] = useState(false); // paused while the pointer or keyboard focus is on it
  useEffect(() => {
    push = (x) => {
      setHold(false);
      setT(x);
    };
    return () => (push = null);
  }, []);
  useEffect(() => {
    if (!t || hold) return;
    const timer = setTimeout(() => setT(null), t.ms || (t.action ? ACTION_TOAST_MS : TOAST_MS));
    return () => clearTimeout(timer);
  }, [t, hold]);

  return (
    <div
      aria-live="polite"
      class="pointer-events-none fixed inset-x-0 bottom-above-nav z-40 flex justify-center px-4 lg:bottom-6 lg:ps-rail"
    >
      {t && (
        <div
          key={t.id}
          role="status"
          onPointerEnter={() => setHold(true)}
          onPointerLeave={() => setHold(false)}
          onFocusIn={() => setHold(true)}
          onFocusOut={() => setHold(false)}
          class="pointer-events-auto flex w-full max-w-md items-center gap-3 bg-ink py-2 ps-4 pe-2 text-canvas rounded-lg shadow-md animate-sheet-up">
          <CircleCheck size={20} class="shrink-0 text-secondary-soft" aria-hidden="true" />
          <p class="min-w-0 flex-1 py-1.5 text-body font-semibold">{t.text}</p>
          {t.action &&
            (t.action.href ? (
              <a href={t.action.href} onClick={() => setT(null)} class={cx('inline-flex h-10 shrink-0 items-center px-3 text-body font-bold text-canvas underline-offset-4 rounded-md hover:bg-canvas/10 hover:underline', PRESS)}>
                {t.action.label}
              </a>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setT(null);
                  t.action.run();
                }}
                class={cx('inline-flex h-10 shrink-0 items-center px-3 text-body font-bold text-canvas underline-offset-4 rounded-md hover:bg-canvas/10 hover:underline', PRESS)}
              >
                {t.action.label}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
