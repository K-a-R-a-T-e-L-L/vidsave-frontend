import type { serviceGuide } from '@/app/lib/service-guides';
import type { CatalogService } from '@/app/lib/catalog-types';
import styles from './guide.module.scss';

type Guide = NonNullable<ReturnType<typeof serviceGuide>>;
const mint = '#66f1cd';
const white = '#e6f4ff';
const blue = '#7bbcff';
const ink = '#0a3267';

function Diagram({ art }: { art: Guide['art'] }) {
  switch (art) {
    case 'height':
      return (
        <>
          <path d="M56 185H346M109 185V67L208 22L307 67V185M94 74L208 22L322 74M136 185V117H178V185M218 115H278V153H218ZM248 115V153M218 134H278" />
          <path d="M94 112L39 132V167L99 120M316 68L367 88V115L311 76" fill={mint} fillOpacity=".15" stroke="none" />
          <path d="M83 112L102 104L106 115L87 123ZM298 68L318 76L323 65L303 57Z" stroke={mint} fill={mint} />
          <path d="M74 122V184M335 76V184" strokeDasharray="4 5" stroke={mint} />
          <text x="54" y="95">
            2,5 м
          </text>
          <text x="342" y="51">
            4 м
          </text>
        </>
      );
    case 'filter':
      return (
        <>
          <rect x="57" y="26" width="270" height="76" rx="14" fill={ink} />
          <path d="M64 87H320M84 94H300M285 43H303" />
          <rect x="100" y="46" width="152" height="33" rx="4" stroke={mint} />
          {[...Array(12)].map((_, i) => (
            <path key={i} d={`M${111 + 12 * i} 47v31`} stroke={mint} strokeWidth="1.5" />
          ))}
          <path d="M104 62H250" stroke={mint} strokeWidth="1.5" />
          {[115, 192, 269].map((x) => (
            <path key={x} d={`M${x} 115q-2 23 -19 38m1 -13l-1 13 14 -1`} stroke={mint} />
          ))}
          <text x="192" y="187">
            Поток воздуха
          </text>
        </>
      );
    case 'span':
      return (
        <>
          <path d="M16 176H367M31 176V93H100V176M19 93L65 56L112 93M57 176V136H78V176M282 176V99H353V176M274 99L358 87M296 176V133H340V176M296 144H340M296 155H340" />
          <path d="M101 103Q193 138 282 106" stroke={mint} strokeWidth="5" />
          <path d="M101 85V41M282 86V41M101 51H150M234 51H282" strokeDasharray="4 5" />
          <text x="192" y="58">
            20 м
          </text>
        </>
      );
    case 'line':
      return (
        <>
          <rect x="25" y="76" width="74" height="43" rx="7" />
          <path d="M38 118v12h47v-12M45 95h26M82 95h3" />
          <path d="M99 100H165L174 85M210 114L220 100H282" stroke={mint} strokeWidth="5" />
          <path d="M183 91l18 18M201 91l-18 18" stroke="#ffb57d" strokeWidth="5" />
          <rect x="282" y="77" width="66" height="39" rx="9" />
          <path d="M348 85l20 -8v39l-20 -9M316 116v16h-25" />
          <text x="193" y="56">
            Потеря связи
          </text>
          <text x="69" y="165">
            Сеть
          </text>
          <text x="319" y="165">
            Камера
          </text>
        </>
      );
    case 'disk':
      return (
        <>
          <rect x="137" y="15" width="110" height="99" rx="11" />
          <circle cx="192" cy="62" r="36" />
          <circle cx="192" cy="62" r="9" stroke={mint} />
          <path d="M233 99l-22 -35 7 28Z" fill={mint} stroke={mint} />
          {Array.from({ length: 14 }, (_, i) => (
            <rect
              key={i}
              x={34 + i * 23}
              y="135"
              width="17"
              height="21"
              rx="3"
              stroke="none"
              fill={i === 13 ? white : mint}
            />
          ))}
          <text x="192" y="189">
            14 дней архива
          </text>
        </>
      );
    case 'channels':
      return (
        <>
          <rect x="24" y="34" width="336" height="109" rx="12" fill={ink} />
          {Array.from({ length: 16 }, (_, i) => (
            <g key={i} transform={`translate(${39 + (i % 8) * 39} ${51 + Math.floor(i / 8) * 42})`}>
              <path d="M0 0h30v20h-8v6H8v-6H0Z" fill={i < 4 ? mint : 'none'} stroke={i < 4 ? mint : blue} />
              <path d="M8 5v6M15 5v6M22 5v6" stroke={i < 4 ? ink : blue} />
            </g>
          ))}
          <text x="192" y="181">
            4 из 16 каналов заняты
          </text>
        </>
      );
    case 'timeline':
      return (
        <>
          <text x="192" y="40">
            Доставка до открытия
          </text>
          <rect x="42" y="79" width="300" height="41" rx="5" stroke="none" fill={blue} fillOpacity=".28" />
          <path d="M92 79H192V120H92Z" fill={mint} stroke="none" />
          <path d="M92 66v67M192 66v67M292 74v51" />
          <text x="92" y="163">
            07:00
          </text>
          <text x="192" y="163">
            09:00
          </text>
          <text x="292" y="163">
            11:00
          </text>
          <text x="142" y="106" style={{ fill: ink }}>
            2 ч
          </text>
        </>
      );
    case 'route':
      return (
        <>
          <rect x="20" y="36" width="100" height="39" rx="7" />
          <path d="M30 66H110M346 28V116M346 144V188M270 124H327V174H270Z" />
          <circle cx="299" cy="149" r="17" />
          <path d="M120 56H237Q247 56 247 66V149H269" stroke={mint} strokeWidth="6" />
          <text x="183" y="42">
            3 м
          </text>
          <text x="207" y="115">
            2 м
          </text>
          <text x="117" y="172">
            Всего 5 м
          </text>
        </>
      );
  }
}

function priceLine(art: Guide['art'], service: CatalogService) {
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
  const amount = priceLine(guide.art, service);
  return (
    <section className={styles.guide} aria-labelledby="guide-title">
      <div className={styles.drawing}>
        <svg
          viewBox="0 0 384 210"
          aria-hidden="true"
          fill="none"
          stroke={white}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          textAnchor="middle"
        >
          <Diagram art={guide.art} />
        </svg>
      </div>
      <div className={styles.body}>
        <h2 id="guide-title">{guide.heading}</h2>
        <p>{guide.note}</p>
        {amount && <strong>{amount}</strong>}
        <p>{guide.caption}</p>
        {showLink && (
          <a href={guide.link[0]}>
            {guide.link[1]} <span aria-hidden>↗</span>
          </a>
        )}
      </div>
    </section>
  );
}
