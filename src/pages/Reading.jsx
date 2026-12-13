import { Check, ChevronLeft } from 'lucide-preact';
import { Page, TopBar } from '../components/AppShell.jsx';
import { BOOK_ART, BookCover } from '../components/BookCover.jsx';
import { EmptyState } from '../components/States.jsx';
import { CARD, cx, PRESS } from '../components/ui.jsx';
import { bookById, bookProgress, BOOKS, hasChapter, SHELVES } from '../lib/books.js';
import { faNum } from '../lib/text.js';
import Chapter from './Chapter.jsx';

/** Reading: shelves stacked top to bottom, each with its books standing in a row. */
function Shelves() {
  return (
    <Page>
      <TopBar back="/" title="خواندن" subtitle="داستان‌ها و کتاب‌ها" />
      <div class="space-y-8">
        {SHELVES.map((sh) => {
          const books = BOOKS.filter((b) => b.shelf === sh.id);
          return (
            <section key={sh.id} aria-label={sh.t}>
              <h2 class="text-body-lg font-extrabold">{sh.t}</h2>
              <p class="mb-3 text-caption text-muted">{sh.s}</p>
              <div class={cx('flex items-end gap-4 overflow-x-auto border-b-[6px] border-line-strong px-2 pb-0.5 rounded-b-sm', books.length ? 'min-h-40' : 'min-h-16')}>
                {books.length ? (
                  books.map((b) => (
                    <a key={b.id} href={`#/reading/${b.id}`} class={cx('group w-24 shrink-0 sm:w-28', PRESS)} aria-label={b.title}>
                      <BookCover book={b} class="transition group-hover:-translate-y-1" />
                      {BOOK_ART[b.id] && <span class="mt-2 mb-1 block text-center text-caption font-bold leading-snug">{BOOK_ART[b.id].caption}</span>}
                    </a>
                  ))
                ) : (
                  <p class="w-full self-center text-center text-caption text-muted">به‌زودی</p>
                )}
              </div>
            </section>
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
  if (!id) return <Shelves />;
  const book = bookById(id);
  if (!book)
    return (
      <Page>
        <TopBar back="/reading" title="خواندن" />
        <EmptyState title="این کتاب پیدا نشد." />
      </Page>
    );
  if (ch) return <Chapter book={book} n={ch} />;
  return <Book book={book} />;
}
