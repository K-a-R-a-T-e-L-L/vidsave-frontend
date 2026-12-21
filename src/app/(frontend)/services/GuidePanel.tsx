import type { ServiceGuide as Guide, CatalogService } from '@/app/lib/catalog-types';
import styles from './guide.module.scss';
function priceLine(art: Guide['formula'], service: CatalogService) {
  const money = (value: number) => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(value) + ' ₽';
  const tariff = (label: string) => Number(service.tariffs?.find((row) => row.label === label)?.priceRub);
  if (art === 'height') {
    const door = tariff('До 3 м включительно');
    const yard = tariff('Выше 3 м и до 5 м включительно');
    if (door && yard) return money(door) + ' + ' + money(yard) + ' = ' + money(door + yard);
  }
  if (art === 'channels') {
    const nvr = tariff('Регистратор на 16 каналов');
    if (nvr) return 'Настройка за ' + money(nvr);
  }
  if (
    (art === 'span' || art === 'route') &&
    service.unitLabel === 'м' &&
    service.priceMode !== 'on_request' &&
    !service.tariffs?.length &&
    Number(service.priceRub) > 0
  ) {
    const length = art === 'span' ? 20 : 5;
    const rate = Number(service.priceRub);
    if (service.priceMode === 'from') return 'От ' + money(length * rate) + ' за ' + length + ' м';
    return length + ' м × ' + money(rate) + ' = ' + money(length * rate);
  }
}

export default function GuidePanel({
  guide,
  service,
  showLink,
}: {
  guide: Guide;
  service: CatalogService;
  showLink: boolean;
}) {
  const amount = priceLine(guide.formula, service);

  const Panel = service.tariffs?.length ? 'div' : 'section';
  const Title = service.tariffs?.length ? 'h3' : 'h2';
  return (
    <Panel className={service.tariffs?.length ? styles.priceNote : styles.prices}>
      <Title>{guide.heading}</Title>
      {guide.note && <p>{guide.note}</p>}
      {amount && <strong>{amount}</strong>}
      {guide.caption && <p>{guide.caption}</p>}
      {showLink && guide.linkLabel && <a href={guide.linkPath}>{guide.linkLabel} ↗</a>}
    </Panel>
  );
}
