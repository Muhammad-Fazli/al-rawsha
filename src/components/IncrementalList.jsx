import { useEffect, useRef, useState } from 'preact/hooks';

/** Renders a long list in pages of `step` as the user scrolls — keeps big word lists fast. */
export function IncrementalList({ items, step = 30, render, resetKey, class: c = 'space-y-3' }) {
  const [n, setN] = useState(step);
  const sentinel = useRef(null);

  useEffect(() => setN(step), [resetKey]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || n >= items.length) return;
    const io = new IntersectionObserver((es) => es[0].isIntersecting && setN((x) => x + step), { rootMargin: '600px' });
    io.observe(el);
    return () => io.disconnect();
  }, [n, items.length]);

  return (
    <>
      <div class={c}>{items.slice(0, n).map(render)}</div>
      {n < items.length && <div ref={sentinel} class="h-10" aria-hidden="true" />}
    </>
  );
}
