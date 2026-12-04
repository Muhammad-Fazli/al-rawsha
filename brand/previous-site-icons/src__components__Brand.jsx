// Brand mark: the triple arch (قنطرة) of the traditional Lebanese central-hall house.
// It's the app's cultural signature — used in the logo, the hero pattern and the icons.

export function ArchMark({ class: c = 'size-8' }) {
  return (
    <svg viewBox="0 0 32 32" class={c} aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="var(--color-brand)" />
      <path
        fill="#fff"
        d="M6 25v-8.5a3 3 0 0 1 6 0V25zM13 25V12.5a3 3 0 0 1 6 0V25zM20 25v-8.5a3 3 0 0 1 6 0V25z"
        opacity=".95"
      />
    </svg>
  );
}

export function Logo() {
  return (
    <div class="flex items-center gap-2.5">
      <ArchMark class="size-9" />
      <div class="leading-tight">
        <p class="text-body-lg font-black tracking-tight">شامی‌فارس</p>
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
