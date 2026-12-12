import { getSitemapContent } from '@/app/lib/sitemap-content';
import { absoluteUrl, buildSitemapEntries } from '@/app/lib/site';
import { cityPath, serviceCities } from '@/app/lib/service-area';

export const dynamic = 'force-dynamic';

const sitemap = async () => {
  const { services, posts, projects, categories, hidden } = await getSitemapContent();
  const base = buildSitemapEntries(
    services.map((service) => ({ serviceName: service.slug, updatedAt: service.updatedAt })),
  ).filter((entry) => !hidden.has(new URL(entry.url).pathname));
  return [
    ...base,
    ...serviceCities.map(({ slug }) => ({ url: absoluteUrl(cityPath(slug)) })),
    ...(posts.length ? [{ url: absoluteUrl('/blog') }] : []),
    ...(projects.length ? [{ url: absoluteUrl('/projects') }] : []),
    ...posts.map((post) => ({ url: absoluteUrl('/blog/' + post.slug), lastModified: new Date(post.updatedAt) })),
    ...projects.map((project) => ({
      url: absoluteUrl('/projects/' + project.slug),
      lastModified: new Date(project.updatedAt),
    })),
    ...categories.map((category) => ({
      url: absoluteUrl('/blog/category/' + category.slug),
      lastModified: new Date(category.updatedAt),
    })),
  ];
};

export default sitemap;
