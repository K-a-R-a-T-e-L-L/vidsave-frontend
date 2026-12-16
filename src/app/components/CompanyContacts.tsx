import Image from 'next/image';
import Link from 'next/link';
import { IconPhone, IconMail, IconMapPin, IconWorld } from '@tabler/icons-react';
import { getCmsBootstrap } from '@/app/lib/cms';
import { contactValues } from '@/app/lib/site-contact';
import { siteConfig } from '@/app/lib/site';
import s from './company-contacts.module.scss';

export default async function CompanyContacts({ compact = false }: { compact?: boolean }) {
  const { settings } = await getCmsBootstrap();
  const { contactData: c } = contactValues(settings);
  const channels = [
    { id: 'telegram', label: 'Telegram', url: settings.telegram },
    { id: 'max', label: 'MAX', url: settings.maxUrl },
    ...(compact
      ? []
      : [
          { id: 'vk', label: 'ВКонтакте', url: settings.vk },
          { id: 'avito', label: 'Авито', url: settings.avito },
        ]),
  ];
  return (
    <div className={compact ? s.compact : s.contacts}>
      {!compact && (
        <div>
          <h3>Официальный сайт и адрес</h3>
          <a href={siteConfig.url}>
            <IconWorld size={20} /> {new URL(siteConfig.url).hostname}
          </a>
          {c.addressLabel && (
            <Link href="/contacts#karta">
              <IconMapPin size={20} />
              {c.addressLabel}
            </Link>
          )}
        </div>
      )}
      <div>
        {!compact && <h3>Телефоны и почта</h3>}
        <a href={c.phoneHref}>
          <IconPhone size={19} />
          {c.phoneLabel}
        </a>
        {!compact && c.additionalPhone && c.additionalPhoneHref !== c.phoneHref && (
          <a href={c.additionalPhoneHref}>
            <IconPhone size={19} />
            {c.additionalPhone}
          </a>
        )}
        {!compact && settings.email && (
          <a href={'mailto:' + settings.email}>
            <IconMail size={19} />
            {settings.email}
          </a>
        )}
      </div>
      <div>
        {!compact && <h3>Написать компании</h3>}
        <div className={s.channels}>
          {channels.map(({ id, label, url }) => {
            const icon = (
              <Image src={'/images/contact-methods/' + id + '.svg'} width={23} height={23} alt="" unoptimized />
            );
            return url ? (
              <a key={id} href={url} target="_blank" rel="noopener noreferrer">
                {icon}
                {label}
              </a>
            ) : id === 'max' ? (
              <span key={id}>
                {icon}MAX · {c.maxPhone}
              </span>
            ) : null;
          })}
        </div>
      </div>
    </div>
  );
}
