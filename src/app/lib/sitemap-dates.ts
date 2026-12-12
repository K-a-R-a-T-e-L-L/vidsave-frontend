import { selectReading } from '@/app/components/WorkGuide/reading';
import { servicesForDirection } from './catalog-format';
import { homeOrder } from './home-order';
import { audienceContent } from './public-content';
import { cityPath, serviceCities } from './service-area';
import type { getSitemapContent } from './sitemap-content';

// Editorial releases for source-managed copy. Advance only when that copy changes,
// never on request, build, deployment or a purely visual change.
const editorial = {
  about: '2026-11-22T10:52:03Z',
  audiences: '2026-11-28T12:52:54Z',
  contacts: '2026-12-12T11:06:43Z',
  catalog: '2026-12-12T08:25:27Z',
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
        dates.home,
        work,
        contact,
        changed(services),
        changed(homeOrder(posts).slice(0, 3)),
        changed(homeOrder(projects).slice(0, 3)),
      ),
    ],
    ['/contacts', latest(editorial.contacts, contact)],
    ['/about', latest(editorial.about)],
    ['/services', latest(editorial.catalog, changed(services), dates.catalog ?? dates.initial, work)],
    ['/blog', blog],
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
        prices,
        dates['cityBriefs:' + slug] ?? dates.initial,
        article?.updatedAt,
        slug === 'kemerovo' ? contact : undefined,
      ),
    );
  }
  return result;
}
