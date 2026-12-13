import { useRef, useState } from 'preact/hooks';
import { Camera, Trash2 } from 'lucide-preact';
import { toast } from '../Toast.jsx';
import { Button } from '../ui.jsx';
import { profileErrorText, removePhoto, uploadPhoto } from '../../lib/me.js';
import { useStore } from '../../lib/store.js';

// Own photo (D-37): upload / remove. The limits mirror the server's: backend/config/learning.php → 'photo'
// (max_kb 2048; jpg, png, webp). The server stays the judge; this only saves a pointless upload.
const PHOTO_MAX_BYTES = 2 * 1024 * 1024;
const PHOTO_TYPES = 'image/jpeg,image/png,image/webp';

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
        accept={PHOTO_TYPES}
        class="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const f = e.currentTarget.files?.[0];
          e.currentTarget.value = '';
          if (!f) return;
          if (f.size > PHOTO_MAX_BYTES) return toast({ text: 'حجم عکس حداکثر ۲ مگابایت است.' });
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
