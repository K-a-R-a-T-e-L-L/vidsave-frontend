import { IconArrowRight, IconVideo, IconDeviceMobile, IconDatabase } from '@tabler/icons-react';
import type { Kit } from '@/app/lib/kits';
import s from './coverage.module.scss';

export default function Recording({ kit }: { kit: Kit }) {
  const disk = 'recorder' in kit;
  const single = kit.count === 1;
  return (
    <section className={s.storage}>
      <h2>Как записывается видео и где его смотреть</h2>
      <div className={s.steps}>
        <article>
          <IconVideo aria-hidden />
          <h3>{kit.cameras}</h3>
          <p>
            {kit.resolution}.{' '}
            {single
              ? 'Камера поворачивается по команде из приложения.'
              : kit.slug === 'byudzhetnyj'
                ? 'Каждая камера снимает свою зону.'
                : 'PoE-коммутатор подаёт питание на камеры по тем же кабелям, по которым идёт видео.'}
          </p>
          <IconArrowRight aria-hidden className={s.arrow} />
        </article>
        <article>
          <IconDatabase aria-hidden />
          <h3>{kit.storage}</h3>
          <p>
            {disk
              ? 'Регистратор собирает записи всех камер на одном диске.'
              : single
                ? 'Видео сохраняется в самой камере.'
                : 'У каждой камеры свой архив.'}{' '}
            Ориентировочный срок хранения — {kit.archive}.
          </p>
          <IconArrowRight aria-hidden className={s.arrow} />
        </article>
        <article>
          <IconDeviceMobile aria-hidden />
          <h3>Просмотр с телефона</h3>
          <p>
            {single
              ? 'SIM-карта в камере обеспечивает доступ через 4G.'
              : 'За доступ через мобильную сеть отвечает 4G-роутер.'}{' '}
            В приложении можно посмотреть прямую трансляцию и открыть архив.
          </p>
        </article>
      </div>
    </section>
  );
}
