import { latest, sectionDates } from '@/app/lib/sitemap-dates';
import { getSitemapContent } from '@/app/lib/sitemap-content';
import { absoluteUrl, buildSitemapEntries } from '@/app/lib/site';
import { cityPath, serviceCities } from '@/app/lib/service-area';
import { kitsPath, kits, kitPath } from '@/app/lib/kits';

export const dynamic = 'force-dynamic';

const sitemap = async () => {
  const content = await getSitemapContent();
  const { services, posts, projects, categories, hidden } = content;
  const dates = sectionDates(content);
  const section = (path: string) => ({ url: absoluteUrl(path), lastModified: dates.get(path) });
  const base = buildSitemapEntries(
    services.map((service) => ({ serviceName: service.slug, updatedAt: service.updatedAt })),
  ).filter((entry) => !hidden.has(new URL(entry.url).pathname));
  return [
    ...base.map((entry) => ({
      ...entry,
      lastModified:
        dates.get(new URL(entry.url).pathname) ??
        ('lastModified' in entry && entry.lastModified instanceof Date ? latest(entry.lastModified) : undefined),
    })),
    ...serviceCities.map(({ slug }) => section(cityPath(slug))),
    section(kitsPath),
    ...kits.map((kit) => section(kitPath(kit))),
    ...(posts.length ? [section('/blog')] : []),
    ...(projects.length ? [section('/projects')] : []),
    ...posts.map((post) => ({
      url: absoluteUrl('/blog/' + post.slug),
      lastModified: dates.get('/blog/' + post.slug) ?? latest(post.updatedAt),
    })),
    ...projects.map((project) => ({
      url: absoluteUrl('/projects/' + project.slug),
      lastModified: dates.get('/projects/' + project.slug) ?? latest(project.updatedAt),
    })),
    ...categories.map((category) => ({
      url: absoluteUrl('/blog/category/' + category.slug),
      lastModified: latest(
        category.updatedAt,
        ...posts.filter((p) => p.categories?.some((c) => c.id === category.id)).map((p) => p.updatedAt),
      ),
    })),
  ];
};

export default sitemap;
