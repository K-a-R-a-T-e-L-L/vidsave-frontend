import { selectReading } from '@/app/components/WorkGuide/reading';
import { guideDate } from './service-guides';
import { articlePrices, readingGuides } from './blog-guides';
import { servicesForDirection } from './catalog-format';
import { homeOrder } from './home-order';
import { kits, kitPath, kitsPath } from './kits';
import { kitResources, matchingKits } from './kit-links';
import { audienceContent } from './public-content';
import { cityPath, serviceCities } from './service-area';
import type { getSitemapContent } from './sitemap-content';

// Editorial releases for source-managed copy. Advance only when that copy changes,
// never on request, build, deployment or a purely visual change.
const editorial = {
  blogGuides: '2026-12-20T08:03:00Z',
  faq: '2026-12-16T14:38:00Z',
  kits: '2026-12-16T14:38:00Z',
  about: '2026-12-16T15:52:00Z',
  audiences: '2026-12-16T14:38:00Z',
  contacts: '2026-12-12T11:06:43Z',
  catalog: '2026-12-16T15:52:00Z',
  directory: '2026-12-12T09:13:58Z',
};

type RecordDate = { updatedAt?: string };
export function latest(...values: (string | Date | undefined)[]) {
  let max = 0;
  for (const value of values) {
    const time = value instanceof Date ? value.getTime() : value && Date.parse(value);
    if (time && time > max && time <= Date.now()) max = time;
  }
  return max ? new Date(max) : undefined;
}
function changed(items: RecordDate[]) {
  return latest(...items.map((item) => item.updatedAt));
}
export function sectionDates({
  services,
  posts,
  projects,
  categories,
  briefs,
  dates,
}: Awaited<ReturnType<typeof getSitemapContent>>) {
  const contact = dates.contacts ?? dates.initial;
  const work = dates.work ?? dates.initial;
  const blog = latest(changed(posts), changed(categories));
  const portfolio = changed(projects);
  const result = new Map<string, Date | undefined>([
    [
      '/',
      latest(
        editorial.catalog,
        editorial.faq,
        dates.home,
        work,
        contact,
        changed(services),
        changed(homeOrder(posts).slice(0, 3)),
        changed(homeOrder(projects).slice(0, 3)),
      ),
    ],
    ['/contacts', latest(editorial.contacts, contact)],
    ['/about', latest(editorial.about, contact)],
    ['/services', latest(editorial.catalog, changed(services), dates.catalog ?? dates.initial, work)],
    ['/blog', latest(blog, readingGuides(posts).length ? editorial.blogGuides : undefined)],
    ['/projects', portfolio],
    ['/sitemap', latest(editorial.directory, blog, portfolio, changed(services))],
  ]);
  for (const { path, slugs } of Object.values(audienceContent)) {
    const links = new Set<string>(slugs);
    result.set(path, latest(editorial.audiences, changed(services.filter((s) => links.has(s.slug)))));
  }
  const reading = selectReading(posts, projects);
  const directions = {
    surveillance: '/videonablyudenie',
    climate: '/kondicionery',
    electrical: '/elektromontazh',
  } as const;
  const cityPrices: RecordDate[] = [];
  for (const kind of Object.keys(directions) as (keyof typeof directions)[]) {
    const items = servicesForDirection(services, kind);
    cityPrices.push(...items.slice(0, 3));
    const related = reading(items, 4);
    result.set(
      directions[kind],
      latest(
        editorial.catalog,
        editorial.faq,
        dates['serviceExamples:' + kind] ?? dates.initial,
        changed(items),
        changed(related.articles),
        changed(related.projects),
      ),
    );
  }
  const prices = changed(cityPrices);
  for (const { slug } of serviceCities) {
    const brief = briefs.find((b) => b.city === slug);
    const article = posts.find((p) => p.id === brief?.postId);
    result.set(
      cityPath(slug),
      latest(
        editorial.catalog,
        editorial.faq,
        prices,
        dates['cityBriefs:' + slug] ?? dates.initial,
        article?.updatedAt,
        slug === 'kemerovo' ? contact : undefined,
      ),
    );
  }
  for (const kit of [undefined, ...kits]) {
    result.set(
      kit ? kitPath(kit) : kitsPath,
      latest(
        editorial.kits,
        contact,
        changed(kitResources('blog', posts, kit)),
        changed(kitResources('projects', projects, kit)),
        changed(kitResources('services', services, kit)),
      ),
    );
  }
  for (const [kind, items] of [
    ['services', services],
    ['blog', posts],
    ['projects', projects],
  ] as const) {
    for (const item of items) {
      const linked = matchingKits(kind, item.slug).length > 0;
      if (linked || kind === 'services') {
        result.set(
          '/' + kind + '/' + item.slug,
          latest(
            item.updatedAt,
            linked ? editorial.kits : undefined,
            kind === 'services' ? editorial.catalog : undefined,
            kind === 'services' ? guideDate(item.slug) : undefined,
          ),
        );
      }
    }
  }
  for (const post of posts) {
    if (articlePrices(post).length) {
      const path = '/blog/' + post.slug;
      result.set(path, latest(result.get(path), post.updatedAt, editorial.blogGuides));
    }
  }
  for (const path of [
    '/',
    '/for-home',
    '/videonablyudenie',
    '/sitemap',
    ...serviceCities.map((c) => cityPath(c.slug)),
  ]) {
    result.set(path, latest(result.get(path), editorial.kits));
  }
  return result;
}
