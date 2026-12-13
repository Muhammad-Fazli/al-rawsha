import { useState } from 'preact/hooks';
import { Cake, MapPin, Pencil, UserRound } from 'lucide-preact';
import { DetailsForm } from './profile/DetailsForm.jsx';
import { PhotoControls } from './profile/PhotoControls.jsx';
import { Button, CARD, cx } from './ui.jsx';
import { useStore } from '../lib/store.js';
import { faDigits, faNum } from '../lib/text.js';

// «مشخصات من» (D-36 … D-40): every field optional, seen only by the learner and the admins.

export const fullName = (p) => [p.first_name, p.last_name].filter(Boolean).join(' ');

function Line({ icon: Icon, label, value }) {
  return (
    <div class="flex items-start gap-3 py-2">
      <Icon size={18} class="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
      <dt class="w-24 shrink-0 text-caption text-muted">{label}</dt>
      <dd class={cx('min-w-0 flex-1', !value && 'text-muted')}>{value || 'اضافه نشده'}</dd>
    </div>
  );
}

/** «مشخصات من» in Settings: name, place, age and the own photo. `startEditing` opens the form at once («تکمیل پروفایل»). */
export function ProfileDetails({ startEditing = false }) {
  const profile = useStore('profile');
  const [edit, setEdit] = useState(startEditing);
  const place = [profile.city?.name, profile.province].filter(Boolean).join('، ');
  const age = profile.birth_year ? `${faNum(profile.age)} سال · متولد ${faDigits(profile.birth_year)}` : '';

  return (
    <section class={cx(CARD, 'mt-4 p-4')} aria-labelledby="mine">
      <div class="flex items-center gap-2">
        <h2 id="mine" class="flex-1 font-extrabold">
          مشخصات من
        </h2>
        {!edit && (
          <Button variant="soft" size="sm" onClick={() => setEdit(true)}>
            <Pencil size={15} aria-hidden="true" /> ویرایش
          </Button>
        )}
      </div>
      {edit ? (
        <DetailsForm profile={profile} onClose={() => setEdit(false)} />
      ) : (
        <dl class="mt-2 divide-y divide-line">
          <Line icon={UserRound} label="نام" value={fullName(profile)} />
          <Line icon={MapPin} label="محل سکونت" value={place} />
          <Line icon={Cake} label="سن" value={age} />
        </dl>
      )}
      <PhotoControls />
      <p class="mt-3 text-caption text-muted">همه‌ی این‌ها اختیاری است و فقط خودت و مدیران الروشه آن را می‌بینید.</p>
    </section>
  );
}
