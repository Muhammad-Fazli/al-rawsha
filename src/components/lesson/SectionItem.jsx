import { ChevronDown, FileText, MessagesSquare, ScrollText } from 'lucide-preact';
import { ChatDialogue } from '../ChatDialogue.jsx';
import { SpeakButton } from '../SpeakButton.jsx';
import { Badge, CARD, cx } from '../ui.jsx';
import { SEC_KIND } from '../../lib/text.js';

const SEC_ICON = { d: MessagesSquare, g: ScrollText, p: FileText };
const SEC_TONE = { d: 'secondary', g: 'accent', p: 'brand' };

function Passage({ sec, showFa }) {
  return (
    <div>
      <div class="flex items-start gap-3">
        <p lang="ar" class="flex-1 whitespace-pre-line text-ar leading-[2.2]">{sec.ar}</p>
        <SpeakButton text={sec.ar} size="sm" />
      </div>
      {showFa && <p class="mt-4 whitespace-pre-line border-t border-line pt-4 text-body-lg text-muted">{sec.fa}</p>}
    </div>
  );
}

function Grammar({ html }) {
  // Trusted, bundled course content (from the legacy file) — not user input.
  return <div class="lesson-prose overflow-x-auto" dangerouslySetInnerHTML={{ __html: html }} />;
}

export function SectionItem({ sec, i, open, onToggle, showFa }) {
  const Icon = SEC_ICON[sec.k];
  return (
    <section id={`s${i}`} class={cx(CARD, 'scroll-mt-20 overflow-hidden')}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={`sb${i}`} onClick={onToggle} class="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-start hover:bg-sunken/60">
          <Badge tone={SEC_TONE[sec.k]}>
            <Icon size={14} aria-hidden="true" />
            {SEC_KIND[sec.k].label}
          </Badge>
          <span class="flex-1 font-bold leading-snug">{sec.t}</span>
          <ChevronDown size={20} class={cx('shrink-0 text-muted transition-transform duration-200', open && 'rotate-180')} aria-hidden="true" />
        </button>
      </h3>
      {open && (
        <div id={`sb${i}`} class="border-t border-line px-4 pt-4 pb-5 animate-fade-up">
          {sec.k === 'd' && <ChatDialogue key={`${sec.t}`} lines={sec.lines} cast={sec.cast} showFa={showFa} />}
          {sec.k === 'p' && <Passage sec={sec} showFa={showFa} />}
          {sec.k === 'g' && <Grammar html={sec.html} />}
        </div>
      )}
    </section>
  );
}
