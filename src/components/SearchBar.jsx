import { Search, X } from 'lucide-preact';
import { cx } from './ui.jsx';

/** Search field. As a link (`href`) it acts as an entry point to the search screen. */
export function SearchBar({ value = '', onInput, href, autoFocus, placeholder = 'واژه، عبارت یا جمله را جستجو کن...', class: c, inputRef }) {
  const shell = 'flex h-12 w-full items-center gap-2 px-4 border border-line bg-surface rounded-lg shadow-xs transition-shadow duration-150';
  if (href) {
    return (
      <a href={href} class={cx(shell, 'text-muted hover:border-line-strong', c)}>
        <Search size={20} aria-hidden="true" />
        <span class="truncate">{placeholder}</span>
      </a>
    );
  }
  return (
    <label class={cx(shell, 'focus-within:border-brand focus-within:shadow-focus', c)}>
      <Search size={20} class="shrink-0 text-muted" aria-hidden="true" />
      <span class="sr-only">جستجو</span>
      <input
        ref={inputRef}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        spellcheck={false}
        value={value}
        onInput={(e) => onInput(e.currentTarget.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        class="h-full min-w-0 flex-1 bg-transparent text-body-lg text-ink outline-none placeholder:text-muted"
      />
      {value && (
        <button type="button" aria-label="پاک کردن" onClick={() => onInput('')} class="-me-2 grid size-10 place-items-center text-muted rounded-full hover:bg-sunken">
          <X size={18} />
        </button>
      )}
    </label>
  );
}
