import Link from 'next/link';
import { kitPath, kitPrice, kitsPath } from '@/app/lib/kits';
import { matchingKits, type KitSource } from '@/app/lib/kit-links';
import styles from './related.module.scss';

export default function RelatedKits({ kind, slug }: { kind: KitSource; slug: string }) {
  const items = matchingKits(kind, slug);
  if (!items.length) return null;
  return (
    <section className={styles.related}>
      <h2>Комплекты видеонаблюдения с установкой</h2>
      <p>
        Примеры для дома и дачи в Кузбассе. В стоимость включены монтаж и настройка. Итоговую смету составим по вашему
        объекту.
      </p>
      {items.map((kit) => (
        <Link key={kit.slug} href={kitPath(kit)}>
          <span>
            <strong>{kit.name}</strong> · {kit.cameras}, {kit.resolution}
          </span>
          <b>≈ {kitPrice(kit)} ↗</b>
        </Link>
      ))}
      <Link href={kitsPath + '#compare'}>Сравнить все пять комплектов →</Link>
    </section>
  );
}
