// Brand mark: an olive arch (the gateway into Arab culture) with one white dot standing in it,
// on Persian lajvard blue. It's the app's signature — used in the logo, the favicon and the app icons.

export function ArchMark({ class: c = 'size-8' }) {
  return (
    <svg viewBox="0 0 120 120" class={c} aria-hidden="true">
      <rect width="120" height="120" rx="28" fill="#1F4E96" />
      <path
        d="M34 93V54a26 26 0 0 1 52 0v39"
        fill="none"
        stroke="#A9C063"
        stroke-width="11"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <circle cx="60" cy="82" r="8.5" fill="#fff" />
    </svg>
  );
}

export function Logo() {
  return (
    <div class="flex items-center gap-2.5">
      <ArchMark class="size-9" />
      <div class="leading-tight">
        <p class="text-body-lg font-black tracking-tight">الروشه</p>
        <p class="text-caption text-muted">لهجه لبنانی برای فارسی‌زبانان</p>
      </div>
    </div>
  );
}

/** Repeating arcade pattern for hero surfaces (decorative). */
export function ArchPattern({ class: c }) {
  return (
    <svg class={c} aria-hidden="true" preserveAspectRatio="xMidYMid slice" viewBox="0 0 240 120">
      <defs>
        <pattern id="arcade" width="40" height="60" patternUnits="userSpaceOnUse">
          <path d="M6 60V26a14 14 0 0 1 28 0v34" fill="none" stroke="currentColor" stroke-width="1.2" />
          <path d="M12 60V28a8 8 0 0 1 16 0v32" fill="none" stroke="currentColor" stroke-width=".6" />
        </pattern>
      </defs>
      <rect width="240" height="120" fill="url(#arcade)" />
    </svg>
  );
}
