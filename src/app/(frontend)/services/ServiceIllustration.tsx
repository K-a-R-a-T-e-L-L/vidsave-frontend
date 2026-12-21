import type { ServiceBlock, Diagram, ServicePresentation } from '@/app/lib/catalog-types';
import FaqSchema from '@/app/components/FaqSchema';
import { diagramAssets } from './illustrations/assets';
import styles from './illustration.module.scss';

export function ServiceDiagram({ content }: { content: Diagram }) {
  const asset = diagramAssets.get(content.key);
  if (!asset || content.points.length !== asset.markers.length) return null;
  const zones = asset.markers.map((marker, i) => ({ ...marker, ...content.points[i] }));
  return (
    <section
      id={zones[0].beam ? 'camera-coverage' : 'service-guide'}
      className={styles.zones}
      aria-labelledby="camera-zone-title"
    >
      <div className={styles.heading}>
        <h2 id="camera-zone-title">{content.title}</h2>
        {content.hint && <p>{content.hint}</p>}
      </div>
      <div className={styles.scene}>
        <div className={styles.illustration} style={{ backgroundImage: 'url("' + asset.image + '")' }}>
          <svg viewBox="0 0 720 452" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="camera-beam" x2="0" y2="1">
                <stop stopColor="#e0ffef" stopOpacity=".84" />
                <stop offset="1" stopColor="#31ffcd" stopOpacity=".38" />
              </linearGradient>
            </defs>
            {zones.map((zone, i) => (
              <g key={i} data-zone={i}>
                {zone.beam ? (
                  <>
                    <path d={zone.beam} stroke="#fff" strokeWidth="5" strokeOpacity=".6" strokeLinejoin="round" />
                    <path
                      d={zone.beam}
                      fill="url(#camera-beam)"
                      stroke="#007567"
                      strokeWidth="2.5"
                      strokeDasharray="7 5"
                      strokeLinejoin="round"
                    />
                  </>
                ) : (
                  <g transform={'translate(' + zone.pin[2] + ' ' + zone.pin[3] + ')'}>
                    <circle r="33" fill="#33efba" fillOpacity=".42" stroke="#154d61" strokeWidth="5" />
                    <circle r="32" stroke="#8fffe3" strokeWidth="3" />
                    <circle r="8" fill="#04a588" stroke="white" strokeWidth="3" />
                  </g>
                )}
              </g>
            ))}
          </svg>
          {zones.map(({ pin }, i) => (
            <label
              htmlFor={'zone-' + i}
              data-pin={i}
              key={i}
              aria-hidden="true"
              style={{ left: (pin[0] / 720) * 100 + '%', top: (pin[1] / 452) * 100 + '%' }}
            >
              <span>{i + 1}</span>
            </label>
          ))}
        </div>
      </div>
      <div role="radiogroup" aria-labelledby="camera-zone-title" className={styles.options}>
        {zones.map(({ label }, i) => (
          <label key={i}>
            <input
              id={'zone-' + i}
              name="camera-zone"
              type="radio"
              value={i}
              defaultChecked={i === 0}
              aria-describedby={'zone-info-' + i}
            />
            <span aria-hidden="true">{i + 1}</span>
            {label}
          </label>
        ))}
      </div>
      <div className={styles.explanation} aria-live="polite">
        {zones.map(({ title, text }, i) => (
          <div id={'zone-info-' + i} data-zone={i} key={i}>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

const equipment = {
  video: (
    <>
      <path d="M54 36v16l13 6V46l7 3v22l-7-3v-4L47 55V36" fill="currentColor" fillOpacity=".16" />
      <path d="m9 28 40-20 23 11v19L32 58 9 47Z" fill="var(--site-surface)" />
      <path d="m9 28 23 11 40-20M32 39v19l40-20V19" fill="currentColor" fillOpacity=".18" />
      <ellipse cx="20" cy="43" rx="6" ry="8" transform="rotate(-30 20 43)" fill="currentColor" />
      <path d="m42 41 12-6" />
    </>
  ),
  air: (
    <>
      <rect x="4" y="12" width="72" height="36" rx="8" fill="currentColor" fillOpacity=".10" />
      <path d="M12 46v-9h56v9M55 22h12M15 22h6M26 54q0 11 -10 14M41 54v17M56 54q0 11 10 14" />
    </>
  ),
  rack: (
    <>
      <rect x="9" y="6" width="64" height="65" rx="6" fill="currentColor" fillOpacity=".1" />
      {[14, 32, 50].map((y) => (
        <g key={y} transform={'translate(16 ' + y + ')'}>
          <rect width="50" height="13" rx="2" />
          <path d="M5 6h4m6 0h4m17 0h9" />
        </g>
      ))}
    </>
  ),
  record: (
    <>
      <rect x="6" y="9" width="70" height="48" rx="6" fill="currentColor" fillOpacity=".1" />
      <path d="M41 58v10M25 68h32M34 22l20 11 -20 11Z" fill="currentColor" />
    </>
  ),
  electric: (
    <>
      <rect x="10" y="7" width="62" height="64" rx="12" fill="currentColor" fillOpacity=".1" />
      <circle cx="41" cy="39" r="23" />
      <path d="M32 39h1m16 0h1" strokeWidth="6" />
      <path d="M41 16v6m0 34v6" />
    </>
  ),
  wall: (
    <>
      <path d="M6 22h46l24 23H30Z" fill="currentColor" fillOpacity=".15" />
      <path d="M6 22v31l24 19h46V45M30 45v27M22 22V10h24v12" />
      <circle cx="52" cy="54" r="11" />
    </>
  ),
  cable: (
    <>
      <ellipse cx="32" cy="39" rx="25" ry="31" fill="currentColor" fillOpacity=".15" />
      <ellipse cx="32" cy="39" rx="10" ry="13" />
      <path d="M32 8h13a26 31 0 0 1 0 62H32M54 52h24M57 45h11M57 35h11M56 25h10" />
    </>
  ),
  network: (
    <>
      <rect x="7" y="46" width="68" height="20" rx="6" />
      <path d="M14 46V30m54 16V30M19 56h6m7 0h5M21 16q20 -17 40 0M28 24q13 -11 26 0M36 32q5 -5 10 0" />
    </>
  ),
  drive: (
    <>
      <rect x="15" y="5" width="52" height="68" rx="6" fill="currentColor" fillOpacity=".12" />
      <circle cx="41" cy="31" r="19" />
      <circle cx="41" cy="31" r="5" />
      <path d="M59 60 41 41M22 63h14" />
    </>
  ),
};
const checks = (
  <>
    <rect x="7" y="10" width="68" height="48" rx="6" fill="currentColor" fillOpacity=".1" />
    <path d="M16 38h10l7-15 12 23 7-14h14M42 59v10M26 69h32" />
  </>
);
export function ServiceSteps({ content }: { content: ServicePresentation }) {
  const kind = diagramAssets.get(content.diagram?.key ?? '')?.kind ?? 'wall';
  const icons = [
    <>
      <path d="M8 52 42 35l33 17-34 18Z" fill="currentColor" opacity=".14" />
      <path d="M9 33 42 16l32 17v21L41 71 9 54Z" fill="var(--site-surface)" />
      <path d="M9 33 41 50l33-17M41 50v21M9 33 42 16l32 17v21L41 71 9 54Z" />
      <path d="m22 27 32 17M29 43l20-10M25 42v19M55 43v20" opacity=".5" />
      <path d="M55 40C51 34 41 25 41 17a14 14 0 1 1 28 0c0 8-10 17-14 23Z" fill="currentColor" />
      <circle cx="55" cy="17" r="5" fill="var(--site-surface)" />
    </>,
    <>
      <rect x="14" y="12" width="46" height="58" rx="5" fill="currentColor" fillOpacity=".1" />
      <rect x="21" y="7" width="46" height="58" rx="5" fill="var(--site-surface)" />
      <path d="M30 19h27M30 29h14m9 0h4M30 38h9m14 0h4M30 47h12" />
      <circle cx="60" cy="56" r="15" fill="currentColor" />
      <path stroke="var(--site-surface)" strokeWidth="3" d="m53 56 5 5 9-10" />
    </>,
    equipment[kind],
    kind === 'video' || kind === 'record' || kind === 'network' ? (
      <>
        <rect x="13" y="7" width="37" height="64" rx="6" fill="currentColor" fillOpacity=".11" />
        <path d="M26 13h11M28 65h7" />
        <rect x="22" y="23" width="51" height="33" rx="5" fill="var(--site-surface)" />
        <path d="m43 32 12 7-12 7Z" fill="currentColor" />
        <path d="M29 50h37" opacity=".4" />
        <path d="M29 50h13" />
      </>
    ) : (
      checks
    ),
  ];
  return (
    <section className={styles.steps} aria-labelledby="camera-steps">
      <h2 id="camera-steps">{content.stepsTitle.trim() || 'Как мы работаем'}</h2>
      <ol>
        {content.stages.map(({ title, text }, i) => (
          <li key={i}>
            <svg
              viewBox="0 0 82 78"
              fill="none"
              stroke="currentColor"
              strokeLinejoin="round"
              strokeLinecap="round"
              strokeWidth="2.4"
              aria-hidden="true"
            >
              {icons[i] ?? checks}
            </svg>
            <div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function ServiceQuestions({ title, items }: { title?: string; items: ServiceBlock[] }) {
  const questions = items.map(({ title, text }) => ({ question: title, answer: text }));
  return (
    <section className={styles.questions} aria-labelledby="camera-faq">
      <h2 id="camera-faq">{title?.trim() || 'Вопросы и ответы'}</h2>
      <FaqSchema items={questions} />
      {questions.map(({ question, answer }, i) => (
        <details key={i} open={i === 0}>
          <summary>{question}</summary>
          <p>{answer}</p>
        </details>
      ))}
    </section>
  );
}
