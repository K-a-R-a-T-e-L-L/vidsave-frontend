'use client';

import { ActionIcon, Alert, Button, Group, Paper, Stack, Switch, Text, TextInput, Title } from '@mantine/core';
import { IconArrowDown, IconArrowUp, IconExternalLink } from '@tabler/icons-react';
import { useState } from 'react';
import { homeOrder } from '@/app/lib/home-order';
import { cmsRequest } from './cms-client';

const blocks = {
  projects: { title: 'Наши работы', limit: 3 },
  posts: { title: 'Советы по выбору и монтажу', limit: 3 },
  services: { title: 'Популярные услуги', limit: 8 },
};
type Kind = keyof typeof blocks;
type Card = { id: string; label: string; href: string; homeOrder?: number | null };
type Groups = Record<Kind, Card[]>;
type Selection = Record<Kind, string[]>;
const kinds = Object.keys(blocks) as Kind[];

function initial(groups: Groups): Selection {
  const pinned = (kind: Kind) =>
    homeOrder(groups[kind])
      .filter((item) => item.homeOrder)
      .slice(0, blocks[kind].limit)
      .map((item) => item.id);
  return { services: pinned('services'), projects: pinned('projects'), posts: pinned('posts') };
}

function Cards({
  kind,
  items,
  ids,
  onChange,
  disabled,
}: {
  kind: Kind;
  items: Card[];
  ids: string[];
  onChange: (ids: string[]) => void;
  disabled: boolean;
}) {
  const { title, limit } = blocks[kind];
  const [search, setSearch] = useState('');
  const available = items.filter((item) => !ids.includes(item.id));
  const selected = ids.flatMap((id) => items.find((item) => item.id === id) ?? []);
  const shown = [...selected, ...available].slice(0, limit);
  const move = (index: number, offset: number) => {
    const next = [...ids];
    next.splice(index + offset, 0, ...next.splice(index, 1));
    onChange(next);
  };
  return (
    <Paper component="section" withBorder radius="md" p="md" data-block={kind}>
      <Stack gap="sm">
        <Group justify="space-between">
          <Title order={2} size="h3">
            {title}
          </Title>
          <Text size="sm" c="dimmed">
            Закреплено {ids.length} из {limit}
          </Text>
        </Group>
        {items.length === 0 ? (
          <Text c="dimmed">Нет опубликованных материалов</Text>
        ) : (
          <>
            <Text size="sm" fw={600}>
              На главной после сохранения
            </Text>
            {shown.map((item, index) => (
              <Group key={item.id} gap="xs" wrap="nowrap" data-preview={item.id}>
                <Text size="sm" c="dimmed">
                  {index + 1}.
                </Text>
                <Text size="sm" style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
                  {item.label}
                </Text>
                {index < ids.length ? (
                  <>
                    <ActionIcon
                      variant="subtle"
                      aria-label={'Выше — ' + item.label}
                      disabled={disabled || !index}
                      onClick={() => move(index, -1)}
                    >
                      <IconArrowUp size={17} />
                    </ActionIcon>
                    <ActionIcon
                      variant="subtle"
                      aria-label={'Ниже — ' + item.label}
                      disabled={disabled || index === ids.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      <IconArrowDown size={17} />
                    </ActionIcon>
                  </>
                ) : (
                  <Text size="xs" c="dimmed">
                    Авто
                  </Text>
                )}
              </Group>
            ))}
            <Group justify="space-between">
              <TextInput
                aria-label={'Поиск — ' + title}
                placeholder="Поиск по названию"
                value={search}
                onChange={(e) => setSearch(e.currentTarget.value)}
                style={{ flex: '1 1 190px' }}
              />
              <Button variant="subtle" size="sm" disabled={!ids.length || disabled} onClick={() => onChange([])}>
                Снять закрепление со всех
              </Button>
            </Group>
            {ids.length === limit && (
              <Text size="sm" c="dimmed">
                Для замены сначала отключите одну из закреплённых карточек.
              </Text>
            )}
            <div style={{ maxHeight: 285, overflowY: 'auto', paddingRight: 6 }}>
              {[...selected, ...available]
                .filter((item) => item.label.toLowerCase().includes(search.trim().toLowerCase()))
                .map((item) => {
                  const checked = ids.includes(item.id);
                  return (
                    <Group
                      key={item.id}
                      wrap="nowrap"
                      gap="xs"
                      py={8}
                      style={{ borderTop: '1px solid var(--mantine-color-default-border)' }}
                    >
                      <Switch
                        style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}
                        label={item.label}
                        checked={checked}
                        disabled={disabled || (!checked && ids.length === limit)}
                        onChange={() => {
                          onChange(checked ? ids.filter((id) => id !== item.id) : [...ids, item.id]);
                          setSearch('');
                        }}
                      />
                      <ActionIcon
                        component="a"
                        variant="subtle"
                        href={item.href}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={'Открыть — ' + item.label}
                      >
                        <IconExternalLink size={16} />
                      </ActionIcon>
                    </Group>
                  );
                })}
            </div>
          </>
        )}
      </Stack>
    </Paper>
  );
}

export function HomeEditor({ groups }: { groups: Groups }) {
  const [saved, setSaved] = useState(() => initial(groups));
  const [draft, setDraft] = useState(saved);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const dirty = kinds.some((kind) => saved[kind].join() !== draft[kind].join());
  async function save() {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await cmsRequest('/api/admin/cms/home', 'PATCH', draft);
      setSaved(draft);
      setMessage('Подборка сохранена');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось сохранить подборку.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Stack className="admin-panel">
      <Group justify="space-between">
        <Title order={1}>Главная страница</Title>
        <Button component="a" href="/" target="_blank" variant="light">
          Открыть сайт
        </Button>
      </Group>
      <Text c="dimmed">
        Закрепите опубликованные карточки переключателями. Стрелками меняйте порядок. Свободные места заполняются
        автоматически. В каталоге, портфолио и блоге порядок останется прежним.
      </Text>
      {kinds.map((kind) => (
        <Cards
          key={kind}
          kind={kind}
          items={groups[kind]}
          ids={draft[kind]}
          onChange={(ids) => {
            setDraft({ ...draft, [kind]: ids });
            setMessage('');
            setError('');
          }}
          disabled={busy}
        />
      ))}
      <Paper withBorder p="sm" style={{ position: 'sticky', bottom: 8, zIndex: 2 }}>
        {error && (
          <Alert color="red" mb="xs">
            {error}
          </Alert>
        )}
        <Group justify="space-between" gap="xs">
          <Text size="sm" role="status" c={message ? 'teal' : 'dimmed'}>
            {message || (dirty ? 'Есть несохранённые изменения' : 'Изменений нет')}
          </Text>
          <Group gap="xs">
            <Button
              variant="subtle"
              disabled={!dirty || busy}
              onClick={() => {
                setDraft(saved);
                setError('');
              }}
            >
              Отменить
            </Button>
            <Button loading={busy} disabled={!dirty} onClick={save}>
              Сохранить подборку
            </Button>
          </Group>
        </Group>
      </Paper>
    </Stack>
  );
}
