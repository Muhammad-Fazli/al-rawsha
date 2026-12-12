// First-run intro: the slides' content and the «seen» flag. The screen itself is src/pages/Welcome.jsx.
import { update } from './store.js';

/**
 * One entry per slide. `art` is 'brand' (the logo) or a WelcomeArt kind (src/components/WelcomeArt.jsx).
 * Copy is Persian UI text (IRANYekanX); no Arabic strings here.
 */
export const SLIDES = [
  {
    key: 'welcome',
    art: 'brand',
    title: 'به الروشه خوش آمدی!',
    text: 'آموزش لهجه‌ی لبنانی برای فارسی‌زبان‌ها؛ از اولین «مرحبا» تا حرف زدن در موقعیت‌های روزمره.',
  },
  {
    key: 'lessons',
    art: 'lessons',
    title: 'یادگرفتن، قدم‌به‌قدم',
    text: 'درس‌ها کوتاه‌اند و تمرین‌ها متنوع؛ واژه را می‌شنوی، در گفتگو می‌بینی و با آزمون و املا محکم می‌کنی.',
  },
  {
    key: 'review',
    art: 'review',
    title: 'چیزی از یادت نمی‌رود',
    text: 'جعبه‌ی لایتنر هر واژه را درست وقتی که دارد فراموش می‌شود برایت مرور می‌کند؛ پیشرفتت هم در حسابت می‌ماند.',
  },
];

/** The intro was shown (finished or skipped): from now on a signed-out visitor goes straight to login. */
export const markOnboardingSeen = () => update('onboarding', () => ({ seen: true }));
