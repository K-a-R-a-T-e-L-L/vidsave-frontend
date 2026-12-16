import { IconMail, IconMapPin, IconPhone } from '@tabler/icons-react';
import Image from 'next/image';
import Link from 'next/link';
import { useContactData } from '../CmsContent';
import styles from './styles.module.scss';

type Placement = 'strip' | 'drawer' | 'footer';

export default function ContactLinks({ placement, onNavigate }: { placement: Placement; onNavigate?: () => void }) {
  const { settings, contactData } = useContactData();
  const channels = [
    { id: 'telegram', name: 'Telegram', url: settings.telegram },
    { id: 'max', name: 'MAX', url: settings.maxUrl },
    { id: 'vk', name: 'ВКонтакте', url: settings.vk },
    { id: 'avito', name: 'Авито', url: settings.avito },
  ];
  return (
    <div className={`${styles.links} ${styles[placement]}`}>
      {placement !== 'strip' && (
        <a className={styles.primary} href={contactData.phoneHref} onClick={onNavigate}>
          <IconPhone size={18} aria-hidden="true" />
          {contactData.phoneLabel}
        </a>
      )}
      {contactData.additionalPhone && contactData.additionalPhoneHref !== contactData.phoneHref && (
        <a className={styles.additional} href={contactData.additionalPhoneHref} onClick={onNavigate}>
          <IconPhone size={16} aria-hidden="true" />
          {contactData.additionalPhone}
        </a>
      )}
      {settings.email && (
        <a className={styles.email} href={'mailto:' + settings.email} onClick={onNavigate}>
          <IconMail size={17} aria-hidden="true" />
          <span>{settings.email}</span>
        </a>
      )}
      {contactData.addressLabel && (
        <Link className={styles.address} href="/contacts#karta" onClick={onNavigate}>
          <IconMapPin size={17} aria-hidden="true" />
          <span>{contactData.addressLabel}</span>
        </Link>
      )}
      <div className={styles.social}>
        {channels.map(({ id, name, url }) => {
          const icon = <Image src={`/images/contact-methods/${id}.svg`} width={30} height={30} alt="" unoptimized />;
          if (!url) {
            if (id !== 'max') return null;
            const label = 'MAX · ' + contactData.maxPhone;
            return (
              <span key={id} role="img" title={label} aria-label={label}>
                {icon}
              </span>
            );
          }
          return (
            <a key={id} href={url} target="_blank" rel="noopener noreferrer" title={name} aria-label={name}>
              {icon}
            </a>
          );
        })}
      </div>
    </div>
  );
}
