import Link from 'next/link';
import { getPublishedCategories, getPublishedServices } from '@/app/lib/catalog';
import { cmsPageMetadata, getCmsBootstrap } from '@/app/lib/cms';
import { createPageMetadata } from '@/app/lib/site';
import { PublicPage } from '@/app/components/PublicPage';
import { Actions, Terms, WorkSteps } from './service-blocks';
import Image from '@/app/components/MediaImage';
import { catalogServicePrice, serviceImageAlt } from '@/app/lib/catalog-format';
import JsonLd from '@/app/components/JsonLd';
import { absoluteUrl } from '@/app/lib/site';
import { IconArrowUpRight } from '@tabler/icons-react';
import styles from './services.module.scss';
const pageMetadata = createPageMetadata(
  'Услуги и цены в Кемерово',
  'Цены на установку камер и кондиционеров, электромонтаж и обслуживание в Кемерово. Выберите услугу, проверьте состав работ и запросите смету по адресу.',
  '/services',
);
type Props = { searchParams: Promise<{ category?: string | string[] }> };
export async function generateMetadata({ searchParams }: Props) {
  const [query, { settings }] = await Promise.all([searchParams, getCmsBootstrap()]);
  const metadata = await cmsPageMetadata(
    'services',
    settings.catalogSeoTitle || 'Услуги и цены в Кемерово',
    settings.catalogSeoDescription?.trim() || String(pageMetadata.description),
    '/services',
  );
  return { ...metadata, robots: { ...metadata.robots, index: metadata.robots.index && !query.category } };
}
export const dynamic = 'force-dynamic';
export default async function Page({ searchParams }: Props) {
  const [categories, services, query, { settings }] = await Promise.all([
    getPublishedCategories(),
    getPublishedServices(),
    searchParams,
    getCmsBootstrap(),
  ]);
  const category = categories.find((item) => item.slug === query.category);
  const selected = category ? services.filter((service) => service.category.id === category.id) : services;
  const groups = categories
    .map((item) => ({ ...item, rows: selected.filter((s) => s.category.id === item.id) }))
    .filter((g) => g.rows.length);
  const filters = (
    <nav aria-label="Категории услуг" className={styles.nav}>
      <h2>Категории</h2>
      <Link href="/services#catalog" aria-current={!category ? 'page' : undefined}>
        Все услуги <span>{services.length}</span>
      </Link>
      {categories.map((c) => (
        <Link
          key={c.id}
          href={'/services?category=' + encodeURIComponent(c.slug) + '#catalog'}
          aria-current={category?.id === c.id ? 'page' : undefined}
        >
          {c.name}
          <span>{services.filter((s) => s.category.id === c.id).length}</span>
        </Link>
      ))}
      <Actions phone={settings.phone} label={settings.catalogCta} />
    </nav>
  );
  return (
    <PublicPage title="Услуги и цены" description={settings.catalogIntro || settings.geography} path="/services">
      <div className={styles.catalog} id="catalog">
        {filters}
        <details className={styles.mobileFilters} key={category?.id ?? 'all'}>
          <summary>
            {category?.name || 'Все категории'} · {selected.length}
          </summary>
          {filters}
        </details>
        <div className={styles.groupList}>
          {query.category && !category && <p>Категория не найдена. Выберите направление из списка ниже.</p>}
          {!selected.length && <p>В этом разделе пока нет услуг.</p>}
          <JsonLd
            data={{
              '@context': 'https://schema.org',
              '@type': 'ItemList',
              itemListElement: groups
                .flatMap((g) => g.rows)
                .map((s, i) => ({
                  '@type': 'ListItem',
                  position: i + 1,
                  name: s.name,
                  url: absoluteUrl('/services/' + s.slug),
                })),
            }}
          />
          {groups.map((g) => (
            <section key={g.id} className={styles.group}>
              <h2>{g.name}</h2>
              {g.description && <p>{g.description}</p>}
              {g.rows.map((s) => (
                <Link key={s.id} className={styles.row} href={'/services/' + s.slug}>
                  {s.imagePath && (
                    <Image src={s.imagePath} alt={serviceImageAlt(s)} width={110} height={88} sizes="110px" />
                  )}
                  <div>
                    <h3>{s.name}</h3>
                    <p>{s.description}</p>
                  </div>
                  <strong>
                    {catalogServicePrice(s)} <IconArrowUpRight size={20} aria-hidden />
                  </strong>
                </Link>
              ))}
            </section>
          ))}
        </div>
      </div>
      <aside className={styles.band}>
        <h2>Нужна помощь с выбором работ?</h2>
        <Actions phone={settings.phone} label={settings.catalogCta} />
      </aside>
      <Terms settings={settings} />
      {settings.catalogText && (
        <section className={styles.story}>
          <h2>{settings.catalogHeading || 'Как выбрать услугу'}</h2>
          <p>{settings.catalogText}</p>
        </section>
      )}
      <WorkSteps steps={settings.catalogSteps} />
    </PublicPage>
  );
}
