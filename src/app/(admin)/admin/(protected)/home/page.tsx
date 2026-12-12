import { getPublishedServices } from '@/app/lib/catalog';
import { allPublishedContent } from '@/app/lib/cms';
import { HomeEditor } from '@/shared/admin/home-editor';

export default async function Page() {
  const [services, projects, posts] = await Promise.all([
    getPublishedServices(),
    allPublishedContent('projects'),
    allPublishedContent('posts'),
  ]);
  return (
    <HomeEditor
      groups={{
        services: services.map(({ id, name, slug, homeOrder }) => ({
          id,
          label: name,
          href: '/services/' + slug,
          homeOrder,
        })),
        projects: projects.map(({ id, title, slug, homeOrder }) => ({
          id,
          label: title,
          href: '/projects/' + slug,
          homeOrder,
        })),
        posts: posts.map(({ id, title, slug, homeOrder }) => ({ id, label: title, href: '/blog/' + slug, homeOrder })),
      }}
    />
  );
}
