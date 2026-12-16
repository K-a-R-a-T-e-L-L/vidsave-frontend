import type { CatalogService } from './catalog-types';

const legacyDirections: Record<string, string> = {
  'ustanovka-i-nastroika-sistem-videonablyudeniya': 'surveillance',
  'ustanovka-videoregistratorov': 'surveillance',
  'videonablyudenie-i-zapis': 'surveillance',
  'montazh-i-obsluzhivanie-kondicionerov': 'climate',
  kondicionery: 'climate',
  'elektromontazhnye-raboty': 'electrical',
};
export function servicesForDirection(services: CatalogService[], direction: 'surveillance' | 'electrical' | 'climate') {
  return services.filter(({ category }) => (category.direction ?? legacyDirections[category.slug]) === direction);
}

export function catalogServicePrice(
  service: Pick<CatalogService, 'priceMode' | 'priceRub' | 'unitLabel' | 'tariffs'>,
): string {
  const format = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
  if (service.tariffs?.length) {
    const prices = service.tariffs.map((row) => Number(row.priceRub));
    const low = Math.min(...prices),
      high = Math.max(...prices);
    const range = low === high ? format.format(low) : format.format(low) + '–' + format.format(high);
    return range + ' ₽' + (service.unitLabel ? ' / ' + service.unitLabel : '');
  }
  if (service.priceMode === 'on_request') return 'Цена по запросу';
  if (!service.priceRub) return 'Цена уточняется';
  const amount = format.format(Number(service.priceRub));
  const prefix = service.priceMode === 'from' ? 'от ' : '';
  return `${prefix}${amount} ₽${service.unitLabel ? ` / ${service.unitLabel}` : ''}`;
}

// Match the photo rather than the service order. A custom CMS caption takes precedence.
const servicePhotos = new Map([
  ['/images/services/service1.png', 'Уличная камера и монтажная коробка на деревянной стене дома'],
  ['/images/services/service2.png', 'Открытый телекоммуникационный шкаф с сетевым оборудованием и проводами'],
  ['/images/services/service3.png', 'Белая цилиндрическая IP-камера под деревянным свесом крыши'],
  ['/images/services/service4.png', 'Мастер чистит внутренний блок кондиционера со снятой крышкой'],
  ['/images/services/service5.png', 'Настенная сплит-система под потолком рядом с трековыми светильниками'],
  ['/images/services/service6.png', 'Внутренний блок кондиционера в углу комнаты рядом со шторами'],
  ['/images/services/service7.png', 'Мастер делает штрабу в стене под скрытые коммуникации'],
  ['/images/services/service8.png', 'Трасса кондиционера в штрабе у оконного проёма до отделки стен'],
  ['/images/services/service9.png', 'Компактный сетевой видеорегистратор NVR для IP-камер'],
  ['/images/services/service10.png', 'Видеорегистратор DVR для аналоговых камер, вид спереди'],
  ['/images/services/service11.png', 'Блок из трёх розеток на стене с облицовкой под камень'],
  ['/images/services/service12.png', 'Разводка кабелей по потолку квартиры до чистовой отделки'],
  ['/images/services/service13.png', 'Выводы проводки под потолочное освещение в комнате с панорамными окнами'],
  ['/images/services/service14.png', 'Круглые потолочные светильники в кухне после электромонтажа'],
  ['/images/services/service15.png', 'Автоматические выключатели и подключённые провода в электрическом щите'],
  ['/images/services/service16.png', 'Проверка проводки мультиметром у отверстий под розетки'],
  ['/images/services/service17.png', 'Кабельные линии в защитных трубах в открытой траншее'],
  ['/images/services/service18.png', 'Воздушная кабельная линия между многоэтажными домами'],
  ['/images/services/service19.png', 'Ряды гофрированных труб с кабелем на бетонном потолке'],
  ['/images/services/service20.png', 'Витые пары сетевых кабелей на клеммах коммутационной панели'],
  ['/images/services/service21.png', '4G-роутер с внешними антеннами на деревянной стене'],
  ['/images/services/service22.png', 'Жёсткий диск с подключёнными кабелями внутри видеорегистратора'],
  ['/images/services/service23.png', 'Сетевой PoE-коммутатор с рядом портов для подключения IP-камер'],
]);

export function serviceImageAlt(service: Pick<CatalogService, 'name' | 'imageAlt' | 'imagePath'>) {
  const caption = service.imageAlt?.trim();
  if (caption && caption !== service.name.trim()) return caption;
  return servicePhotos.get(service.imagePath ?? '') ?? service.name;
}
