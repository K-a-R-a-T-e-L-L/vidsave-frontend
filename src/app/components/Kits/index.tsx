import Image from 'next/image';
import Link from 'next/link';
import { IconArrowUpRight, IconVideo, IconDatabase, IconWifi, IconAdjustmentsHorizontal } from '@tabler/icons-react';
import { kits, kitsPath, kitImage, kitPath, kitPrice, type Kit } from '@/app/lib/kits';
import s from './kits.module.scss';

export function KitArt({ kit, large = false }: { kit: Kit; large?: boolean }) {
  return (
    <div className={s.art}>
      <Image
        src={kitImage(kit)}
        alt={[kit.cameras, kit.count > 1 && kit.network, 'recorder' in kit && kit.recorder, kit.storage]
          .filter(Boolean)
          .join(', ')}
        width={1080}
        height={720}
        sizes={large ? '(max-width: 800px) 90vw, 550px' : '(max-width: 620px) 85vw, (max-width: 980px) 42vw, 360px'}
        priority={large}
      />
    </div>
  );
}
export function KitAction({ kit }: { kit: Kit }) {
  return (
    <a
      href="#request"
      data-kit={kit.slug}
      className={s.button}
      aria-label={'Рассчитать стоимость комплекта «' + kit.name + '»'}
    >
      Рассчитать стоимость
    </a>
  );
}

export function KitCards({ items, full = false }: { items: readonly Kit[]; full?: boolean }) {
  return (
    <div className={s.cards}>
      {items.map((kit) => (
        <article key={kit.slug} className={s.card}>
          <KitArt kit={kit} />
          <h3>{kit.name}</h3>
          <p>{kit.use}</p>
          <ul className={s.specs}>
            <li>
              <IconVideo />
              {kit.cameras} · {kit.resolution}
            </li>
            <li>
              <IconDatabase />
              {'recorder' in kit ? 'Регистратор и диск 1 ТБ' : kit.storage}
            </li>
            <li>
              <IconWifi />
              {kit.network}
            </li>
          </ul>
          <div className={s.bottom}>
            <strong>≈ {kitPrice(kit)}</strong>
            <Link href={kitPath(kit)} aria-label={'Подробнее о комплекте «' + kit.name + '»'}>
              Подробнее <IconArrowUpRight size={16} />
            </Link>
          </div>
          <KitAction kit={kit} />
        </article>
      ))}
      {full && (
        <div className={s.custom}>
          <IconAdjustmentsHorizontal size={36} />
          <h3>Соберём свой вариант</h3>
          <p>
            Уже есть интернет или часть оборудования? Опишите, что хотите видеть на участке и сколько дней хранить
            запись. Подберём состав и рассчитаем монтаж.
          </p>
          <a className={s.secondary} href="#request" data-kit="custom">
            Обсудить задачу
          </a>
        </div>
      )}
    </div>
  );
}

export function KitPreview({ city, home, exclude }: { city?: string; home?: boolean; exclude?: Kit }) {
  const picks = exclude
    ? [...kits]
        .filter((k) => k !== exclude)
        .sort((a, b) => Math.abs(a.price - exclude.price) - Math.abs(b.price - exclude.price))
        .slice(0, 3)
    : [kits[0], kits[1], kits[4]];
  return (
    <section className={home ? s.home : s.section} aria-label="Комплекты видеонаблюдения">
      <div className={s.heading}>
        <div>
          <span className={s.label}>Для дома и дачи</span>
          <h2>{exclude ? 'Другие комплекты' : 'Комплекты видеонаблюдения' + (city ? ' ' + city : '')}</h2>
        </div>
        <Link href={kitsPath} className={s.more}>
          Все комплекты <IconArrowUpRight size={18} />
        </Link>
      </div>
      <KitCards items={picks} />
      <p className={s.note}>
        Цены ориентировочные, с монтажом и настройкой.{' '}
        {city ? 'Стоимость выезда ' + city + ' уточним по адресу.' : 'Итоговую стоимость рассчитаем по вашему объекту.'}
      </p>
    </section>
  );
}
