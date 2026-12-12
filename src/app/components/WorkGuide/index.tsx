import Link from 'next/link';
import { getCmsBootstrap } from '@/app/lib/cms';
import type { CatalogService, ServiceTariff } from '@/app/lib/catalog-types';
import { catalogServicePrice } from '@/app/lib/catalog-format';
import type { Direction, Reading } from './reading';
import styles from './styles.module.scss';

function minimum(service: CatalogService | undefined, unit: string) {
  if (!service || service.unitLabel !== unit || service.priceMode === 'on_request') return;
  const cheapest = service.tariffs?.reduce<ServiceTariff | undefined>(
    (best, row) => (!best || Number(row.priceRub) < Number(best.priceRub) ? row : best),
    undefined,
  );
  const value = Number(cheapest?.priceRub ?? service.priceRub);
  if (Number.isFinite(value) && value > 0) return { value, label: cheapest?.label };
}

async function Example({ kind, services }: { kind: Direction; services: CatalogService[] }) {
  const { settings } = await getCmsBootstrap();
  const example = settings.serviceExamples?.find((item) => item.direction === kind);
  if (!example?.title) return null;
  const selected = example.rows.flatMap((row) => {
    const service = services.find((item) => item.id === row.id);
    if (!service) return [];
    const price = minimum(service, row.unit);
    if (example.sum && !price) return [];
    return [{ service, price, quantity: row.quantity }];
  });
  if (selected.length !== 2 || selected[0].service.id === selected[1].service.id) return null;
  const rubles = (value: number) => value.toLocaleString('ru-RU', { maximumFractionDigits: 2 }) + ' ₽';
  return (
    <div className={styles.example}>
      <h3>{example.title}</h3>
      {example.intro && <p>{example.intro}</p>}
      <dl>
        {selected.map(({ service, price, quantity }) => (
          <div key={service.id}>
            <dt>
              <Link href={'/services/' + service.slug}>{service.name}</Link>
              {example.sum && price?.label && ' · ' + price.label}
            </dt>
            <dd>{example.sum && price ? quantity + ' × ' + rubles(price.value) : catalogServicePrice(service)}</dd>
          </div>
        ))}
        {example.sum && (
          <div>
            <dt>Работы по минимальным ставкам</dt>
            <dd>
              от {rubles(selected.reduce((total, { price, quantity }) => total + quantity * (price?.value ?? 0), 0))}
            </dd>
          </div>
        )}
      </dl>
      {example.note && <p>{example.note}</p>}
    </div>
  );
}

export function ReadingLinks({ articles, projects }: Reading) {
  return (
    <div className={styles.reading}>
      {articles.map((post) => (
        <Link key={post.id} href={'/blog/' + post.slug}>
          <small>Статья</small>
          <span>{post.title}</span>
          <span aria-hidden="true">↗</span>
        </Link>
      ))}
      {projects.map((project) => (
        <Link key={project.id} href={'/projects/' + project.slug}>
          <small>Проект</small>
          <span>{project.title}</span>
          <span aria-hidden="true">↗</span>
        </Link>
      ))}
    </div>
  );
}

export default function WorkGuide({
  kind,
  services,
  reading,
}: {
  kind: Direction;
  services: CatalogService[];
  reading: Reading;
}) {
  return (
    <div className={styles.guide}>
      <Example kind={kind} services={services} />
      {(reading.articles.length > 0 || reading.projects.length > 0) && (
        <div>
          <h3>Что учесть перед монтажом</h3>
          <ReadingLinks {...reading} />
        </div>
      )}
    </div>
  );
}
