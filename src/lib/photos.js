// Photos of Beirut / Lebanon used on wide screens (tablet & desktop).
// All from Wikimedia Commons; the licences require crediting the photographer (see PhotoCredits).
// Files live in public/images/beirut/ (resized copies).
const src = (f) => `/images/beirut/${f}`;

export const PHOTOS = {
  raouche: {
    src: src('raouche.jpg'),
    lite: '/images/site/hero-raouche.webp', // the same photo, light enough for phones
    alt: 'صخره‌های روشه در ساحل بیروت',
    place: 'صخره‌های روشه، بیروت',
    author: 'Peripitus',
    license: 'CC BY-SA 3.0',
    page: 'https://commons.wikimedia.org/wiki/File:Pigeon_rocks_Beirut_2009.jpg',
  },
  gemmayzeh: {
    src: src('gemmayzeh.jpg'),
    alt: 'خیابان جمیزه در بیروت',
    place: 'جمیزه، بیروت',
    author: 'Francisco Anzola',
    license: 'CC BY 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Gemmayzeh_(4694185351).jpg',
  },
  oldHouse: {
    src: src('old-house.jpg'),
    alt: 'خانه‌ی سنگی قدیمی لبنانی با سه طاق',
    place: 'خانه‌ی قدیمی لبنانی',
    author: 'Serge Melki',
    license: 'CC BY 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Old_Lebanese_house_(4043180072).jpg',
  },
  shutters: {
    src: src('shutters.jpg'),
    alt: 'بالکن‌ها و پنجره‌های سبز یک خانه‌ی قدیمی در بیروت',
    place: 'پنجره‌های سبز، بیروت',
    author: 'Karan Jain',
    license: 'CC BY-SA 2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Green_shutters_beirut..jpg',
  },
  corniche: {
    src: src('corniche.jpg'),
    alt: 'کورنیش بیروت با درخت‌های نخل کنار دریا',
    place: 'کورنیش بیروت',
    author: 'Vyacheslav Argenberg',
    license: 'CC BY 4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Corniche_Beirut,_Beirut,_Lebanon.jpg',
  },
};
