import { serviceDescription } from '@/app/lib/search-descriptions';

import GuidePanel from '../GuidePanel';
import { ServiceDiagram, ServiceSteps, ServiceQuestions } from '../ServiceIllustration';

import Link from 'next/link';
import { siteMetadata, getCmsBootstrap } from '@/app/lib/cms';
import { Actions, WorkSteps, Terms } from '../service-blocks';

import { IconCheck } from '@tabler/icons-react';
import RelatedKits from '@/app/components/Kits/RelatedKits';
import { ReadingLinks } from '@/app/components/WorkGuide';
import { getReading } from '@/app/components/WorkGuide/reading';
import Image from '@/app/components/MediaImage';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getPublishedServices } from '@/app/lib/catalog';
import { catalogServicePrice, serviceImageAlt } from '@/app/lib/catalog-format';
import { absoluteUrl, siteConfig } from '@/app/lib/site';
import { PageSection, PublicPage, ServicePreview } from '@/app/components/PublicPage';
import styles from '../services.module.scss';
type Props = { params: Promise<{ serviceName: string }> };
export const dynamic = 'force-dynamic';
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { serviceName } = await params;
  const service = (await getPublishedServices()).find((item) => item.slug === serviceName);
  if (!service) notFound();
  return await siteMetadata(
    service.seoTitle?.trim() || (service.pageContent?.presentation?.heading.trim() || service.name) + ' в Кемерово',
    serviceDescription(service),
    '/services/' + service.slug,
    service.imagePath ? { url: service.imagePath, alt: serviceImageAlt(service) } : undefined,
  );
}
export default async function Page({ params }: Props) {
  const { serviceName } = await params;
  const services = await getPublishedServices();
  const service = services.find((item) => item.slug === serviceName);
  if (!service) notFound();
  const [{ settings }, reading] = await Promise.all([getCmsBootstrap(), getReading()]);
  const resources = reading([service]);
  const content = service.pageContent;
  const presentation = content?.presentation;
  const guide = presentation?.guide;
  const details = service.details;
  const ctaText = content?.ctaText.trim();
  const hasTariffs = !!service.tariffs?.length;
  const guidePanel = guide && (
    <GuidePanel
      guide={guide}
      service={service}
      showLink={
        services.some((s) => '/services/' + s.slug === guide.linkPath) ||
        resources.articles.some((post) => '/blog/' + post.slug === guide.linkPath)
      }
    />
  );
  const introduction = presentation?.intro.trim() || service.description;
  const faq = content?.faq ?? [];
  const scope = content?.scope.split('\n').filter((line) => line.trim()) ?? [];
  const separateDetails = presentation && scope.length > 0 && !hasTariffs && !guide;
  const related = (content?.relatedIds ?? []).flatMap(
    (id) => services.find((s) => s.id === id && id !== service.id) ?? [],
  );
  const actions = <Actions phone={settings.phone} label={content?.ctaLabel.trim() || settings.catalogCta} />;
  const steps = content?.steps.trim() || settings.catalogSteps;
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': absoluteUrl('/services/' + service.slug + '#service'),
    image: service.imagePath ? absoluteUrl(service.imagePath) : undefined,
    name: service.name,
    description: introduction,
    serviceType: service.category.name,
    url: absoluteUrl('/services/' + service.slug),
    areaServed: settings.geography,
    provider: { '@id': siteConfig.url + '/#business' },
    ...(service.tariffs?.length
      ? {
          offers: service.tariffs.map((row) => ({
            '@type': 'Offer',
            name: row.label,
            url: absoluteUrl('/services/' + service.slug),
            priceCurrency: 'RUB',
            price: row.priceRub,
            priceSpecification: {
              '@type': 'UnitPriceSpecification',
              price: row.priceRub,
              priceCurrency: 'RUB',
              unitText: service.unitLabel || undefined,
            },
          })),
        }
      : service.priceMode !== 'on_request' && service.priceRub !== null
        ? {
            offers: {
              '@type': 'Offer',
              url: absoluteUrl('/services/' + service.slug),
              ...(service.priceMode === 'fixed'
                ? { price: service.priceRub, priceCurrency: 'RUB' }
                : {
                    priceSpecification: {
                      '@type': 'UnitPriceSpecification',
                      minPrice: service.priceRub,
                      priceCurrency: 'RUB',
                      unitText: service.unitLabel || undefined,
                    },
                  }),
              ...(service.unitLabel ? { description: service.unitLabel } : {}),
            },
          }
        : {}),
  };
  return (
    <PublicPage
      title={service.name}
      description={introduction}
      path={'/services/' + service.slug}
      crumbs={[
        { label: 'Услуги', href: '/services' },
        { label: service.name, href: '/services/' + service.slug },
      ]}
      hero={
        <section className={styles.hero} aria-label="Описание услуги">
          <div className={styles.copy}>
            <Link className={styles.kicker} href={'/services?category=' + encodeURIComponent(service.category.slug)}>
              {service.category.name}
            </Link>
            <h1>{presentation?.heading.trim() || service.name}</h1>
            <p>{introduction}</p>
            <strong className={styles.price}>{catalogServicePrice(service)}</strong>
            {actions}
          </div>
          {service.imagePath && (
            <div className={styles.photo}>
              <Image
                src={service.imagePath}
                alt={serviceImageAlt(service)}
                fill
                priority
                sizes="(max-width: 800px) 94vw, (max-width: 1300px) 46vw, 580px"
              />
            </div>
          )}
        </section>
      }
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
      />
      <Terms settings={settings} />
      {presentation?.diagram && <ServiceDiagram content={presentation.diagram} />}
      {(scope.length > 0 || details?.trim() || hasTariffs || guide) && (
        <section className={styles.split} aria-label="Состав и стоимость услуги">
          {(scope.length > 0 || details?.trim()) && (
            <div>
              {!!scope.length && (
                <>
                  <h2>{presentation?.scopeTitle.trim() || 'Состав работ'}</h2>
                  <ul className={styles.scope}>
                    {scope.map((line, i) => (
                      <li key={i}>
                        <IconCheck size={21} aria-hidden />
                        {line}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {!separateDetails && details?.trim() && (
                <>
                  <h2>{presentation?.detailsTitle.trim() || 'Что учесть при расчёте'}</h2>
                  <p>{details}</p>
                </>
              )}
            </div>
          )}
          {separateDetails && details?.trim() && (
            <div>
              <h2>{presentation?.detailsTitle.trim() || 'Что влияет на стоимость'}</h2>
              <p>{details}</p>
            </div>
          )}
          {hasTariffs && (
            <section className={styles.prices} aria-label="Тарифы">
              <h2>Стоимость работ</h2>
              <dl>
                {service.tariffs?.map((row, i) => (
                  <div key={i}>
                    <dt>{row.label}</dt>
                    <dd>
                      {catalogServicePrice({
                        priceMode: 'fixed',
                        priceRub: row.priceRub,
                        unitLabel: service.unitLabel,
                      })}
                    </dd>
                  </div>
                ))}
              </dl>
              {guidePanel}
            </section>
          )}
          {!hasTariffs && guidePanel}
        </section>
      )}
      {content?.sections.map((block, i) => (
        <section key={i} className={styles.story}>
          <h2>{block.title}</h2>
          <p>{block.text}</p>
        </section>
      ))}
      {presentation?.stages.length ? <ServiceSteps content={presentation} /> : <WorkSteps steps={steps} />}
      <RelatedKits kind="services" slug={service.slug} />
      {!!faq.length && <ServiceQuestions title={presentation?.faqTitle} items={faq} />}
      <aside className={styles.band}>
        <div>
          <h2>{presentation?.action.trim() || 'Нужен расчёт по объекту?'}</h2>
          {ctaText && <p>{ctaText}</p>}
        </div>
        {actions}
      </aside>
      {(resources.articles.length > 0 || resources.projects.length > 0) && (
        <PageSection title="Материалы по теме">
          <ReadingLinks {...resources} />
        </PageSection>
      )}
      {related.length > 0 && (
        <PageSection title="Сопутствующие услуги">
          <ServicePreview services={related} compact />
        </PageSection>
      )}
    </PublicPage>
  );
}
