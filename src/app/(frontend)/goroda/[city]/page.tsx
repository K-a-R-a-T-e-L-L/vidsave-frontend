import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  IconArrowDownRight,
  IconArrowUpRight,
  IconBolt,
  IconCamera,
  IconShoppingBag,
  IconSnowflake,
  IconMapPin,
  IconTools,
} from '@tabler/icons-react';
import Artwork from '@/app/components/Artwork';
import { HeroControls, PageIntro } from '@/app/components/LandingPrimitives';
import Header from '@/app/components/Header';
import Footer from '@/app/components/Footer';
import FeedbackSection from '@/app/components/FeedbackSection';
import { KitPreview } from '@/app/components/Kits';
import JsonLd from '@/app/components/JsonLd';
import MediaImage from '@/app/components/MediaImage';
import { CityEnquiryLink, CityEnquiryProvider } from '@/app/components/CityEnquiry';
import { Breadcrumbs, ServicePreview } from '@/app/components/PublicPage';
import { getPublishedServices } from '@/app/lib/catalog';
import { servicesForDirection } from '@/app/lib/catalog-format';
import { getCmsBootstrap, siteMetadata } from '@/app/lib/cms';
import { absoluteUrl } from '@/app/lib/site';
import { cityPath, serviceCities } from '@/app/lib/service-area';
import { optionalList } from '@/app/components/WorkGuide/reading';

import styles from './styles.module.scss';

type Props = { params: Promise<{ city: string }> };
const directions = [
  {
    id: 'videonablyudenie',
    label: 'Видеонаблюдение',
    photo: 'surveillance-day-owner',
    alt: 'Уличная камера под навесом у частного дома',
    icon: IconCamera,
  },
  {
    id: 'kondicionery',
    label: 'Кондиционеры',
    photo: 'air-conditioning-day-owner',
    alt: 'Настенный кондиционер в светлой комнате у окна',
    icon: IconSnowflake,
  },
  {
    id: 'elektromontazh',
    label: 'Электромонтаж',
    photo: 'electrical-day-owner',
    alt: 'Электрик подключает провода в распределительном щите',
    icon: IconBolt,
  },
] as const;
export const dynamicParams = false;
export function generateStaticParams() {
  return serviceCities.map(({ slug }) => ({ city: slug }));
}
const cityDescriptions: Record<string, string> = {
  topki:
    'Сколько стоит монтаж видеонаблюдения, кондиционера или проводки в Топках? Сравните расценки, выберите комплект камер и согласуйте выезд по адресу.',
  kemerovo:
    'Цены на установку камер и сплит-систем, электромонтаж в Кемерове. Посмотрите примеры комплектации, выберите услугу и свяжитесь с офисом в городе.',
  'leninsk-kuznetskiy':
    'Видеонаблюдение для дома и бизнеса в Ленинске-Кузнецком, монтаж кондиционеров и электрики. Изучите цены и узнайте, что подготовить для расчёта выезда.',
  belovo:
    'Установка камер и кондиционеров, замена проводки в Белове. Сравните цены на отдельные работы и готовые комплекты для дома с монтажом и настройкой.',
  novokuznetsk:
    'Монтаж видеонаблюдения и сплит-систем в Новокузнецке, электрика для квартир и коммерческих помещений. Расценки на работы и заявка на выезд по адресу.',
  yurga:
    'Выберите комплект видеонаблюдения для дома в Юрге. На странице также есть цены на монтаж кондиционеров и электромонтаж, контакты для расчёта выезда.',
  'anzhero-sudzhensk':
    'Цены на электромонтаж, установку кондиционеров и камер в Анжеро-Судженске. Выберите работы для дома или магазина и уточните условия выезда в ваш район.',
  gurevsk:
    'Установка видеонаблюдения в Гурьевске с записью на карту или диск. Посмотрите комплекты, цены на монтаж кондиционеров и электрику, согласуйте дату выезда.',
  prokopyevsk:
    'Камеры с просмотром с телефона, сплит-системы и электромонтаж в Прокопьевске. Сравните цены на оборудование с установкой и отдельные монтажные работы.',
  kiselevsk:
    'Видеонаблюдение, монтаж кондиционеров и электропроводки в Киселёвске. Изучите цены для дома и бизнеса и отправьте данные объекта для расчёта выезда.',
};
function cityContent(slug: string) {
  const city = serviceCities.find((item) => item.slug === slug);
  if (!city) notFound();
  return {
    ...city,
    path: cityPath(slug),
    title: `Видеонаблюдение, кондиционеры и электромонтаж ${city.location}`,
    description:
      cityDescriptions[slug] ??
      `Установка камер, продажа и монтаж кондиционеров, электромонтаж ${city.location}. Цены на работы и расчёт выезда по адресу объекта.`,
  };
}
export async function generateMetadata({ params }: Props) {
  const city = cityContent((await params).city);
  return siteMetadata(
    city.slug === 'kemerovo' ? 'Цены на установку камер, кондиционеров и электромонтаж в Кемерове' : city.title,
    city.description,
    city.path,
  );
}

export default async function CityPage({ params }: Props) {
  const city = cityContent((await params).city);
  const [services, { settings }, posts] = await Promise.all([
    getPublishedServices(),
    getCmsBootstrap(),
    optionalList('posts'),
  ]);
  const brief = settings.cityBriefs?.find((item) => item.city === city.slug);
  const article = posts.find((post) => post.id === brief?.postId);
  const prices = (direction: 'surveillance' | 'climate' | 'electrical') =>
    servicesForDirection(services, direction).slice(0, 3);
  return (
    <CityEnquiryProvider key={city.slug} city={city.name}>
      <div className="public-site">
        <Header />
        <main id="main-content" className={styles.main}>
          <PageIntro>
            <Breadcrumbs
              items={[
                { label: 'Города выезда', href: '/contacts#goroda' },
                { label: city.name, href: city.path },
              ]}
            />
            <header className={styles.hero}>
              <div className={styles.heroCopy}>
                <div className={styles.location}>
                  <IconMapPin size={17} aria-hidden="true" />
                  Выезд по Кузбассу
                </div>
                <h1>{city.title}</h1>
                <p>
                  Работаем в домах, квартирах и на объектах бизнеса. Согласуем состав работ, сроки и стоимость выезда по
                  вашему адресу.
                </p>
                <HeroControls
                  primaryLabel="Запросить расчёт"
                  secondaryLabel="Услуги и цены"
                  secondaryHref="#directions"
                />
              </div>
              <div className={styles.photo}>
                <MediaImage
                  src="/images/media-pack/page-contacts.webp"
                  alt="Монтажник показывает хозяйке место установки камеры у входа в дом"
                  fill
                  sizes="(max-width: 900px) 94vw, (max-width: 1400px) 45vw, 620px"
                  priority
                />
              </div>
            </header>
          </PageIntro>
          <nav id="directions" className={styles.nav} aria-label="Услуги в городе">
            {directions.map(({ id, label, photo, alt, icon: Icon }) => (
              <a href={'#' + id} key={id}>
                <div className={styles.thumb}>
                  <MediaImage
                    src={'/images/home-v2/' + photo + '.webp'}
                    alt={alt}
                    fill
                    sizes="(max-width: 640px) 88px, (max-width: 1400px) 30vw, 410px"
                  />
                </div>
                <span className={styles.navLabel}>
                  <Icon aria-hidden="true" />
                  {label}
                  <IconArrowDownRight aria-hidden="true" />
                </span>
              </a>
            ))}
          </nav>
          <section className={styles.section} id="videonablyudenie">
            <div className={styles.split}>
              <div className={styles.scene}>
                <Artwork
                  src="/images/surveillance/home-v2"
                  alt="План участка с входом в дом, дорожкой и парковкой справа"
                />
              </div>
              <div>
                <h2>Установка видеонаблюдения</h2>
                <p>
                  Подберём камеры для входа, двора или помещения и настроим запись. Для расчёта укажите, какие зоны
                  хотите видеть и есть ли на объекте кабель или регистратор.
                </p>
                <h3>Цены на монтаж и настройку</h3>
                <ServicePreview compact services={prices('surveillance')} />
                <div className={styles.links}>
                  <CityEnquiryLink service="cameras" className={styles.action}>
                    Рассчитать установку камер
                  </CityEnquiryLink>
                  <Link href="/videonablyudenie">
                    Все работы по видеонаблюдению <IconArrowUpRight size={16} />
                  </Link>
                </div>
              </div>
            </div>
          </section>
          <section className={styles.climate} id="kondicionery">
            <h2>Установка кондиционеров</h2>
            <div className={styles.climateGrid}>
              <div className={styles.climateScene}>
                <Artwork
                  src="/images/trade-scenes/climate"
                  alt="Внутренний и наружный блоки кондиционера и трасса между ними"
                />
              </div>
              <div className={styles.options}>
                <article>
                  <IconShoppingBag className={styles.optionIcon} aria-hidden="true" />
                  <h3>Купить кондиционер с установкой</h3>
                  <p>
                    Сообщите площадь помещения. Подберём оборудование, обсудим расположение блоков и подготовим расчёт с
                    отдельной стоимостью кондиционера и монтажа.
                  </p>
                  <CityEnquiryLink service="purchase" className={styles.action}>
                    Подобрать кондиционер
                  </CityEnquiryLink>
                </article>
                <article>
                  <IconTools className={styles.optionIcon} aria-hidden="true" />
                  <h3>Установить свой кондиционер</h3>
                  <p>
                    Если оборудование уже куплено, укажите модель и есть ли готовая трасса. По этим данным оценим монтаж
                    и необходимые материалы.
                  </p>
                  <CityEnquiryLink service="installation" className={styles.action}>
                    Рассчитать монтаж своего кондиционера
                  </CityEnquiryLink>
                </article>
              </div>
            </div>
            <div className={styles.climatePrices}>
              <div>
                <h3>Стоимость монтажных работ</h3>
                <p>Цены ниже относятся к работам. Стоимость оборудования при покупке согласуем отдельно.</p>
                <Link href="/kondicionery">
                  Все работы по кондиционерам <IconArrowUpRight size={16} />
                </Link>
              </div>
              <ServicePreview compact services={prices('climate')} />
            </div>
          </section>
          <section className={styles.section} id="elektromontazh">
            <div className={styles.split}>
              <div>
                <h2>Электромонтажные работы</h2>
                <p>
                  Монтируем проводку в домах и квартирах, прокладываем кабель и собираем щиты. Для сметы пригодятся план
                  помещений, количество розеток и перечень оборудования.
                </p>
                <h3>Расценки на электромонтаж</h3>
                <ServicePreview compact services={prices('electrical')} />
                <div className={styles.links}>
                  <CityEnquiryLink service="electrical" className={styles.action}>
                    Запросить смету на электромонтаж
                  </CityEnquiryLink>
                  <Link href="/elektromontazh">
                    Все электромонтажные работы <IconArrowUpRight size={16} />
                  </Link>
                </div>
              </div>
              <div className={styles.scene}>
                <Artwork
                  src="/images/trade-scenes/electrical"
                  alt="Электрощит и разводка кабелей в разрезе помещения"
                />
              </div>
            </div>
          </section>
          <KitPreview city={city.location} />
          <section className={styles.visit}>
            <Artwork
              src="/images/surveillance/region"
              alt="Карта Кузбасса с отмеченными точками выезда монтажных бригад"
              width={1200}
              height={800}
            />
            <div>
              <h2>{brief?.title || 'Выезд по вашему адресу'}</h2>
              {brief?.advice && <p>{brief.advice}</p>}
              {article && (
                <p>
                  <Link href={'/blog/' + article.slug}>{article.title}</Link>
                </p>
              )}
              <p>
                Укажите адрес объекта и удобное время для связи. Сроки и стоимость выезда {city.location} согласуем до
                начала работ.
              </p>
              {city.slug === 'kemerovo' && (
                <p>
                  Наш адрес: {settings.address}. <Link href="/contacts">Посмотреть на карте</Link>
                </p>
              )}
            </div>
            <Link href="/projects">
              Посмотреть наши работы <IconArrowUpRight size={18} />
            </Link>
          </section>
          <FeedbackSection />
          <JsonLd
            data={{
              '@context': 'https://schema.org',
              '@type': 'Service',
              '@id': absoluteUrl(city.path + '#service'),
              url: absoluteUrl(city.path),
              name: city.title,
              serviceType: ['Видеонаблюдение', 'Установка кондиционеров', 'Электромонтаж'],
              description: city.description,
              areaServed: {
                '@type': 'City',
                name: city.name,
                containedInPlace: { '@type': 'AdministrativeArea', name: 'Кемеровская область — Кузбасс' },
              },
              isRelatedTo: directions.map(({ id }) => ({
                '@type': 'Service',
                '@id': absoluteUrl('/' + id + '#service'),
              })),
              provider: { '@id': absoluteUrl('/#business') },
            }}
          />
        </main>
        <Footer />
      </div>
    </CityEnquiryProvider>
  );
}
