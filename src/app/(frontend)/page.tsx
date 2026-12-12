import { cmsPageMetadata, getContentList, getCmsBootstrap } from '@/app/lib/cms';
import JsonLd from '@/app/components/JsonLd';
import Layout from '@/app/components/Layout';
import { siteConfig } from '@/app/lib/site';

import { getPublishedServices, getPublishedCategories } from '@/app/lib/catalog';

export async function generateMetadata() {
  const { settings } = await getCmsBootstrap();
  return cmsPageMetadata(
    'home',
    'Видеонаблюдение, кондиционеры и электромонтаж в Кемерове',
    'Устанавливаем камеры и кондиционеры, монтируем электрику в Кемерове и по Кузбассу. Цены, примеры монтажа и расчёт сметы. ' +
      (settings.workWarranty ?? ''),
    '/',
  );
}
export const dynamic = 'force-dynamic';

export default async function Home() {
  const [services, categories, posts, projects] = await Promise.all([
    getPublishedServices(),
    getPublishedCategories(),
    getContentList('posts', 'limit=3&placement=home'),
    getContentList('projects', 'limit=3&placement=home'),
  ]);
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          '@id': siteConfig.url + '/#website',
          url: siteConfig.url + '/',
          name: siteConfig.name,
          inLanguage: 'ru-RU',
          publisher: { '@id': siteConfig.url + '/#business' },
        }}
      />
      <Layout services={services} categories={categories} posts={posts.items} projects={projects.items} />
    </>
  );
}
