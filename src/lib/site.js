// Public links and plans. Empty values show «به‌زودی» until the team fills them in.
export const SITE = {
  channelUrl: '', // کانال اطلاع‌رسانی (Telegram/Instagram …): set when the channel exists
};

// Subscription plans shown on #/buy. Prices and feature lists are placeholders until the team confirms them.
export const PLANS = [
  {
    k: 'monthly',
    title: 'ماهانه',
    period: 'پرداخت هر ماه',
    price: null,
    features: ['دسترسی به همه‌ی درس‌ها و هر سه سطح', 'گرامر کامل؛ همه‌ی فصل‌ها', 'مرور لایتنر و تمرین‌های هر درس'],
  },
  {
    k: 'yearly',
    title: 'سالانه',
    period: 'پرداخت یک‌باره برای یک سال',
    price: null,
    features: ['همه‌ی امکانات اشتراک ماهانه', 'دسترسی یک‌ساله؛ یک بار پرداخت', 'کلمات من و پیشرفت روی همه‌ی دستگاه‌ها'],
  },
];
