// Public links and plans. Empty values show «به‌زودی» until the team fills them in.
export const SITE = {
  channelUrl: '', // کانال اطلاع‌رسانی (Telegram/Instagram …): set when the channel exists
  supportTelegram: '', // e.g. https://t.me/raouche_support — empty shows «به‌زودی»
  supportEmail: '', // e.g. support@raouche.ir — empty shows «به‌زودی»
};

// Subscription plans (More page and #/buy). Prices are placeholders (fake) until the team confirms them.
export const PLANS = [
  {
    k: 'monthly',
    title: 'ماهانه',
    period: 'یک ماه دسترسی کامل',
    price: '۱۴۹٬۰۰۰ تومان',
    features: ['همه‌ی ۳۰ درس در سه سطح', 'گرامر کامل؛ همه‌ی ۴۰ درس', 'مرور لایتنر و تمرین‌های هر درس'],
  },
  {
    k: 'halfyear',
    title: '۶ ماهه',
    period: 'شش ماه دسترسی کامل',
    price: '۶۹۰٬۰۰۰ تومان',
    was: '۸۹۴٬۰۰۰ تومان',
    badge: 'محبوب',
    features: ['همه‌ی امکانات ماهانه', 'کتاب‌ها و داستان‌های خواندنی', '۲۳٪ ارزان‌تر از ماهانه'],
  },
  {
    k: 'yearly',
    title: 'سالانه',
    period: 'یک سال دسترسی کامل',
    price: '۱٬۱۹۰٬۰۰۰ تومان',
    was: '۱٬۷۸۸٬۰۰۰ تومان',
    badge: 'بهترین قیمت',
    features: ['همه‌ی امکانات ۶ ماهه', 'محتوای تازه‌ی هر ماه بدون هزینه', '۳۳٪ ارزان‌تر از ماهانه'],
  },
];
