import { Layers } from 'lucide-preact';
import { SpeakButton } from './SpeakButton.jsx';
import { SaveButton, WordActions } from './WordActions.jsx';
import { Badge, CARD, cx } from './ui.jsx';
import { KIND } from '../lib/text.js';
import { href } from '../lib/router.js';
import { useStore } from '../lib/store.js';

const KIND_TONE = { word: 'neutral', idiom: 'accent', sentence: 'secondary', verb: 'brand' };

/** Arabic example line — always Tajrid via lang="ar". */
export function ExampleLine({ text, class: c }) {
  return (
    <p lang="ar" dir="rtl" class={cx('border-s-2 border-secondary bg-sunken px-3 py-1.5 text-ar-sm rounded-sm', c)}>
      {text}
    </p>
  );
}

/**
 * Built for a fast scan on mobile:
 * Lebanese word → Persian meaning → one example → pronunciation + «کلمات من» + practising state.
 * The whole card opens the word's detail page (stretched link); buttons sit above it.
 * `featured` = the best search match: bigger headword and both learning actions inline.
 */
export function VocabularyCard({ item: d, featured }) {
  const practising = !!useStore('srs').cards[d.id];
  const long = d.s === 'sentence';
  const ex = d.e[0];

  return (
    <article class={cx(CARD, 'relative p-4 transition-colors duration-150 hover:border-line-strong', featured && 'border-line-strong p-5 shadow-sm')}>
      {featured && <p class="mb-1 text-caption font-bold text-secondary">بهترین نتیجه</p>}
      <div class="flex items-start gap-2">
        <div class="min-w-0 flex-1">
          <a
            href={href(`/word/${d.id}`)}
            class="block outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-brand"
          >
            <span lang="ar" dir="rtl" class={cx('block font-bold text-ink', featured ? 'text-ar-xl' : long ? 'text-ar' : 'text-ar-lg')}>
              {d.a}
            </span>
            <span class={cx('block', featured ? 'text-h3 font-bold' : 'text-body-lg')}>{d.m}</span>
          </a>
        </div>
        <div class="relative z-10 flex shrink-0 items-center">
          <SpeakButton text={d.a} size={featured ? 'md' : 'sm'} />
          {!featured && <SaveButton item={d} />}
        </div>
      </div>

      {(d.s !== 'word' || d.pl || d.p || practising) && (
        <div class="mt-2 flex flex-wrap gap-1.5">
          {practising && (
            <Badge tone="secondary">
              <Layers size={13} aria-hidden="true" /> در حال تمرین
            </Badge>
          )}
          {d.s !== 'word' && <Badge tone={KIND_TONE[d.s]}>{KIND[d.s].label}</Badge>}
          {d.pl && <Badge>{d.pl}</Badge>}
          {d.p && <Badge tone="secondary">با: {d.p}</Badge>}
        </div>
      )}

      {ex && <ExampleLine text={ex} class="mt-3" />}

      {featured && <WordActions item={d} class="relative z-10 mt-4" />}
    </article>
  );
}
