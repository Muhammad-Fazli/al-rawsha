// Small marks drawn for the home screen's learning paths, taken from Lebanese life: the cedar, the coffee pot (dallah),
// the oud, the tile star and a book. They are single-colour (currentColor) with soft depth, so they sit on any tinted tile in light and dark.

const svgProps = { viewBox: '0 0 48 48', 'aria-hidden': 'true', fill: 'currentColor' };

/**
 * The cedar of Lebanon as on the flag: a pointed crown, four tiers of branches whose tips droop, a short trunk that
 * flares into roots, and the flag's light gaps between the branches. The gaps are cut out (a mask), so the tile's own
 * colour shows through in light and dark. (Lessons)
 */
export function Cedar({ class: c }) {
  return (
    <svg {...svgProps} class={c}>
      <defs>
        <mask id="cedar-gaps" maskUnits="userSpaceOnUse" x="0" y="0" width="48" height="48">
          <rect width="48" height="48" fill="#fff" />
          {/* Irregular ovals along each tier, a little above its lower edge. */}
          <g fill="#000">
            <ellipse cx="19.6" cy="16.6" rx="1.3" ry=".65" transform="rotate(-8 19.6 16.6)" />
            <ellipse cx="28.4" cy="16.6" rx="1.3" ry=".65" transform="rotate(8 28.4 16.6)" />
            <ellipse cx="15" cy="23.4" rx="1.5" ry=".65" transform="rotate(-10 15 23.4)" />
            <ellipse cx="21.4" cy="23" rx="1.2" ry=".6" />
            <ellipse cx="27" cy="23.1" rx="1.2" ry=".6" />
            <ellipse cx="33" cy="23.4" rx="1.5" ry=".65" transform="rotate(10 33 23.4)" />
            <ellipse cx="9.8" cy="30.8" rx="1.6" ry=".7" transform="rotate(-12 9.8 30.8)" />
            <ellipse cx="17" cy="30.2" rx="1.3" ry=".6" />
            <ellipse cx="24" cy="30" rx="1.4" ry=".6" />
            <ellipse cx="31" cy="30.2" rx="1.3" ry=".6" />
            <ellipse cx="38.2" cy="30.8" rx="1.6" ry=".7" transform="rotate(12 38.2 30.8)" />
          </g>
        </mask>
      </defs>
      <path
        mask="url(#cedar-gaps)"
        d="M24 4C25 6.5 27 9.5 30.4 11.2Q32.2 12.2 31 13Q29 12.9 27 13.2C30 13.6 34 15.4 36.4 17.2Q38 18.4 36.8 19.2Q33.5 19.2 30 19.6C34 20.4 38.6 22.6 40.8 24.4Q42.4 25.6 41 26.4Q37 26.4 33 26.8C37.6 27.8 42 30 44.4 32Q46 33.4 44.4 34Q38 34.2 31 33.4C28.6 33.2 27.6 34 27.4 35.4C27.2 38.4 28 41 30.2 43Q31.6 44 33 44.4H15Q16.4 44 17.8 43C20 41 20.8 38.4 20.6 35.4C20.4 34 19.4 33.2 17 33.4Q10 34.2 3.6 34Q2 33.4 3.6 32C6 30 10.4 27.8 15 26.8Q11 26.4 7 26.4Q5.6 25.6 7.2 24.4C9.4 22.6 14 20.4 18 19.6Q14.5 19.2 11.2 19.2Q10 18.4 11.6 17.2C14 15.4 18 13.6 21 13.2Q19 12.9 17 13Q15.8 12.2 17.6 11.2C21 9.5 23 6.5 24 4Z"
      />
    </svg>
  );
}

/**
 * A dallah, the brass Arabic coffee pot, drawn as line art: an onion finial, a domed lid on a rim, a pear-shaped body,
 * a long beak spout rising on the left, a looped handle on the right and a wisp of steam. A soft brass fill sits under
 * the lines (group opacity, so overlapping parts don't darken). (Words)
 */
export function Dallah({ class: c }) {
  const finial = 'M24.9 4C26.4 5.2 27 6.6 26.2 8C25.8 8.8 25.4 9.2 24.9 9.6C24.4 9.2 24 8.8 23.6 8C22.8 6.6 23.4 5.2 24.9 4Z';
  const lid = 'M18 18.6C18 14 20.6 11.4 23.4 11H26.6C29.4 11.4 32 14 32 18.6Z';
  const body = 'M20.2 20.6H30.6C31.2 25 33.4 28.5 34.6 33C36 38.5 32 43.8 25 43.8C18 43.8 14 38.5 15.6 33C16.8 28.5 19.6 25 20.2 20.6Z';
  const spout = 'M19.8 22C15.8 19.6 12.2 18.9 8.7 19.2C7.9 19.3 7.8 20.1 8.4 20.4C12.2 22.2 15.4 25.8 17.4 30';
  return (
    <svg {...svgProps} class={c} fill="none">
      <g fill="currentColor" opacity=".22">
        <path d={lid} />
        <path d={body} />
        <path d={`${spout}L19.6 24Z`} />
      </g>
      <g stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d={finial} fill="currentColor" />
        <path d="M23 11C23 10 23.6 9.6 24.9 9.6S26.8 10 26.8 11" />
        <path d={lid} />
        <rect x="16.8" y="18.6" width="16.4" height="2" rx="1" fill="currentColor" />
        <path d={body} />
        <path d={spout} />
        <path d="M29.5 12.6C33 12.2 37.6 12.4 39.2 15.6C40.6 18.6 39 23.4 35 28.2C34 29.4 33.4 30.6 33.2 31.8" stroke-width="2.4" />
      </g>
      {/* Details: a line on the lid, the coffee line on the body, a sheen, and steam from the spout. */}
      <g stroke="currentColor" stroke-width="1.2" stroke-linecap="round" opacity=".75">
        <path d="M20.8 16.4C22.8 17.2 27.2 17.2 29.2 16.4" />
        <path d="M16.2 36.6C19.6 38.6 24.4 39 28.4 38.4M30.6 37.9L32.2 37.3" />
        <path d="M30.6 24.6C31.8 27 32.4 29.4 32.4 31.2" />
      </g>
      <g stroke="currentColor" stroke-width="1.2" stroke-linecap="round" opacity=".5">
        <path d="M11.4 9.2C10.2 10.6 12.6 11.6 11.2 13.4M13.6 8.6C12.4 10 14.8 11 13.4 12.8" />
      </g>
    </svg>
  );
}

/** The eight-pointed star of old Beirut floor tiles. (Grammar) */
export function TileStar({ class: c }) {
  return (
    <svg {...svgProps} class={c}>
      <rect x="9" y="9" width="30" height="30" rx="3" opacity=".5" />
      <rect x="9" y="9" width="30" height="30" rx="3" transform="rotate(45 24 24)" />
      <circle cx="24" cy="24" r="4.5" fill="#fff" fill-opacity=".7" />
    </svg>
  );
}

/** An open book. (Reading) */
export function OpenBook({ class: c }) {
  return (
    <svg {...svgProps} class={c}>
      <path d="M24 13c-5.5-3.5-13-4.5-20-3v28c7-1.5 14.5-.5 20 3z" opacity=".6" />
      <path d="M24 13c5.5-3.5 13-4.5 20-3v28c-7-1.5-14.5-.5-20 3z" />
      <path d="M24 13v28" stroke="#fff" stroke-opacity=".6" stroke-width="1.5" fill="none" />
    </svg>
  );
}

/** The oud: pear-shaped body with a bent neck. (Listening) */
export function Oud({ class: c }) {
  return (
    <svg {...svgProps} class={c}>
      <g transform="rotate(38 24 24)">
        <ellipse cx="24" cy="33" rx="11" ry="10" />
        <rect x="21.8" y="5" width="4.4" height="24" rx="2" opacity=".7" />
        <rect x="19" y="2" width="10" height="7" rx="3" opacity=".9" />
        <circle cx="24" cy="33" r="3.6" fill="#fff" fill-opacity=".7" />
      </g>
    </svg>
  );
}
