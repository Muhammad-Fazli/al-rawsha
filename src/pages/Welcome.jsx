import { useState } from 'preact/hooks';
import { ArrowRight } from 'lucide-preact';
import { ArchMark } from '../components/Brand.jsx';
import { Button, cx } from '../components/ui.jsx';
import { WelcomeArt } from '../components/WelcomeArt.jsx';
import { markOnboardingSeen, SLIDES } from '../lib/onboarding.js';
import { navigate } from '../lib/router.js';
import { faNum } from '../lib/text.js';

// First-run intro: three slides, «بعدی» or swipe to move on, «رد کردن» to leave. Both ways end at login.
// The slides run left to right (slide 1 on the left, like the dots), even though the text is RTL.

const SWIPE_PX = 50;

function Art({ kind }) {
  if (kind === 'brand') {
    return (
      <div class="flex flex-col items-center">
        <ArchMark class="size-28 shadow-md rounded-3xl" />
        <p class="mt-4 text-h1 font-black tracking-tight">الروشه</p>
      </div>
    );
  }
  return <WelcomeArt kind={kind} class="w-full max-w-72" />;
}

export default function Welcome() {
  const [i, setI] = useState(0);
  const [touchX, setTouchX] = useState(null);
  const last = i === SLIDES.length - 1;
  const slide = SLIDES[i];

  const leave = () => {
    markOnboardingSeen();
    navigate('/login', null, { replace: true });
  };
  const go = (n) => setI(Math.min(SLIDES.length - 1, Math.max(0, n)));
  const next = () => (last ? leave() : go(i + 1));

  // Left to right: the next slide is on the right, so a swipe to the left (negative dx) means «next».
  const onTouchEnd = (e) => {
    const dx = e.changedTouches[0].clientX - touchX;
    setTouchX(null);
    if (Math.abs(dx) < SWIPE_PX) return;
    go(dx < 0 ? i + 1 : i - 1);
  };

  return (
    <div
      class="mx-auto flex min-h-dvh max-w-md flex-col px-6 pt-8 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
      onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
      onTouchEnd={(e) => touchX !== null && onTouchEnd(e)}
    >
      <div key={slide.key} class="flex flex-1 flex-col animate-fade-up">
        <div class="grid flex-1 place-items-center py-6">
          <Art kind={slide.art} />
        </div>
        <section aria-live="polite" class="text-center">
          <h1 class="text-h1 font-black">{slide.title}</h1>
          <p class="mx-auto mt-3 min-h-28 max-w-xs text-body-lg text-muted">{slide.text}</p>
        </section>
      </div>

      <div dir="ltr" class="mt-4 flex justify-center gap-2" role="img" aria-label={`اسلاید ${faNum(i + 1)} از ${faNum(SLIDES.length)}`}>
        {SLIDES.map((s, n) => (
          <span key={s.key} class={cx('h-2 rounded-full transition-all duration-300', n === i ? 'w-6 bg-brand' : 'w-2 bg-line-strong')} />
        ))}
      </div>

      <div class="mt-6 flex flex-col items-center gap-2">
        <Button variant="ghost" size="md" onClick={leave} class={cx(last && 'invisible')} tabIndex={last ? -1 : 0} aria-hidden={last ? 'true' : undefined}>
          رد کردن
        </Button>
        <Button size="lg" class="w-full" onClick={next} data-primary>
          {last ? 'شروع' : 'بعدی'}
          <ArrowRight size={20} aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
