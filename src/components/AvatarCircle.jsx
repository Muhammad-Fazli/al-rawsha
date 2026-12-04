import { ArchMark } from './Brand.jsx';
import { cx } from './ui.jsx';

/** Avatar choices. Images are bundled under public/avatars (offline-safe). */
export const AVATARS = [
  { k: 'arch', label: 'طاق' },
  { k: '07-falcon', label: 'شاهین' },
  { k: '01-tea', label: 'چای نعناع' },
  { k: '02-dallah', label: 'دلّه' },
  { k: '03-tagine', label: 'تاجین' },
  { k: '04-lantern', label: 'فانوس' },
  { k: '05-oud', label: 'عود' },
  { k: '06-camel', label: 'شتر' },
  { k: '08-cat', label: 'گربه' },
  { k: '09-palm', label: 'نخل خرما' },
  { k: '10-dhow', label: 'قایق' },
  { k: '11-star', label: 'ستاره' },
  { k: '12-moon', label: 'ماه کویر' },
];

/** The chosen avatar as a circle; a profile photo (signed in) wins over it. */
export function Avatar({ a, photo, size = 'size-14' }) {
  if (photo) return <img src={photo} alt="" width="56" height="56" class={cx(size, 'rounded-full bg-sunken object-cover')} />;
  return a.k === 'arch' ? (
    <ArchMark class={cx(size, 'rounded-full')} />
  ) : (
    <img src={`./avatars/${a.k}.png`} alt="" width="56" height="56" class={cx(size, 'rounded-full bg-sunken')} />
  );
}

/** Header circle: photo or avatar when signed in, otherwise the default arch; tapping opens the profile. */
export function AvatarButton({ avatar, photo }) {
  const a = AVATARS.find((x) => x.k === avatar) || AVATARS[0];
  return (
    <a href="#/profile" aria-label="پروفایل" class="grid size-11 place-items-center rounded-full ring-1 ring-line hover:ring-line-strong">
      <Avatar a={a} photo={photo} size="size-10" />
    </a>
  );
}
