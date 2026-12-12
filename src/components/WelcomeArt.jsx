// Flat welcome illustrations for the first-run screen. Colors come only from
// theme token utilities, so they follow the light/dark theme automatically.

function LessonsArt({ class: cls }) {
  return (
    <svg viewBox="0 0 320 240" aria-hidden="true" class={cls}>
      {/* arch-shaped window */}
      <path d="M50 190 V110 a50 50 0 0 1 100 0 V190 Z" class="fill-brand-soft stroke-line-strong stroke-2" />
      <path
        d="M72 190 V112 a28 28 0 0 1 56 0 V190"
        class="fill-none stroke-brand stroke-2"
        stroke-linecap="round"
      />
      {/* outlined bubble with placeholder lines (behind) */}
      <rect x="112" y="128" width="136" height="54" rx="22" class="fill-surface stroke-line-strong stroke-2" />
      <rect x="134" y="146" width="72" height="6" rx="3" class="fill-line-strong" />
      <rect x="134" y="160" width="44" height="6" rx="3" class="fill-line-strong" />
      {/* brand bubble with the word */}
      <rect x="130" y="56" width="144" height="60" rx="26" class="fill-brand" />
      <path d="M236 114 L252 134 L224 116 Z" class="fill-brand" />
      <text
        lang="ar"
        x="202"
        y="94"
        text-anchor="middle"
        class="font-arabic fill-on-brand"
        font-size="28"
      >
        مرحبا
      </text>
      {/* tiny check dot */}
      <circle cx="270" cy="160" r="8" class="fill-secondary" />
      <path
        d="M266 160 L269 163 L274.5 157"
        class="fill-none stroke-white stroke-2"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  );
}

function ReviewArt({ class: cls }) {
  const boxes = [
    { x: 40, h: 30 },
    { x: 90, h: 50 },
    { x: 140, h: 70 },
    { x: 190, h: 90 },
    { x: 240, h: 110 },
  ];
  return (
    <svg viewBox="0 0 320 240" aria-hidden="true" class={cls}>
      {/* five Leitner boxes, stepping up */}
      {boxes.map((b, i) => (
        <rect
          key={b.x}
          x={b.x}
          y={190 - b.h}
          width="40"
          height={b.h}
          rx="10"
          class={i === 4 ? 'fill-secondary' : 'fill-brand-soft stroke-line-strong stroke-2'}
        />
      ))}
      {/* soft dotted arc up the steps */}
      <path
        d="M62 146 Q160 34 258 62"
        class="fill-none stroke-muted stroke-2"
        stroke-linecap="round"
        stroke-dasharray="1 8"
      />
      {/* card with the white dot, mid-hop */}
      <rect x="142" y="56" width="36" height="26" rx="8" class="fill-brand" />
      <circle cx="160" cy="69" r="5" class="fill-white" />
      {/* soft wave */}
      <path
        d="M40 216 q20 -10 40 0 t40 0 t40 0 t40 0 t40 0 t40 0"
        class="fill-none stroke-brand/40 stroke-2"
        stroke-linecap="round"
      />
    </svg>
  );
}

export function WelcomeArt({ kind, class: cls }) {
  return kind === 'review' ? <ReviewArt class={cls} /> : <LessonsArt class={cls} />;
}

export default WelcomeArt;
