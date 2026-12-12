import { useEffect, useRef, useState } from 'preact/hooks';
import { Cake, Camera, MapPin, Pencil, Trash2, UserRound } from 'lucide-preact';
import { toast } from './Toast.jsx';
import { Button, CARD, cx } from './ui.jsx';
import { profileErrorText, removePhoto, saveProfile, uploadPhoto } from '../lib/me.js';
import { useStore } from '../lib/store.js';
import { faDigits, faNum } from '../lib/text.js';

// «مشخصات من» (D-36 … D-40): every field optional, seen only by the learner and the admins.

/** Persian/Arabic digits → Latin, everything else dropped. */
const latinDigits = (s) =>
  String(s)
    .replace(/[۰-۹]/g, (c) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c))
    .replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c))
    .replace(/\D/g, '');

export const fullName = (p) => [p.first_name, p.last_name].filter(Boolean).join(' ');

/* ───────────── Own photo (upload / remove) ───────────── */

export function PhotoControls() {
  const profile = useStore('profile');
  const input = useRef(null);
  const [busy, setBusy] = useState(false);

  async function run(fn, done) {
    setBusy(true);
    try {
      await fn();
      toast({ text: done });
    } catch (e) {
      toast({ text: profileErrorText(e) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div class="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        class="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const f = e.currentTarget.files?.[0];
          e.currentTarget.value = '';
          if (!f) return;
          if (f.size > 2 * 1024 * 1024) return toast({ text: 'حجم عکس حداکثر ۲ مگابایت است.' });
          run(() => uploadPhoto(f), 'عکست ذخیره شد.');
        }}
      />
      <Button variant="soft" size="sm" disabled={busy} onClick={() => input.current?.click()}>
        <Camera size={16} aria-hidden="true" /> {profile.photo_url ? 'عوض کردن عکس' : 'گذاشتن عکس خودم'}
      </Button>
      {profile.photo_url && (
        <Button variant="ghost" size="sm" class="text-danger" disabled={busy} onClick={() => run(removePhoto, 'عکس حذف شد.')}>
          <Trash2 size={16} aria-hidden="true" /> حذف عکس
        </Button>
      )}
      <p class="w-full text-caption text-muted">
        {profile.photo_url ? 'تا وقتی عکس داری، به‌جای آواتار نشان داده می‌شود.' : 'jpg، png یا webp تا ۲ مگابایت.'}
      </p>
    </div>
  );
}

/* ───────────── Details card ───────────── */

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

const FIELD = 'h-12 w-full border bg-surface px-3 rounded-lg text-body text-ink outline-none transition-shadow duration-150 focus:shadow-focus disabled:opacity-60';

function Field({ id, label, error, hint, children }) {
  return (
    <div>
      <label for={id} class="mb-1 block text-caption font-semibold">
        {label}
      </label>
      {children}
      {(error || hint) && (
        <p id={`${id}-msg`} class={cx('mt-1 text-caption', error ? 'font-semibold text-danger' : 'text-muted')} role={error ? 'alert' : undefined}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

function DetailsForm({ profile, onClose }) {
  const [places, setPlaces] = useState(null);
  const [f, setF] = useState({
    first_name: profile.first_name || '',
    last_name: profile.last_name || '',
    province: profile.province || '',
    city: profile.city?.code || '',
    birth_year: profile.birth_year ? faDigits(profile.birth_year) : '',
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  // ~43 KB: loaded only when the form opens (and precached for offline use).
  useEffect(() => {
    import('../data/iran-places.json').then((m) => setPlaces(m.default), () => setPlaces([]));
  }, []);

  const cities = places?.find((p) => p.p === f.province)?.c || [];
  const set = (k) => (e) => {
    const v = e.currentTarget.value;
    setF((o) => ({ ...o, [k]: v, ...(k === 'province' ? { city: '' } : {}) }));
    setErrors((o) => ({ ...o, [k]: null }));
  };

  async function submit(e) {
    e.preventDefault();
    const year = latinDigits(f.birth_year);
    const next = {
      first_name: f.first_name.trim() || null,
      last_name: f.last_name.trim() || null,
      province: f.province || null,
      city: f.city || null,
      birth_year: year ? Number(year) : null,
    };
    const was = { first_name: profile.first_name, last_name: profile.last_name, province: profile.province, city: profile.city?.code ?? null, birth_year: profile.birth_year };
    const patch = Object.fromEntries(Object.entries(next).filter(([k, v]) => v !== (was[k] ?? null)));
    if (patch.city) patch.province = next.province; // the server checks the pair together
    if (!Object.keys(patch).length) return onClose();

    setBusy(true);
    try {
      await saveProfile(patch);
      toast({ text: 'مشخصاتت ذخیره شد.' });
      onClose();
    } catch (err) {
      if (err.status === 422 && err.body?.errors) setErrors(Object.fromEntries(Object.entries(err.body.errors).map(([k, v]) => [k, v[0]])));
      else toast({ text: profileErrorText(err) });
      setBusy(false);
    }
  }

  const bad = (k) => (errors[k] ? 'border-danger' : 'border-line focus:border-brand');

  return (
    <form class="mt-3 space-y-4" onSubmit={submit} noValidate>
      <div class="grid grid-cols-2 gap-3">
        <Field id="fn" label="نام" error={errors.first_name}>
          <input id="fn" class={cx(FIELD, bad('first_name'))} value={f.first_name} onInput={set('first_name')} maxLength={50} autoComplete="given-name" aria-invalid={errors.first_name ? 'true' : 'false'} />
        </Field>
        <Field id="ln" label="نام خانوادگی" error={errors.last_name}>
          <input id="ln" class={cx(FIELD, bad('last_name'))} value={f.last_name} onInput={set('last_name')} maxLength={50} autoComplete="family-name" aria-invalid={errors.last_name ? 'true' : 'false'} />
        </Field>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <Field id="prov" label="استان" error={errors.province}>
          <select id="prov" class={cx(FIELD, bad('province'))} value={f.province} onChange={set('province')} disabled={!places} aria-invalid={errors.province ? 'true' : 'false'}>
            <option value="">{places ? 'انتخاب نشده' : 'در حال بارگذاری…'}</option>
            {places?.map((p) => (
              <option key={p.p} value={p.p}>
                {p.p}
              </option>
            ))}
          </select>
        </Field>
        <Field id="city" label="شهر" error={errors.city}>
          <select id="city" class={cx(FIELD, bad('city'))} value={f.city} onChange={set('city')} disabled={!f.province || !cities.length} aria-invalid={errors.city ? 'true' : 'false'}>
            <option value="">{f.province ? 'انتخاب نشده' : 'اول استان'}</option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.n}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field id="by" label="سال تولد" error={errors.birth_year} hint="شمسی، مثلاً ۱۳۷۵ — برای نشان دادن سن.">
        <input
          id="by"
          class={cx(FIELD, bad('birth_year'), 'max-w-40')}
          inputMode="numeric"
          dir="ltr"
          placeholder="۱۳۷۵"
          value={f.birth_year}
          onInput={(e) => {
            const v = faDigits(latinDigits(e.currentTarget.value).slice(0, 4));
            e.currentTarget.value = v;
            setF((o) => ({ ...o, birth_year: v }));
            setErrors((o) => ({ ...o, birth_year: null }));
          }}
          aria-invalid={errors.birth_year ? 'true' : 'false'}
          aria-describedby="by-msg"
        />
      </Field>
      <div class="grid grid-cols-2 gap-2 pt-1">
        <Button type="submit" disabled={busy} aria-busy={busy ? 'true' : 'false'}>
          {busy ? 'در حال ذخیره…' : 'ذخیره'}
        </Button>
        <Button variant="secondary" onClick={onClose} disabled={busy}>
          انصراف
        </Button>
      </div>
    </form>
  );
}
