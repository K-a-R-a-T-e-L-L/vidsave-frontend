import { siteConfig } from '@/app/lib/site';
import { kitAt, type Kit } from '@/app/lib/kits';

export const measurementId = 'G-G5YXEJ834X';
const preferenceKey = 'vidsave_ga4_v1';
const disableKey = `ga-disable-${measurementId}` as const;
const change = 'vidsave:ga-consent';
type Choice = 'granted' | 'denied';
let temporary: Choice | undefined;
let configured = false;

declare global {
  interface Window {
    dataLayer?: IArguments[];
    gtag?: (...args: unknown[]) => void;
    [disableKey]?: boolean;
  }
}

export function canTrackGoogle() {
  return process.env.NODE_ENV === 'production' && location.origin === siteConfig.url;
}

function isLocalPreview() {
  return process.env.NODE_ENV === 'development' && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
}

export function preference() {
  if (isLocalPreview()) return temporary ?? 'pending';
  if (!canTrackGoogle()) return null;
  if (temporary) return temporary;
  try {
    const saved = localStorage.getItem(preferenceKey);
    if (saved === 'granted' || saved === 'denied') return saved;
  } catch {
    // Storage may be blocked. Respect the choice for this document.
  }
  return 'pending';
}

function optOut() {
  window[disableKey] = true;
  for (const key of ['_ga', '_ga_' + measurementId.slice(2)]) {
    document.cookie = key + '=; Max-Age=0; Path=/; Secure; SameSite=Lax';
    document.cookie = key + '=; Max-Age=0; Path=/; Domain=' + location.hostname + '; Secure; SameSite=Lax';
  }
}

export function choose(value: Choice) {
  if (isLocalPreview()) {
    // Keep the preview interactive and reset it on a full reload.
    temporary = value;
    window.dispatchEvent(new Event(change));
    return;
  }
  if (!canTrackGoogle()) return;
  if (value === 'denied') optOut();
  try {
    localStorage.setItem(preferenceKey, value);
    temporary = undefined;
  } catch {
    temporary = value;
  }
  window.dispatchEvent(new Event(change));
}

export function subscribe(notify: () => void) {
  function sync() {
    if (configured && preference() !== 'granted') optOut();
    notify();
  }
  window.addEventListener(change, sync);
  window.addEventListener('storage', sync);
  window.addEventListener('pageshow', sync);
  return () => {
    window.removeEventListener(change, sync);
    window.removeEventListener('storage', sync);
    window.removeEventListener('pageshow', sync);
  };
}

// Keep campaign attribution and pagination, never pass arbitrary query fields or hashes.
export function googleUrl(value: string) {
  if (!value) return '';
  const url = new URL(value);
  if (url.origin !== location.origin) return url.origin + '/';
  const clean = new URL(url.href);
  clean.search = '';
  clean.hash = '';
  for (const [name, data] of url.searchParams) {
    if (name === 'page' && /^\d{1,5}$/.test(data)) clean.searchParams.set(name, data);
    if (
      /^utm_(source|medium|campaign|content|id)$/.test(name) &&
      /^[\p{L}\d_. -]{1,100}$/u.test(data) &&
      !/\d{10}/.test(data)
    )
      clean.searchParams.set(name, data);
  }
  return clean.href;
}

export function googleView(url: string, previous: string) {
  if (!canTrackGoogle() || preference() !== 'granted') return;
  try {
    window[disableKey] = false;
    const page = { page_location: url, page_referrer: previous };
    if (!configured) {
      window.dataLayer ??= [];
      window.gtag ??= function () {
        // gtag.js consumes the native arguments object.
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer?.push(arguments);
      };
      window.gtag('js', new Date());
      window.gtag('set', page);
      window.gtag('config', measurementId, {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      });
      configured = true;
    } else window.gtag?.('set', page);
    window.gtag?.('event', 'page_view', { ...page, send_to: measurementId });
    const kit = kitAt(new URL(url).pathname);
    if (kit) googleGoal('kit_view', kit.slug);
  } catch {
    // A blocked tag must not break navigation.
  }
}

export function googleGoal(goal: string, kit?: Kit['slug']) {
  if (!configured || preference() !== 'granted') return;
  try {
    window.gtag?.('event', goal === 'lead_success' ? 'generate_lead' : goal, {
      send_to: measurementId,
      page_location: googleUrl(location.href),
      ...(kit && { kit_slug: kit }),
    });
  } catch {
    // Keep form handling and Metrica independent of the Google tag.
  }
}
