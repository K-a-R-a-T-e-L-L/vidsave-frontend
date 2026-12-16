import { siteMetadata } from '@/app/lib/cms';
import { contentPage } from '@/app/lib/content-pagination';
import { ContentListing } from '@/app/components/ContentListing';
import { getContentList } from '@/app/lib/cms';

type Props = { searchParams: Promise<{ page?: string; search?: string }> };
export async function generateMetadata({ searchParams }: Props) {
  const query = await searchParams;
  const page = contentPage(query.page);
  const list = await getContentList('posts', 'limit=1');
  const metadata = await siteMetadata(
    'Блог о видеонаблюдении и монтаже',
    'Как выбрать камеры для дома и магазина, сравнить сметы на кондиционер и принять электромонтаж. Практические советы компании «ВИДЕОХРАНИТЕЛЬ».' +
      (page > 1 ? ' Страница ' + page + '.' : ''),
    '/blog' + (page > 1 ? '?page=' + page : ''),
  );
  return {
    ...metadata,
    alternates: { ...metadata.alternates, types: { 'application/rss+xml': '/blog/rss.xml' } },
    robots: { index: list.total > 0 && !query.search, follow: true, 'max-image-preview': 'large' as const },
  };
}
export default async function Page({ searchParams }: Props) {
  const query = await searchParams;
  return <ContentListing kind="posts" page={contentPage(query.page)} search={query.search} />;
}
