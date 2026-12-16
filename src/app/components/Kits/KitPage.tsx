import { kitQuestions } from './questions';
import FaqSchema from '../FaqSchema';
import CompanyContacts from '../CompanyContacts';
import Link from 'next/link';
import {
  IconMapPin,
  IconFileText,
  IconShieldCheck,
  IconAntennaBars5,
  IconCar,
  IconDatabase,
  IconArrowsDiff,
  IconCheck,
  IconArrowUpRight,
} from '@tabler/icons-react';
import { kitPath, kitImage, kitPrice, kits, kitsPath, kitBySlug, formatRubles, type Kit } from '@/app/lib/kits';
import { kitResources } from '@/app/lib/kit-links';
import { absoluteUrl } from '@/app/lib/site';
import { getPublishedServices, CatalogUnavailableError } from '@/app/lib/catalog';
import { PublicPage, ServicePreview, PageSection } from '../PublicPage';
import { optionalList } from '../WorkGuide/reading';
import { ReadingLinks } from '../WorkGuide';
import JsonLd from '../JsonLd';
import { ServiceArea } from '../Editorial';
import { KitPreview, KitAction, KitArt, KitCards } from '.';
import { details } from './details';
import Coverage from './Coverage';
import Recording from './Recording';
import s from './kits.module.scss';
import section from './sections.module.scss';

const comparison = kitsPath + '#compare';
const archiveNote =
  'Срок хранения ориентировочный. На него влияют качество видео, частота кадров и режим записи — постоянно или по движению.';
const costNote =
  'Монтаж и настройка включены. SIM-карта в подарок. Тариф оператора и условия выезда уточним при расчёте.';

function ChoiceGuide() {
  const [lite, budget, poe, disk, four] = kits;
  const options = [
    {
      icon: IconAntennaBars5,
      title: 'Дача без проводного интернета',
      text: 'Для одной точки подойдёт поворотная камера с SIM-картой. Видео хранится на карте памяти. Перед выездом уточним, какой оператор ловит у дома.',
      items: [lite],
    },
    {
      icon: IconCar,
      title: 'Вход и парковка в одном приложении',
      text: 'В обоих вариантах по две карты на 64 ГБ. Если важны детали, сравните камеры Full HD и 4 Мп. В комплект с 4 Мп входит коммутатор для питания по сетевому кабелю.',
      items: [budget, poe],
    },
    {
      icon: IconDatabase,
      title: 'Общий архив на диске',
      text: 'Если нужно найти одно событие с разных ракурсов, удобен регистратор. На один диск ёмкостью 1 ТБ можно записывать видео с двух или четырёх камер.',
      items: [disk, four],
    },
  ];
  return (
    <section className={section.guide}>
      <h2>Как выбрать видеонаблюдение для частного дома или дачи</h2>
      <div>
        {options.map(({ icon: Icon, title, text, items }) => (
          <article key={title}>
            <Icon size={32} aria-hidden />
            <h3>{title}</h3>
            <p>{text}</p>
            <div>
              {items.map((k) => (
                <Link key={k.slug} href={kitPath(k)}>
                  {k.name}{' '}
                  <span>
                    ≈ {kitPrice(k)} <IconArrowUpRight size={16} />
                  </span>
                </Link>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function Comparison() {
  return (
    <section id="compare" className={s.section}>
      <h2>Сравнение комплектов</h2>
      <div role="region" aria-label="Сравнение пяти комплектов" tabIndex={0} className={section.tableBox}>
        <table>
          <thead>
            <tr>
              {['Комплект', 'Камеры', 'Хранение', 'Архив', 'Ориентир с монтажом'].map((t) => (
                <th key={t} scope="col">
                  {t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {kits.map((k) => (
              <tr key={k.slug}>
                <th scope="row">
                  <Link href={kitPath(k)}>{k.name}</Link>
                </th>
                <td data-label="Камеры">
                  {k.cameras}
                  <br />
                  {k.resolution}
                </td>
                <td data-label="Хранение">
                  {k.storage}
                  <br />
                  {'recorder' in k ? k.recorder : 'Запись в камере'}
                </td>
                <td data-label="Архив">{k.archive}</td>
                <td data-label="С монтажом">≈ {kitPrice(k)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={s.note}>{archiveNote}</p>
      <div className={section.example}>
        <h3>Сколько стоят две камеры с установкой?</h3>
        <p>
          Комплект «{kits[1].name}» с записью на карты памяти обойдётся примерно в {kitPrice(kits[1])}. Если удобнее
          хранить обе записи на одном диске, ориентир для комплекта «{kits[3].name}» — {kitPrice(kits[3])}. Оба варианта
          включают две камеры Full HD и 4G-роутер. Во втором также есть видеорегистратор, диск и PoE-коммутатор.
        </p>
      </div>
    </section>
  );
}

function PackageIntro({ kit }: { kit: Kit }) {
  const d = details[kit.slug];
  return (
    <div className={section.hero}>
      <KitArt kit={kit} large />
      <div>
        <Link className={s.label} href={kitsPath}>
          Все комплекты
        </Link>
        <h1>
          {kit.name} <span className={section.subtitle}>{d.title}</span>
        </h1>
        <p>{d.intro}</p>
        <div className={section.price}>
          ≈ {kitPrice(kit)} <small>с установкой</small>
        </div>
        <div className={section.actions}>
          <KitAction kit={kit} />
          <Link href={comparison} className={s.more}>
            Сравнить <IconArrowsDiff size={18} />
          </Link>
        </div>
        <p className={s.note}>Ориентировочная цена. Рассчитаем по адресу в Кемерове или Кузбассе.</p>
      </div>
    </div>
  );
}

function PackageDetails({ kit }: { kit: Kit }) {
  const d = details[kit.slug];
  const alternative = kitBySlug(d.alternative)!;
  const delta = alternative.price - kit.price;
  const specs = [
    kit.cameras + ' · ' + kit.resolution,
    kit.network,
    'recorder' in kit && kit.recorder,
    kit.storage,
    'feature' in kit && kit.feature,
    'Архив примерно на ' + kit.archive,
    'Монтаж и настройка',
    'SIM-карта в подарок',
  ];
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Service',
          name: d.title + ' «' + kit.name + '»',
          serviceType: 'Установка видеонаблюдения',
          url: absoluteUrl(kitPath(kit)),
          image: absoluteUrl(kitImage(kit)),
          description: d.intro,
          provider: { '@id': absoluteUrl('/#business') },
          areaServed: { '@type': 'AdministrativeArea', name: 'Кемеровская область — Кузбасс' },
          offers: {
            '@type': 'Offer',
            url: absoluteUrl(kitPath(kit)),
            description: 'Ориентировочная стоимость с монтажом и настройкой. Итог зависит от объекта.',
            priceCurrency: 'RUB',
            price: kit.price,
          },
        }}
      />
      <section className={section.split}>
        <div className={section.panel}>
          <h2>Что входит в комплект</h2>
          <ul className={section.list}>
            {specs.map(
              (text) =>
                text && (
                  <li key={text}>
                    <IconCheck size={19} />
                    {text}
                  </li>
                ),
            )}
          </ul>
        </div>
        <div>
          <h2>{d.scenario}</h2>
          <p>{d.example}</p>
          <h3>Что уточним до монтажа</h3>
          <p>{d.check}</p>
          <h3>Как принять работу</h3>
          <p>{d.handover}</p>
          <Link href="/videonablyudenie" className={s.more}>
            Как проходит установка <IconArrowUpRight size={17} />
          </Link>
        </div>
      </section>
      <Recording kit={kit} />
      <Coverage fixed={kit.count} />
      <section className={section.decision}>
        <div>
          <h2>{d.decision}</h2>
          <p>{d.difference}</p>
        </div>
        <Link href={kitPath(alternative)}>
          <span>
            «{alternative.name}» <IconArrowUpRight size={18} />
          </span>
          <strong>≈ {kitPrice(alternative)}</strong>
          <small>
            На {formatRubles(Math.abs(delta))} {delta > 0 ? 'дороже' : 'дешевле'}
          </small>
        </Link>
      </section>
    </>
  );
}

export default async function KitPage({ kit }: { kit?: Kit }) {
  const path = kit ? kitPath(kit) : kitsPath;
  const title = kit?.name ?? 'Комплекты видеонаблюдения для дома и дачи';
  const crumbs = [
    { label: 'Видеонаблюдение', href: '/videonablyudenie' },
    { label: 'Комплекты', href: kitsPath },
    ...(kit ? [{ label: kit.name, href: path }] : []),
  ];
  const [posts, works, catalog] = await Promise.all([
    optionalList('posts'),
    optionalList('projects'),
    getPublishedServices().catch((error) => {
      if (error instanceof CatalogUnavailableError) return [];
      throw error;
    }),
  ]);
  const articles = kitResources('blog', posts, kit);
  const projects = kitResources('projects', works, kit);
  const services = kitResources('services', catalog, kit);
  const questions = kitQuestions(kit);
  return (
    <PublicPage
      title={title}
      path={path}
      crumbs={crumbs}
      description={kit ? details[kit.slug].intro : costNote}
      hero={
        kit ? (
          <PackageIntro kit={kit} />
        ) : (
          <div className={s.heading}>
            <div>
              <span className={s.label}>Кемерово и Кузбасс</span>
              <h1>{title}</h1>
              <p>
                В Кемерове и Кузбассе комплект с одной 4G-камерой стоит около {kitPrice(kits[0])}, с двумя уличными
                камерами — от {kitPrice(kits[1])}, с четырьмя — около {kitPrice(kits[4])}. {costNote}
              </p>
            </div>
            <a href="#compare" className={s.secondary}>
              <IconArrowsDiff size={19} />
              Сравнить комплекты
            </a>
          </div>
        )
      }
    >
      {kit ? (
        <PackageDetails kit={kit} />
      ) : (
        <>
          <JsonLd
            data={{
              '@context': 'https://schema.org',
              '@type': 'ItemList',
              name: title,
              itemListElement: kits.map((k, i) => ({
                '@type': 'ListItem',
                position: i + 1,
                name: k.name,
                url: absoluteUrl(kitPath(k)),
              })),
            }}
          />
          <section aria-label="Варианты комплектации">
            <KitCards items={kits} full />
            <p className={s.note}>
              Это примеры комплектаций. Стоимость ориентировочная и зависит от оборудования, материалов и условий
              монтажа на объекте.
            </p>
          </section>
          <Coverage />
          <Comparison />
          <ChoiceGuide />
        </>
      )}
      {services.length > 0 && (
        <PageSection
          title="Цены на отдельные работы по монтажу"
          description="Если часть оборудования уже есть, посмотрите расценки на нужные работы. К цене готового комплекта эти суммы прибавлять не нужно."
        >
          <ServicePreview services={services} compact />
        </PageSection>
      )}
      {(articles.length > 0 || projects.length > 0) && (
        <PageSection title="Статьи и примеры монтажа">
          <ReadingLinks articles={articles} projects={projects} />
        </PageSection>
      )}
      <FaqSchema items={questions} />
      <section className={`${section.split} ${section.questions}`}>
        <div className={section.faqTitle}>
          <div>
            <span className={s.label}>Перед заказом</span>
            <h2>Вопросы и ответы</h2>
          </div>
          <Link href="/for-home" className={s.more}>
            Другие услуги для дома <IconArrowUpRight size={17} />
          </Link>
        </div>
        <div className={section.consult}>
          <aside>
            <h3>Подобрать комплект</h3>
            <p>Напишите, где нужен обзор, и приложите фото участка в переписке.</p>
            <ul>
              <li>
                <IconMapPin size={18} />
                Выезд по Кемеровской области
              </li>
              <li>
                <IconFileText size={18} />
                Работа по договору
              </li>
              <li>
                <IconShieldCheck size={18} />
                Гарантия на монтаж — 3 года
              </li>
            </ul>
            <a className={s.button} href="#request" data-kit={kit?.slug ?? 'custom'}>
              Запросить расчёт <IconArrowUpRight size={18} />
            </a>
            <CompanyContacts compact />
          </aside>
        </div>
        <div className={section.faq}>
          {questions.map((q) => (
            <details key={q.question}>
              <summary>{q.question}</summary>
              <p>{q.answer}</p>
            </details>
          ))}
        </div>
      </section>
      <ServiceArea />
      {kit && <KitPreview exclude={kit} />}
    </PublicPage>
  );
}
