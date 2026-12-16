import { PublicPage } from '@/app/components/PublicPage';
import { siteMetadata } from '@/app/lib/cms';
import { cityPath, serviceCities } from '@/app/lib/service-area';
import { publicNavigation } from '@/app/lib/site';
import { kits, kitsPath, kitPath } from '@/app/lib/kits';
import { getSitemapContent } from '@/app/lib/sitemap-content';
import Directory, { type Group, type Section } from './directory';

const description =
  'Найдите услугу, комплект видеонаблюдения или город выезда «ВИДЕОХРАНИТЕЛЬ». Здесь собраны цены на монтаж, проекты, статьи о выборе техники и контакты.';
export const generateMetadata = () => siteMetadata('Карта сайта', description, '/sitemap');

export default async function Page() {
  const { services, projects, categories, posts, hidden } = await getSitemapContent();
  const groups = new Map<string, Group>();
  for (const service of services) {
    const { id, name } = service.category;
    const group: Group = groups.get(id) ?? { title: name, links: [] };
    group.links.push({ href: '/services/' + service.slug, label: service.name });
    groups.set(id, group);
  }
  const topics = new Map<string, Group>(
    categories.map((c) => [c.id, { title: c.title, href: '/blog/category/' + c.slug, links: [] }]),
  );
  const other: Group = { title: 'Другие статьи', links: [] };
  for (const post of posts) {
    // An article can appear in several categories. Show it once and keep every category accessible.
    const category = post.categories?.find((c) => topics.has(c.id));
    const group = category ? (topics.get(category.id) ?? other) : other;
    group.links.push({ href: '/blog/' + post.slug, label: post.title });
  }
  const mainLinks = [{ href: '/', label: 'Главная' }, ...publicNavigation].filter(
    (item) => !hidden.has(item.href) && !['/services', '/blog', '/projects'].includes(item.href),
  );
  const sections: Section[] = [
    { id: 'main', title: 'Основные разделы', groups: [{ links: mainLinks }] },
    {
      id: 'catalog',
      title: 'Услуги и цены',
      href: hidden.has('/services') ? undefined : '/services',
      groups: [...groups.values()],
    },
    {
      id: 'kits',
      title: 'Комплекты видеонаблюдения',
      href: kitsPath,
      groups: [{ links: kits.map((kit) => ({ href: kitPath(kit), label: kit.name + ' — ' + kit.cameras })) }],
    },
    {
      id: 'projects',
      title: 'Наши работы',
      href: '/projects',
      groups: [{ links: projects.map((p) => ({ href: '/projects/' + p.slug, label: p.title })) }],
    },
    {
      id: 'articles',
      title: 'Блог',
      href: '/blog',
      groups: [...topics.values(), ...(other.links.length ? [other] : [])],
    },
    {
      id: 'cities',
      title: 'Города выезда',
      groups: [
        {
          links: serviceCities
            .map((c) => ({ href: cityPath(c.slug), label: c.name }))
            .sort((a, b) => a.label.localeCompare(b.label, 'ru')),
        },
      ],
    },
    {
      id: 'documents',
      title: 'Документы',
      groups: [
        {
          links: [
            { href: '/privacy', label: 'Политика конфиденциальности' },
            { href: '/consent', label: 'Согласие на обработку данных' },
          ],
        },
      ],
    },
  ];
  return (
    <PublicPage
      title="Карта сайта"
      path="/sitemap"
      description={description}
      hero={<Directory sections={sections.filter((s) => s.groups.some((g) => g.links.length))} />}
    >
      {null}
    </PublicPage>
  );
}
