export const kitsPath = '/videonablyudenie/komplekty';

export const kits = [
  {
    slug: '4g-lite',
    name: '4G Лайт',
    price: 16300,
    count: 1,
    cameras: '1 поворотная 4G-камера',
    resolution: '2K · 3 Мп',
    storage: 'Карта памяти 64 ГБ',
    archive: '1–2 недели',
    network: '4G в камере',
    feature: 'Распознавание человека в кадре',
    use: 'Для дачи без проводного интернета',
  },
  {
    slug: 'byudzhetnyj',
    name: 'Бюджетный',
    price: 24400,
    count: 2,
    cameras: '2 уличные камеры',
    resolution: 'Full HD · 2 Мп',
    storage: '2 карты памяти по 64 ГБ',
    archive: '1–2 недели',
    network: '4G-роутер',
    use: 'Для наблюдения за входом и парковкой',
  },
  {
    slug: 'dostupnaya-bezopasnost',
    name: 'Доступная безопасность',
    price: 41400,
    count: 2,
    cameras: '2 уличные камеры',
    resolution: '2K · 4 Мп',
    storage: '2 карты памяти по 64 ГБ',
    archive: '1–2 недели',
    network: 'PoE-коммутатор и 4G-роутер',
    use: 'Для двух точек с питанием по сетевому кабелю',
  },
  {
    slug: 'gotovoe-reshenie',
    name: 'Готовое решение',
    price: 56200,
    count: 2,
    cameras: '2 уличные камеры',
    resolution: 'Full HD · 2 Мп',
    storage: 'Жёсткий диск 1 ТБ',
    archive: '3–4 недели',
    network: 'PoE-коммутатор и 4G-роутер',
    recorder: '4-канальный видеорегистратор',
    use: 'Для двух зон с общим архивом в доме',
  },
  {
    slug: 'maksimum-detalej',
    name: 'Максимум деталей',
    price: 81200,
    count: 4,
    cameras: '4 уличные камеры',
    resolution: '2K · 4 Мп',
    storage: 'Жёсткий диск 1 ТБ',
    archive: '2–3 недели',
    network: 'PoE-коммутатор и 4G-роутер',
    recorder: '4-канальный видеорегистратор',
    use: 'Для записи с четырёх камер на один диск',
  },
] as const;

export type Kit = (typeof kits)[number];
export const kitPath = (kit: Kit) => kitsPath + '/' + kit.slug;
export const kitImage = (kit: Kit) => '/images/kits/' + kit.slug + '.webp';
export const formatRubles = (price: number) => price.toLocaleString('ru-RU') + ' ₽';
export const kitPrice = (kit: Kit) => formatRubles(kit.price);
export const kitAt = (path: string) => kits.find((kit) => kitPath(kit) === path);
export const kitBySlug = (slug?: string) => kits.find((kit) => kit.slug === slug);
