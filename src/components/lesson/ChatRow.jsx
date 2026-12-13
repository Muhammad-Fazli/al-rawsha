import { ChevronLeft } from 'lucide-preact';
import { CastAvatar } from '../CastAvatar.jsx';
import { cx, PRESS } from '../ui.jsx';
import { CAST, chatCast } from '../../lib/cast.js';
import { href } from '../../lib/router.js';
import { faNum } from '../../lib/text.js';

/**
 * One dialogue as a row of a Telegram-style chat list (avatar, title, first line, message count).
 * It opens the dialogue on its own full screen (Chat.jsx), one at a time.
 */
export function ChatRow({ l, h, sec, i }) {
  const { ids, me } = chatCast(sec.cast);
  const others = ids.filter((_, k) => k !== me);
  return (
    <li>
      <a href={href(`/learn/${l}/${h}/chat/${i}`)} class={cx('flex items-center gap-3 px-4 py-3 hover:bg-sunken/60', PRESS)}>
        <span class="relative shrink-0">
          <CastAvatar id={others[0] || ids[0]} size="size-12" />
          {others.length > 1 && <span class="absolute -bottom-1 -end-1 rounded-full border-2 border-surface"><CastAvatar id={others[1]} size="size-6" /></span>}
        </span>
        <span class="min-w-0 flex-1">
          <span class="flex items-baseline justify-between gap-2">
            <span class="truncate font-bold">{sec.t}</span>
            <span class="shrink-0 text-caption text-muted">{faNum(sec.lines.length)} پیام</span>
          </span>
          <span class="block truncate text-caption text-muted">
            {others.map((id) => CAST[id].name).join('، ')}
            {sec.lines[0] && <> · <span lang="ar">{sec.lines[0].ar}</span></>}
          </span>
        </span>
        <ChevronLeft size={18} class="shrink-0 text-muted" aria-hidden="true" />
      </a>
    </li>
  );
}
