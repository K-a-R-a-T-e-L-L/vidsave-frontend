import { editorialDescription } from '@/app/lib/search-descriptions';
import { articlePrices } from '@/app/lib/blog-guides';
import { siteMetadata } from '@/app/lib/cms';
import Image from '@/app/components/MediaImage';
import Link from 'next/link';
import styles from '@/app/components/editorial-detail.module.scss';
import RelatedKits from '@/app/components/Kits/RelatedKits';
import { getContentDetail, getContentList } from '@/app/lib/cms';
import { PublicPage, PageSection } from '@/app/components/PublicPage';
import { RichContent } from '@/app/components/RichContent';
import { absoluteUrl, siteConfig } from '@/app/lib/site';
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const item = await getContentDetail('posts', slug);
  const metadata = await siteMetadata(
    item.seoTitle?.trim() || item.title,
    editorialDescription(item, 'posts'),
    `/blog/${item.slug}`,
  );
  const image = item.ogImageUrl || item.coverUrl;
  const images = image ? [{ url: absoluteUrl(image), alt: item.coverAlt || item.title }] : metadata.openGraph?.images;
  return {
    ...metadata,
    openGraph: {
      ...metadata.openGraph,
      type: 'article' as const,
      publishedTime: item.publishedAt || undefined,
      modifiedTime: item.updatedAt,
      images,
    },
    twitter: {
      ...metadata.twitter,
      images: image ? [absoluteUrl(image)] : [absoluteUrl(siteConfig.ogImage)],
    },
  };
}
export default async function Page({ params }: Props) {
  const { slug } = await params;
  const item = await getContentDetail('posts', slug);
  const groups = await Promise.all(
    (item.categories || []).map((category) =>
      getContentList('posts', new URLSearchParams({ category: category.slug, limit: '4' }).toString()),
    ),
  );
  const related = [...new Map(groups.flatMap((group) => group.items).map((post) => [post.id, post])).values()]
    .filter((post) => post.id !== item.id)
    .slice(0, 3);
  const prices = articlePrices(item);
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': absoluteUrl(`/blog/${item.slug}#article`),
    headline: item.title,
    articleSection: item.categories?.map((c) => c.title),
    description: item.excerpt,
    datePublished: item.publishedAt || undefined,
    dateModified: item.updatedAt,
    url: absoluteUrl(`/blog/${item.slug}`),
    image: item.coverUrl ? absoluteUrl(item.coverUrl) : undefined,
    publisher: { '@id': `${siteConfig.url}/#business` },
    mainEntityOfPage: absoluteUrl(`/blog/${item.slug}`),
    inLanguage: 'ru-RU',
  };
  return (
    <PublicPage
      article
      afterContent={
        related.length > 0 && (
          <PageSection title="Другие материалы">
            <div className={styles.materials}>
              {related.map((post) => (
                <Link key={post.id} href={`/blog/${post.slug}`} className={styles.material}>
                  <strong>
                    {post.title} <span aria-hidden="true">→</span>
                  </strong>
                  {post.excerpt && <span>{post.excerpt}</span>}
                </Link>
              ))}
            </div>
          </PageSection>
        )
      }
      title={item.title}
      description={item.excerpt}
      path={`/blog/${item.slug}`}
      crumbs={[
        { label: 'Блог', href: '/blog' },
        { label: item.title, href: `/blog/${item.slug}` },
      ]}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
      />
      {item.coverUrl && (
        <Image
          priority
          src={item.coverUrl}
          alt={item.coverAlt || item.title}
          width={1200}
          sizes="(max-width: 760px) 90vw, 1200px"
          height={600}
          className="editorial-cover"
        />
      )}
      {item.publishedAt && (
        <p>
          <time dateTime={item.publishedAt}>
            {new Date(item.publishedAt).toLocaleDateString('ru-RU', { timeZone: 'UTC' })}
          </time>
        </p>
      )}
      {item.body && <RichContent document={item.body} />}
      {prices.length > 0 && (
        <nav className={styles.categories} aria-label="Цены по теме статьи">
          {prices.map(({ href, price }) => (
            <Link key={href} href={href}>
              {price}&nbsp;→
            </Link>
          ))}
        </nav>
      )}
      <RelatedKits kind="blog" slug={item.slug} />
      <nav aria-label="Категории статьи" className={styles.categories}>
        {item.categories?.map((category) => (
          <Link key={category.id} href={`/blog/category/${category.slug}`}>
            {category.title}
          </Link>
        ))}
      </nav>
    </PublicPage>
  );
}
