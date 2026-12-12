import { getPublishedServices } from './catalog';
import { allPublishedContent, getCmsBootstrap } from './cms';

export async function getSitemapContent() {
  const [services, posts, projects, categories, bootstrap] = await Promise.all([
    getPublishedServices(),
    allPublishedContent('posts'),
    allPublishedContent('projects'),
    allPublishedContent('blog-categories'),
    getCmsBootstrap(),
  ]);
  const hidden = new Set(
    bootstrap.pages.filter((page) => page.noindex).map((page) => (page.id === 'home' ? '/' : '/' + page.id)),
  );
  const usedCategories = new Set(posts.flatMap((post) => post.categories?.map((c) => c.id) ?? []));
  return {
    services,
    posts,
    projects,
    categories: categories.filter((c) => usedCategories.has(c.id)),
    hidden,
    dates: bootstrap.contentDates ?? {},
    briefs: bootstrap.settings.cityBriefs ?? [],
  };
}
