'use client';

import Script from 'next/script';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef } from 'react';
import { useCms } from '../CmsContent';
import { GoogleAnalytics } from './GoogleAnalytics';
import { googleGoal } from './google';
import { kitAt, kitBySlug, type Kit } from '@/app/lib/kits';

type Metrika = ((...args: unknown[]) => void) & { a?: unknown[][]; l?: number };
declare global {
  interface Window {
    ym?: Metrika;
  }
}

// Queue events during lazy loading, including navigation before the script arrives.
function initialize(id: number, url: string, referrer: string) {
  if (!window.ym) {
    const queue: Metrika = (...args) => queue.a?.push(args);
    queue.a = [];
    queue.l = Date.now();
    window.ym = queue;
  }
  window.ym(id, 'init', {
    ssr: true,
    defer: true,
    webvisor: true,
    clickmap: true,
    accurateTrackBounce: true,
    trackLinks: true,
    ecommerce: false,
    disableYtm: true,
    referrer,
    url,
  });
}

function pageUrl(value: string) {
  if (!value) return '';
  const url = new URL(value);
  url.hash = '';
  url.searchParams.delete('search');
  return url.href;
}

type Goal =
  | 'kit_request'
  | 'lead_start'
  | 'lead_submit'
  | 'lead_success'
  | 'lead_error'
  | 'phone_click'
  | 'email_click'
  | 'telegram_click'
  | 'max_click'
  | 'vk_click'
  | 'avito_click'
  | 'request_click'
  | 'map_click'
  | 'route_click'
  | 'article_to_service';

function linkGoal(link: HTMLAnchorElement): Goal | undefined {
  if (link.protocol === 'tel:') return 'phone_click';
  if (link.protocol === 'mailto:') return 'email_click';
  const host = link.hostname.replace(/^www\./, '');
  if (link.protocol === 'tg:' || host === 't.me' || host === 'telegram.me') return 'telegram_click';
  if (host === 'max.ru') return 'max_click';
  if (host === 'vk.com' || host === 'vk.ru') return 'vk_click';
  if (host === 'avito.ru') return 'avito_click';
  if (host === '2gis.ru' && link.pathname.includes('/directions/')) return 'route_click';
  if (link.origin !== location.origin) return;
  if (/^#request(?:-|$)/.test(link.hash)) return 'request_click';
  if (link.hash === '#karta') return 'map_click';
  if (
    /^\/blog\/[^/]/.test(location.pathname) &&
    /^\/(services|videonablyudenie|kondicionery|elektromontazh)(\/|$)/.test(link.pathname)
  )
    return 'article_to_service';
}

export function reachGoal(id: string, goal: Goal, kit?: Kit['slug']) {
  googleGoal(goal, kit);
  if (!validCounter(id)) return;
  try {
    if (kit) window.ym?.(Number(id), 'reachGoal', goal, { kit_slug: kit });
    else window.ym?.(Number(id), 'reachGoal', goal);
  } catch {
    // Analytics must never change the outcome of a submitted lead.
  }
}

function validCounter(id: string) {
  return process.env.NODE_ENV === 'production' && /^[1-9]\d{0,11}$/.test(id);
}

function Navigation({ id }: { id: string }) {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const previous = useRef('');

  useEffect(() => {
    if (!validCounter(id)) return;
    const url = pageUrl(window.location.href);
    if (previous.current === url) return;
    const referer = previous.current || pageUrl(document.referrer);
    if (!previous.current) initialize(Number(id), url, referer);
    previous.current = url;
    window.ym?.(Number(id), 'hit', url, { referer, title: document.title });
    const kit = kitAt(pathname);
    if (kit) window.ym?.(Number(id), 'reachGoal', 'kit_view', { kit_slug: kit.slug });
  }, [id, pathname, query]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(link instanceof HTMLAnchorElement)) return;
      const goal = linkGoal(link);
      if (goal) reachGoal(id, goal);
      const kit = kitBySlug(link.dataset.kit);
      if (kit) reachGoal(id, 'kit_request', kit.slug);
    }
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [id]);

  return null;
}

export function YMCounter() {
  const { settings } = useCms();
  const id = settings.analyticsId;
  return (
    <>
      <Suspense fallback={null}>
        {process.env.NODE_ENV === 'production' && <Navigation key={id} id={id} />}
        <GoogleAnalytics />
      </Suspense>
      {validCounter(id) && (
        <>
          <Script src={`https://mc.yandex.ru/metrika/tag.js?id=${id}`} strategy="lazyOnload" />
          <noscript>
            <div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`https://mc.yandex.ru/watch/${id}`} style={{ position: 'absolute', left: '-9999px' }} alt="" />
            </div>
          </noscript>
        </>
      )}
    </>
  );
}
