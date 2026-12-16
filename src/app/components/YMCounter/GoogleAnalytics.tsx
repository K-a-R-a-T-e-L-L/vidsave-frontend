'use client';

import Link from 'next/link';
import Script from 'next/script';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { canTrackGoogle, choose, googleUrl, googleView, measurementId, preference, subscribe } from './google';
import styles from './consent.module.scss';

const serverChoice = () => null;

function PageViews() {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const previous = useRef('');
  useEffect(() => {
    const url = googleUrl(location.href);
    if (previous.current === url) return;
    googleView(url, previous.current || googleUrl(document.referrer));
    previous.current = url;
  }, [pathname, query]);
  return <Script src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`} strategy="lazyOnload" />;
}

export function GoogleAnalytics() {
  const choice = useSyncExternalStore(subscribe, preference, serverChoice);
  const pathname = usePathname();
  if (choice === 'granted' && canTrackGoogle()) return <PageViews />;
  if (choice !== 'pending' || pathname === '/privacy') return null;
  return (
    <aside className={styles.notice} data-preview={!canTrackGoogle()} aria-label="Файлы cookie">
      <p id="cookie-notice">
        С вашего согласия мы используем файлы cookie для статистики. <Link href="/privacy#analytics">Настройки</Link>
      </p>
      <button type="button" aria-describedby="cookie-notice" onClick={() => choose('granted')}>
        Хорошо
      </button>
    </aside>
  );
}

function Choices() {
  return (
    <div className={styles.actions}>
      <button type="button" onClick={() => choose('denied')}>
        Отказаться
      </button>
      <button type="button" onClick={() => choose('granted')}>
        Разрешить
      </button>
    </div>
  );
}

export function GoogleSettings() {
  const choice = useSyncExternalStore(subscribe, preference, serverChoice);
  if (!choice) return null;
  return (
    <section id="analytics" className={styles.settings}>
      <h2>Настройки Google Analytics</h2>
      <p role="status">
        {canTrackGoogle()
          ? choice === 'granted'
            ? 'Статистика включена.'
            : 'Статистика отключена.'
          : 'Предпросмотр. Статистика не отправляется. При обновлении страницы выбор сбросится.'}
      </p>
      {choice === 'pending' ? (
        <Choices />
      ) : (
        <div className={styles.actions}>
          <button type="button" onClick={() => choose(choice === 'granted' ? 'denied' : 'granted')}>
            {choice === 'granted' ? 'Отозвать согласие' : 'Разрешить Google Analytics'}
          </button>
        </div>
      )}
    </section>
  );
}
