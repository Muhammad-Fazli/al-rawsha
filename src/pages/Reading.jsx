import { Check, ChevronLeft } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { BookCover } from '../components/BookCover.jsx';
import { EmptyState } from '../components/States.jsx';
import { CARD, cx, PRESS } from '../components/ui.jsx';
import { bookById, bookProgress, BOOKS, hasChapter } from '../lib/books.js';
import { faNum } from '../lib/text.js';
import Chapter from './Chapter.jsx';

/** The shelf: every book, with its cover. */
function Shelf() {
  return (
    <Page>
      <TopBar back="/" title="خواندن و شنیدن" subtitle="قفسه‌ی کتاب‌ها" />
      <div class="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {BOOKS.map((b) => {
          const done = Object.keys(bookProgress(b.id)).length;
          return (
            <a key={b.id} href={`#/reading/${b.id}`} class={cx('group block', PRESS)}>
              <BookCover book={b} class="transition group-hover:-translate-y-1" />
              <p lang="ar" class="mt-2 font-bold leading-snug">{b.title}</p>
              <p class="text-caption text-muted">
                {faNum(b.chapters.length)} فصل{done ? ` · ${faNum(done)} خوانده‌شده` : ''}
              </p>
            </a>
          );
        })}
      </div>
    </Page>
  );
}

/** One book: cover, blurb and the chapter titles in a grid. */
function Book({ book }) {
  const prog = bookProgress(book.id);
  return (
    <Page>
      <TopBar back="/reading" title={book.title} subtitle={book.fa} />
      <section class="mb-6 flex gap-4">
        <BookCover book={book} class="w-28 shrink-0" />
        <div class="min-w-0 self-center">
          <p class="text-body">{book.blurb}</p>
          <p class="mt-2 text-caption text-muted">
            هر فصل: متن · واژه‌های مهم · آزمون — {faNum(Object.keys(prog).length)} از {faNum(book.chapters.length)} فصل
          </p>
        </div>
      </section>
      <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {book.chapters.map(([ar, fa], i) => {
          const n = i + 1;
          const ready = hasChapter(book.id, n);
          const done = prog[n] != null;
          const Tag = ready ? 'a' : 'div';
          return (
            <Tag
              key={n}
              href={ready ? `#/reading/${book.id}/${n}` : undefined}
              class={cx(CARD, 'relative flex min-h-24 flex-col gap-1 p-3', ready ? cx('hover:border-line-strong', PRESS) : 'opacity-50')}
            >
              <span class={cx('grid size-7 place-items-center rounded-full text-label font-bold', done ? 'bg-secondary text-canvas' : 'bg-sunken text-muted')}>
                {done ? <Check size={14} aria-label="خوانده‌شده" /> : faNum(n)}
              </span>
              <span lang="ar" class="font-bold leading-snug">{ar}</span>
              <span class="text-caption text-muted">{ready ? fa : 'به‌زودی'}</span>
              {ready && <ChevronLeft size={16} class="absolute end-2 top-3 text-muted" aria-hidden="true" />}
            </Tag>
          );
        })}
      </div>
    </Page>
  );
}

export default function Reading({ book: id, ch }) {
  if (!id) return <Shelf />;
  const book = bookById(id);
  if (!book)
    return (
      <Page>
        <TopBar back="/reading" title="خواندن و شنیدن" />
        <EmptyState title="این کتاب پیدا نشد." />
      </Page>
    );
  if (ch) return <Chapter book={book} n={ch} />;
  return <Book book={book} />;
}
