'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  IconArrowUpRight,
  IconSearch,
  IconVideo,
  IconX,
  IconListTree,
  IconTools,
  IconPhoto,
  IconBook,
  IconMapPin,
  IconFiles,
} from '@tabler/icons-react';
import styles from './directory.module.scss';

const icons = {
  main: IconListTree,
  catalog: IconTools,
  kits: IconVideo,
  projects: IconPhoto,
  articles: IconBook,
  cities: IconMapPin,
  documents: IconFiles,
};
export type Group = { title?: string; href?: string; links: { href: string; label: string }[] };
export type Section = { id: keyof typeof icons; title: string; href?: string; groups: Group[] };
const normalize = (s: string) =>
  s
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replace(/[^а-яa-z0-9]+/g, ' ')
    .trim();

export default function Directory({ sections }: { sections: Section[] }) {
  const [query, setQuery] = useState('');
  const terms = normalize(query).split(' ').filter(Boolean);
  const visible = terms.length
    ? sections
        .map((section) => ({
          ...section,
          groups: section.groups
            .map((group) => ({
              ...group,
              links: group.links.filter((link) => {
                const text = normalize([section.title, group.title, link.label].join(' '));
                return terms.every((term) => text.includes(term));
              }),
            }))
            .filter((group) => group.links.length),
        }))
        .filter((section) => section.groups.length)
    : sections;
  return (
    <div className={styles.directory} id="directory">
      <header className={styles.heading}>
        <h1>Карта сайта</h1>
        <label className={styles.search}>
          <IconSearch size={21} aria-hidden />
          <input
            type="search"
            className="ym-disable-keys"
            aria-label="Поиск по карте сайта"
            placeholder="Услуга, статья или город"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setQuery('');
            }}
          />
        </label>
      </header>
      <div role="status" className={styles.status}>
        {terms.length > 0 &&
          (visible.length
            ? 'Найдено ссылок — ' + visible.flatMap((s) => s.groups).reduce((n, g) => n + g.links.length, 0)
            : 'Ничего не нашли. Попробуйте другое слово.')}
        {query && (
          <button type="button" onClick={() => setQuery('')}>
            <IconX size={16} aria-hidden />
            Сбросить поиск
          </button>
        )}
      </div>
      {visible.length > 0 && (
        <div className={styles.body}>
          <nav aria-label="Разделы карты сайта" className={styles.nav}>
            {visible.map(({ title, id }) => {
              const Icon = icons[id];
              return (
                <a key={id} href={'#' + id}>
                  <Icon size={20} aria-hidden />
                  {title}
                </a>
              );
            })}
          </nav>
          <div className={styles.sections}>
            {visible.map(({ id, title, href, groups }) => (
              <section key={id} id={id}>
                <h2>
                  {href ? (
                    <Link href={href}>
                      {title}
                      <IconArrowUpRight size={23} aria-hidden />
                    </Link>
                  ) : (
                    title
                  )}
                </h2>
                <div className={styles.groups}>
                  {groups.map((group) => (
                    <div key={group.href ?? group.links[0]?.href}>
                      {group.title && (
                        <h3>
                          {group.href ? (
                            <Link href={group.href} prefetch={false}>
                              {group.title}
                              <IconArrowUpRight size={17} aria-hidden />
                            </Link>
                          ) : (
                            group.title
                          )}
                        </h3>
                      )}
                      <ul className={group.title ? styles.branch : styles.plain}>
                        {group.links.map((link) => (
                          <li key={link.href}>
                            <Link prefetch={false} href={link.href}>
                              {link.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
                <a href="#directory" className={styles.up} aria-label={'К началу карты из раздела «' + title + '»'}>
                  Наверх ↑
                </a>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
