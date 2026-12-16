'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { IconArrowUpRight, IconCar, IconDoor, IconWalk, IconArmchair, IconDeviceMobile } from '@tabler/icons-react';
import { kits, kitPath, kitPrice, type Kit } from '@/app/lib/kits';
import style from './coverage.module.scss';

// Coordinates in the uncropped 1536 × 1024 illustration.
const zones = [
  {
    name: 'Вход в дом',
    icon: IconDoor,
    text: 'Крыльцо, ступени и подход к двери',
    x: 726,
    y: 618,
    beam: 'M726 618 L565 863 Q726 913 887 863 Z',
  },
  {
    name: 'Парковка',
    icon: IconCar,
    text: 'Машина и въезд на участок',
    x: 1085,
    y: 482,
    beam: 'M1085 482 L1360 515 Q1400 849 1100 881 Z',
  },
  {
    name: 'Боковой проход',
    icon: IconWalk,
    text: 'Дорожка вдоль стены дома',
    x: 354,
    y: 257,
    beam: 'M354 257 L183 719 Q248 788 343 774 Z',
  },
  {
    name: 'Терраса',
    icon: IconArmchair,
    text: 'Зона отдыха за домом',
    x: 700,
    y: 252,
    beam: 'M700 252 L355 142 Q696 16 1045 142 Z',
  },
];
type Count = Kit['count'];
const hints = {
  1: 'Поворотная 4G-камера показывает одну зону за раз. Если повернуть её к машине, вход останется за кадром.',
  2: 'Можно видеть, кто подошёл к двери и что происходит рядом с машиной в тот же момент.',
  4: 'Четыре камеры одновременно снимают подход к дому, парковку, боковую дорожку и террасу.',
};
export default function Coverage({ fixed }: { fixed?: Count }) {
  const [selected, select] = useState<Count>(2);
  const [active, setActive] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const current = hover ?? active;
  const count = fixed ?? selected;
  const visible = zones.slice(0, count);
  const controls = (i: number) => ({
    'aria-pressed': active === i,
    'data-highlight': current === i,
    onClick: () => setActive(active === i ? null : i),
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType === 'mouse') setHover(i);
    },
    onPointerLeave: () => setHover(null),
    onFocus: (e: React.FocusEvent) => {
      if (e.currentTarget.matches(':focus-visible')) setHover(i);
    },
    onBlur: () => setHover(null),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActive(null);
        setHover(null);
      }
    },
  });
  return (
    <section className={style.coverage} aria-label="Пример размещения камер">
      <div>
        <h2>{fixed ? 'Что попадёт в кадр' : 'Сколько камер нужно для частного дома?'}</h2>
        {!fixed && (
          <div className={style.options} role="group" aria-label="Число камер">
            {([1, 2, 4] as const).map((n) => (
              <button
                type="button"
                key={n}
                aria-pressed={count === n}
                onClick={() => {
                  select(n);
                  setActive(null);
                  setHover(null);
                }}
              >
                {n} {n === 1 ? 'камера' : 'камеры'}
              </button>
            ))}
          </div>
        )}
        <div aria-live={fixed ? undefined : 'polite'}>
          <p>{hints[count]}</p>
          <ol>
            {visible.map(({ name, icon: Icon, text }, i) => (
              <li key={name}>
                <button type="button" {...controls(i)}>
                  <b aria-hidden>{i + 1}</b>
                  <Icon aria-hidden size={21} />
                  <span>
                    {name}
                    {fixed && <small>{text}</small>}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        {fixed && count < 4 && (
          <div className={style.remote}>
            <IconDeviceMobile aria-hidden size={24} />
            <span>
              <strong>Просмотр с телефона</strong>
              {count === 1
                ? 'SIM-карта в камере обеспечивает связь. Запись остаётся на карте памяти 64 ГБ.'
                : 'Для доступа к обеим камерам вне дома нужен интернет на участке. В комплект входит 4G-роутер.'}
            </span>
          </div>
        )}
        {!fixed && (
          <div className={style.matches} key={count}>
            {kits
              .filter((k) => k.count === count)
              .map((k) => (
                <Link key={k.slug} href={kitPath(k)}>
                  <span>{k.name}</span>
                  <b>
                    ≈ {kitPrice(k)} <IconArrowUpRight size={16} />
                  </b>
                </Link>
              ))}
          </div>
        )}
      </div>
      <figure>
        <div className={style.plan}>
          <Image
            src="/images/kits/house.webp"
            alt="Дом сверху с дорожкой ко входу, парковкой справа и террасой за домом"
            width={1296}
            height={864}
            sizes="(max-width: 800px) 95vw, (max-width: 1250px) 50vw, 650px"
          />
          <svg viewBox="0 0 1536 1024" aria-hidden="true">
            {visible.map(({ beam, name }, i) => (
              <path key={name} d={beam} data-highlight={current === i} data-muted={current !== null && current !== i} />
            ))}
          </svg>
          {visible.map(({ name, x, y }, i) => (
            <button
              type="button"
              key={name}
              aria-label={'Камера ' + (i + 1) + ' — ' + name}
              className={style.pin}
              data-top={y < 300}
              style={{ left: (x / 1536) * 100 + '%', top: (y / 1024) * 100 + '%' }}
              {...controls(i)}
            >
              {i + 1}
              {current === i && <span aria-hidden>{name}</span>}
            </button>
          ))}
        </div>
        <figcaption>
          Нажмите на номер, чтобы выделить зону. Фактический обзор зависит от объектива и места установки.
        </figcaption>
      </figure>
    </section>
  );
}
