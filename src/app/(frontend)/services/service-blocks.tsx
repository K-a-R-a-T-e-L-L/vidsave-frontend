import Link from 'next/link';
import { IconArrowUpRight, IconPhone, IconShieldCheck, IconMapPin, IconFileText } from '@tabler/icons-react';
import { phoneHref } from '@/app/lib/site-contact';
import type { Settings } from '@/app/lib/cms-types';
import styles from './services.module.scss';
export function Actions({ phone, label }: { phone: string; label?: string }) {
  return (
    <div className={styles.actions}>
      <Link href="#request">
        {label?.trim() || 'Оставить заявку'} <IconArrowUpRight size={18} aria-hidden />
      </Link>
      {phone && (
        <a href={phoneHref(phone)}>
          <IconPhone size={18} aria-hidden />
          {phone}
        </a>
      )}
    </div>
  );
}
export function Terms({ settings }: { settings: Settings }) {
  const rows = [
    { Icon: IconShieldCheck, text: settings.workWarranty },
    { Icon: IconFileText, text: settings.workContract },
    { Icon: IconMapPin, text: settings.workVisit },
  ].filter(({ text }) => text?.trim());
  return rows.length ? (
    <ul className={styles.terms}>
      {rows.map(({ Icon, text }, i) => (
        <li key={i}>
          <Icon size={26} aria-hidden />
          {text}
        </li>
      ))}
    </ul>
  ) : null;
}
export function WorkSteps({ steps }: { steps?: string }) {
  const lines = steps?.split('\n').filter((x) => x.trim());
  return lines?.length ? (
    <section className={styles.steps}>
      <h2>Как мы работаем</h2>
      <ol>
        {lines.map((item, i) => (
          <li key={i}>
            <span aria-hidden>{String(i + 1).padStart(2, '0')}</span>
            {item}
          </li>
        ))}
      </ol>
    </section>
  ) : null;
}
