import { getPublishedCategories, getPublishedServices } from '@/app/lib/catalog';
import { getCmsBootstrap } from '@/app/lib/cms';
import { siteConfig } from '@/app/lib/site';
import { escapeXml } from '@/app/lib/xml';
import type { CatalogService } from '@/app/lib/catalog-types';

export const dynamic = 'force-dynamic';

function field(tag: string, value: string, limit: number) {
  const clean = value.replace(/\s+/gu, ' ').trim();
  return '<' + tag + '>' + escapeXml(Array.from(clean).slice(0, limit).join('')) + '</' + tag + '>';
}

function variants(service: CatalogService) {
  if (service.priceMode === 'on_request') return [];
  if (service.tariffs?.length) return service.tariffs;
  if (service.priceMode === 'fixed' && service.priceRub) return [{ label: '', priceRub: service.priceRub }];
  return [];
}

function productName(name: string, label: string) {
  if (!label) return name;
  return name + ' (' + label + ')';
}

export async function GET() {
  const [categories, services, { settings }] = await Promise.all([
    getPublishedCategories(),
    getPublishedServices(),
    getCmsBootstrap(),
  ]);
  const vendor = settings.companyName.trim() || siteConfig.name;
  const ids = new Map(categories.map((c, i) => [c.id, i + 1]));
  const used = new Set<string>();
  const offers: string[] = [];
  for (const service of services) {
    const category = ids.get(service.category.id);
    if (!category || !service.name.trim()) continue;
    const url = new URL('/services/' + encodeURIComponent(service.slug), siteConfig.url);
    const picture =
      service.imagePath && URL.canParse(service.imagePath, siteConfig.url)
        ? new URL(service.imagePath, siteConfig.url)
        : null;
    const unit = service.unitLabel?.trim();
    const rows = variants(service);
    for (const [index, row] of rows.entries()) {
      if (!/^\d{1,17}(?:\.\d{1,2})?$/.test(row.priceRub) || Number(row.priceRub) <= 0) continue;
      const label = row.label.trim();
      const name = productName(service.name, label);
      const description = [
        service.description,
        label ? 'Тариф «' + label + '».' : '',
        unit === 'камера'
          ? 'Цена за монтаж одной камеры.'
          : unit === 'м'
            ? 'Цена за метр.'
            : unit === 'регистратор'
              ? 'Цена за настройку одного регистратора.'
              : unit && unit !== 'шт'
                ? 'Единица расчёта (' + unit + ').'
                : '',
        'Оборудование, материалы и выезд оплачиваются отдельно.',
      ]
        .filter(Boolean)
        .join(' ');
      const id = service.id + (service.tariffs?.length ? '-' + (index + 1) : '');
      offers.push(
        [
          '<offer id="' + escapeXml(id) + '">',
          field('name', name, 250),
          field('vendor', vendor, 250),
          field('price', row.priceRub, 20),
          '<currencyId>RUB</currencyId>',
          field('categoryId', String(category), 18),
          picture?.origin === siteConfig.url && picture.href.length <= 2048 ? field('picture', picture.href, 2048) : '',
          field('description', description, 3000),
          field('shortDescription', description, 250),
          url.href.length <= 512 ? field('url', url.href, 512) : '',
          '</offer>',
        ].join(''),
      );
      used.add(service.category.id);
    }
  }
  const headers = {
    'Content-Type': 'application/xml; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex',
  };
  // A transient, incomplete catalog must not replace the published price list.
  if (!offers.length || offers.length > 10000) return new Response(null, { status: 503, headers });
  const groups = categories
    .filter((c) => used.has(c.id))
    .map(
      (c) =>
        '<category id="' + ids.get(c.id) + '">' + escapeXml(Array.from(c.name).slice(0, 250).join('')) + '</category>',
    );
  const xml =
    '<?xml version="1.0" encoding="UTF-8"?><yml_catalog><shop><categories>' +
    groups.join('') +
    '</categories><offers>' +
    offers.join('') +
    '</offers></shop></yml_catalog>';
  if (Buffer.byteLength(xml) > 15000000) return new Response(null, { status: 503, headers });
  return new Response(xml, { headers });
}
