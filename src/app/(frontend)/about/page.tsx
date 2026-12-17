import CompanyContacts from '@/app/components/CompanyContacts';
import JsonLd from '@/app/components/JsonLd';
import { siteConfig, absoluteUrl } from '@/app/lib/site';
import { cmsPageMetadata } from '@/app/lib/cms';
import { PageSection, PublicPage } from '@/app/components/PublicPage';
import { DirectionLinks, WorkJourney, ServiceArea } from '@/app/components/Editorial';
import { EditorialArt } from '@/app/components/EditorialMedia';

const description =
  'Официальный сайт «ВИДЕОХРАНИТЕЛЬ» — recsave.ru. Установка камер, кондиционеров и электромонтаж в Кемерово и Кузбассе. Адрес, телефоны и расчёт работ.';
export async function generateMetadata() {
  return cmsPageMetadata('about', 'О компании «ВИДЕОХРАНИТЕЛЬ» в Кемерово', description, '/about');
}
export default function Page() {
  return (
    <PublicPage
      title="О компании «ВИДЕОХРАНИТЕЛЬ»"
      description="recsave.ru — основной домен и официальный сайт компании «ВИДЕОХРАНИТЕЛЬ». Мы устанавливаем видеонаблюдение и кондиционеры, обслуживаем оборудование и выполняем электромонтаж в домах, квартирах и коммерческих помещениях."
      path="/about"
    >
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'AboutPage',
          url: absoluteUrl('/about'),
          name: 'О компании «ВИДЕОХРАНИТЕЛЬ»',
          description,
          inLanguage: 'ru-RU',
          mainEntity: { '@id': absoluteUrl('/#business') },
          isPartOf: { '@id': absoluteUrl('/#website'), '@type': 'WebSite', url: siteConfig.url, name: siteConfig.name },
        }}
      />
      <PageSection
        title="Где мы работаем и как с нами связаться"
        description="Работаем в Кемерово, выезжаем по Кемеровской области — Кузбассу. Назовите город или посёлок, чтобы согласовать срок и стоимость выезда. Для предварительного расчёта отправьте на почту или в мессенджер план помещения и фотографии объекта."
      >
        <CompanyContacts />
      </PageSection>
      <PageSection
        title="Что можно заказать"
        description="Камеры, климат и электрика требуют внимания к планировке, коммуникациям и условиям монтажа. Выберите направление — на его странице подробно разобраны состав работ и подготовка к обращению."
      >
        <DirectionLinks />
      </PageSection>
      <PageSection
        title="От задачи до работающей системы"
        description="Для дома важно видеть вход и двор. Для организации — учитывать рабочие зоны и существующую инфраструктуру. При установке кондиционера или прокладке кабеля заранее обсуждаем размещение оборудования, доступ и состояние отделки."
      >
        <WorkJourney
          items={[
            {
              title: 'Разбираемся в задаче',
              text: 'Вы сообщаете адрес и описываете нужный результат. План и фотографии помогают обсудить размещение оборудования и ограничения.',
            },
            {
              title: 'Согласуем состав работ',
              text: 'Уточняем оборудование, материалы, подключения и условия монтажа. Объём и стоимость обсуждаем до начала работ.',
            },
            {
              title: 'Монтируем и настраиваем',
              text: 'Выполняем согласованные работы. После установки можно обратиться по вопросам настройки и обслуживания.',
            },
          ]}
        />
        <EditorialArt kind="pipeline" />
      </PageSection>
      <PageSection
        title="Оборудование уже есть? Начнём с его состояния."
        description="Можно обратиться со своим кондиционером или действующей системой видеонаблюдения. Пришлите модели оборудования и опишите, что нужно изменить или восстановить. Для электромонтажа обсудим существующие линии, щит и новые точки подключения."
      />
      <ServiceArea />
    </PublicPage>
  );
}
