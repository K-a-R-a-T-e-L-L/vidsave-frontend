import type { ContentItem } from './cms-types';

const guides = [
  {
    category: 'videonablyudenie',
    task: 'Спланировать видеонаблюдение',
    price: 'Стоимость установки видеонаблюдения',
    href: '/videonablyudenie#pricing',
    articles: [
      'gde-postavit-kamery-v-chastnom-dome',
      'gde-razmestit-videoregistrator',
      'raschet-arhiva-videonablyudeniya',
    ],
  },
  {
    category: 'kondicionery',
    task: 'Установить кондиционер',
    price: 'Стоимость монтажа кондиционеров',
    href: '/kondicionery#cost',
    articles: [
      'gde-povesit-kondicioner-v-spalne',
      'trassa-kondicionera-pri-remonte',
      'chto-vhodit-v-montazh-kondicionera',
    ],
  },
  {
    category: 'elektromontazh',
    task: 'Спланировать замену проводки',
    price: 'Стоимость электромонтажных работ',
    href: '/elektromontazh#cost',
    articles: [
      'zamena-provodki-po-komnatam',
      'smeta-na-elektromontazh-v-kvartire',
      'kak-prinyat-elektroshchit-v-kvartire',
    ],
  },
];

export function readingGuides(posts: ContentItem[]) {
  const published = new Map(posts.map((post) => [post.slug, post]));
  return guides.flatMap((guide) => {
    const articles = guide.articles.flatMap((slug) => published.get(slug) ?? []);
    return articles.length ? [{ ...guide, articles }] : [];
  });
}

export function articlePrices(post: ContentItem) {
  return guides.filter((guide) => post.categories?.some((category) => category.slug === guide.category));
}
