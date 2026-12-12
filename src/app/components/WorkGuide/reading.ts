import { allPublishedContent, ContentUnavailable } from '@/app/lib/cms';
import type { CatalogService } from '@/app/lib/catalog-types';
import type { ContentItem } from '@/app/lib/cms-types';

export type Direction = 'surveillance' | 'climate' | 'electrical';

// Related links are optional. A missing list must not take the price page offline.
export async function optionalList(kind: 'posts' | 'projects') {
  try {
    return await allPublishedContent(kind);
  } catch (error) {
    if (error instanceof ContentUnavailable) return [];
    throw error;
  }
}

export async function getReading() {
  const [posts, projects] = await Promise.all([optionalList('posts'), optionalList('projects')]);
  return selectReading(posts, projects);
}

export function selectReading(posts: ContentItem[], projects: ContentItem[]) {
  const byId = new Map(posts.map((post) => [post.id, post]));
  return (services: CatalogService[], limit = 6): Reading => {
    const articleIds = [...new Set(services.flatMap((item) => item.pageContent?.postIds ?? []))];
    const ids = new Set(services.map((item) => item.id));
    return {
      articles: articleIds.flatMap((id) => byId.get(id) ?? []).slice(0, limit),
      projects: projects
        // Shared cable work should not outrank a project entirely about this trade.
        .map((project) => {
          const linked = project.services ?? [];
          const matches = linked.filter((service) => ids.has(service.id)).length;
          return { project, relevance: linked.length ? matches / linked.length : 0 };
        })
        .filter(({ relevance }) => relevance > 0)
        .sort((a, b) => b.relevance - a.relevance)
        .slice(0, 2)
        .map(({ project }) => project),
    };
  };
}

export type Reading = { articles: ContentItem[]; projects: ContentItem[] };
