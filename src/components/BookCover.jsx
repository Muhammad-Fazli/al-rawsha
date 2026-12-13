import { CastAvatar } from './CastAvatar.jsx';
import { cx } from './ui.jsx';

// Books that have a real cover picture (by book id) and the caption shown under them on the shelf.
export const BOOK_ART = {
  ihkili: { img: '/images/books/shwayy-an-haali.webp', caption: 'کتاب شوی عن حالی' },
};

/** A designed book cover: deep sea-blue cloth, arch window, title in Arabic, and the book's people in a row. */
export function BookCover({ book, class: c }) {
  const [a, b] = book.cover;
  const art = BOOK_ART[book.id];
  if (art) {
    return (
      <div class={cx('relative aspect-[3/4] overflow-hidden rounded-e-xl rounded-s-sm bg-sunken shadow-md', c)}>
        <img src={art.img} alt={art.caption} width="462" height="640" loading="lazy" decoding="async" class="size-full object-cover" />
        <span class="absolute inset-y-0 start-0 w-2.5 bg-black/25" aria-hidden="true" />
      </div>
    );
  }
  return (
    <div
      class={cx('relative aspect-[3/4] overflow-hidden rounded-e-xl rounded-s-sm text-white shadow-md', c)}
      style={{ background: `linear-gradient(160deg, ${a}, ${b})`, containerType: 'inline-size' }}
    >
      <span class="absolute inset-y-0 start-0 w-2.5 bg-black/25" aria-hidden="true" />
      <svg viewBox="0 0 120 160" class="absolute inset-0 size-full opacity-20" aria-hidden="true">
        <path d="M30 150V70a30 30 0 0 1 60 0v80" fill="none" stroke="#fff" stroke-width="2" />
        <path d="M40 150V74a20 20 0 0 1 40 0v76" fill="none" stroke="#fff" stroke-width="1" />
        <path d="M0 132q15-7 30 0t30 0 30 0 30 0" fill="none" stroke="#fff" stroke-width="1.5" />
        <path d="M0 142q15-7 30 0t30 0 30 0 30 0" fill="none" stroke="#fff" stroke-width="1.5" />
      </svg>
      <div class="relative flex h-full flex-col items-center px-3 pt-[14%] text-center">
        <p lang="ar" class="text-[15cqw] font-bold leading-tight">
          {book.title}
        </p>
        <p class="mt-1 text-[8cqw] opacity-75">{book.fa}</p>
        <div class="mt-auto mb-[12%] flex flex-wrap justify-center -space-x-2 rtl:space-x-reverse">
          {book.people.map((id) => (
            <CastAvatar key={id} id={id} size="size-[15cqw]" class="ring-2 ring-white/70" />
          ))}
        </div>
      </div>
    </div>
  );
}
