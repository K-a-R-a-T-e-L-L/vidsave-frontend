'use client';
import type { CityBrief, ServiceExample } from '@/app/lib/cms-types';
import { serviceCities } from '@/app/lib/service-area';
import {
  Alert,
  Select,
  Switch,
  NumberInput,
  Button,
  Group,
  MultiSelect,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from '@mantine/core';
import { useEffect, useState } from 'react';
import { DiagramEditor, GuideEditor, emptyView } from './service-presentation';
import type { ServicePresentation, ServicePage, ServiceBlock } from '@/app/lib/catalog-types';
import { cmsRequest } from './cms-client';

const empty: ServicePage = {
  scope: '',
  steps: '',
  sections: [],
  faq: [],
  relatedIds: [],
  postIds: [],
  ctaLabel: '',
  ctaText: '',
};
type Choice = { value: string; label: string; unit?: string };
type RecordItem = { id: string; title?: string; name?: string; unitLabel?: string; status: string };

async function choices(path: string) {
  const result: Choice[] = [];
  for (let page = 1; ; page++) {
    const { items, total } = await cmsRequest<{ items: RecordItem[]; total: number }>(path + '?limit=50&page=' + page);
    for (const item of items)
      result.push({
        value: item.id,
        unit: item.unitLabel,
        label:
          (item.name || item.title || item.id) +
          (item.status === 'published' ? '' : item.status === 'draft' ? ' · черновик' : ' · скрыто'),
      });
    if (!items.length || result.length >= total || items.length < 50) return result;
  }
}

function Blocks({
  faq = false,
  stages = false,
  items,
  onChange,
}: {
  faq?: boolean;
  stages?: boolean;
  items: ServiceBlock[];
  onChange: (rows: ServiceBlock[]) => void;
}) {
  const move = (i: number, step: number) => {
    const rows = [...items];
    rows.splice(i + step, 0, ...rows.splice(i, 1));
    onChange(rows);
  };
  return (
    <Stack gap="sm">
      <Title order={3} id={stages ? 'editor-stages' : faq ? 'editor-faq' : 'editor-text'} tabIndex={-1}>
        {stages ? 'Этапы работы' : faq ? 'Вопросы и ответы' : 'Текстовые блоки'}
      </Title>
      {items.map((row, i) => {
        const edit = (changes: Partial<ServiceBlock>) =>
          onChange(items.map((item, index) => (index === i ? { ...item, ...changes } : item)));
        return (
          <Stack
            gap="xs"
            key={i}
            p="sm"
            style={{ border: '1px solid var(--mantine-color-default-border)', borderRadius: 12 }}
          >
            <TextInput
              required
              maxLength={160}
              pattern={'.*\\S.*'}
              label={(stages ? 'Этап ' : faq ? 'Вопрос ' : 'Заголовок ') + (i + 1)}
              value={row.title}
              onChange={(e) => edit({ title: e.currentTarget.value })}
            />
            <Textarea
              required
              autosize
              minRows={3}
              maxRows={12}
              maxLength={3000}
              label={stages ? 'Описание этапа' : faq ? 'Ответ' : 'Текст'}
              value={row.text}
              onChange={(e) => edit({ text: e.currentTarget.value })}
            />
            <Group gap="xs">
              <Button type="button" size="xs" variant="light" disabled={!i} onClick={() => move(i, -1)}>
                Выше
              </Button>
              <Button
                type="button"
                size="xs"
                variant="light"
                disabled={i === items.length - 1}
                onClick={() => move(i, 1)}
              >
                Ниже
              </Button>
              <Button
                type="button"
                size="xs"
                variant="subtle"
                color="red"
                onClick={() => {
                  if (
                    (!row.title && !row.text) ||
                    window.confirm('Удалить блок из формы? Изменение вступит в силу после сохранения.')
                  )
                    onChange(items.filter((_, j) => j !== i));
                }}
              >
                Удалить
              </Button>
            </Group>
          </Stack>
        );
      })}
      <Button
        type="button"
        variant="light"
        disabled={items.length >= 8}
        onClick={() => onChange([...items, { title: '', text: '' }])}
      >
        {stages ? 'Добавить этап' : faq ? 'Добавить вопрос' : 'Добавить блок'}
      </Button>
    </Stack>
  );
}

function useChoices(id?: string) {
  const [options, setOptions] = useState<{ services: Choice[]; posts: Choice[] }>();
  const [error, setError] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.all([choices('/api/admin/services'), choices('/api/admin/cms/posts')])
      .then(([services, posts]) => {
        if (active) setOptions({ services: services.filter((x) => x.value !== id), posts });
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [id, attempt]);
  return {
    options,
    error,
    reload: () => {
      setError(false);
      retry((n) => n + 1);
    },
  };
}

export function ServiceContent({
  id,
  value,
  onChange,
}: {
  id?: string;
  value?: ServicePage | null;
  onChange: (value: ServicePage) => void;
}) {
  const content = value ?? empty;
  const view = content.presentation ?? emptyView;
  const update = (patch: Partial<ServicePresentation>) => change({ presentation: { ...view, ...patch } });
  const change = (patch: Partial<ServicePage>) => onChange({ ...content, ...patch });
  const { options, error, reload } = useChoices(id);
  function select(key: 'relatedIds' | 'postIds', label: string, items: Choice[]) {
    const values = content[key];
    const missing = values.filter((x) => !items.some((t) => t.value === x));
    return (
      <MultiSelect
        searchable
        clearable
        maxValues={6}
        label={label}
        placeholder="Поиск по названию"
        data={[...items, ...missing.map((value) => ({ value, label: 'Удалено · уберите связь' }))]}
        value={values}
        onChange={(v) => change({ [key]: v })}
        error={missing.length ? 'Уберите удалённые записи перед сохранением' : undefined}
        nothingFoundMessage="Нет совпадений"
      />
    );
  }
  return (
    <Stack gap="lg">
      <Title order={2} id="editor-scope" tabIndex={-1}>
        Страница услуги
      </Title>
      <Text size="sm" c="dimmed">
        Если заголовок и вводный текст пусты, сайт покажет название и описание услуги.
      </Text>
      <TextInput
        label="Заголовок страницы (H1)"
        maxLength={255}
        value={view.heading}
        onChange={(e) => update({ heading: e.currentTarget.value })}
      />
      <Textarea
        label="Вводный текст страницы"
        maxLength={2000}
        autosize
        minRows={2}
        value={view.intro}
        onChange={(e) => update({ intro: e.currentTarget.value })}
      />
      <TextInput
        label="Краткое описание для автоматического сниппета"
        description="Используется, если не заполнено описание в разделе «Вид в поиске»."
        maxLength={350}
        value={view.snippet}
        onChange={(e) => update({ snippet: e.currentTarget.value })}
      />
      <TextInput
        label="Заголовок состава работ"
        maxLength={160}
        value={view.scopeTitle}
        onChange={(e) => update({ scopeTitle: e.currentTarget.value })}
      />
      <Textarea
        autosize
        minRows={3}
        maxLength={1600}
        label="Состав работ"
        description="Каждая строка станет отдельным пунктом."
        value={content.scope}
        onChange={(e) => change({ scope: e.currentTarget.value })}
      />
      <TextInput
        label="Заголовок условий расчёта"
        maxLength={160}
        value={view.detailsTitle}
        onChange={(e) => update({ detailsTitle: e.currentTarget.value })}
      />
      <DiagramEditor value={view.diagram} onChange={(diagram) => update({ diagram })} />
      <GuideEditor value={view.guide} onChange={(guide) => update({ guide })} />
      <TextInput
        label="Заголовок этапов"
        maxLength={160}
        value={view.stepsTitle}
        onChange={(e) => update({ stepsTitle: e.currentTarget.value })}
      />
      <Blocks stages items={view.stages} onChange={(stages) => update({ stages })} />
      {!view.stages.length && (
        <Textarea
          autosize
          minRows={2}
          maxLength={1400}
          label="Этапы работы"
          description="По одному на строке. Оставьте пустым для общих этапов."
          value={content.steps}
          onChange={(e) => change({ steps: e.currentTarget.value })}
        />
      )}
      <Blocks items={content.sections} onChange={(sections) => change({ sections })} />
      <TextInput
        label="Заголовок вопросов"
        maxLength={160}
        value={view.faqTitle}
        onChange={(e) => update({ faqTitle: e.currentTarget.value })}
      />
      <Blocks faq items={content.faq} onChange={(faq) => change({ faq })} />
      <Title order={3} id="editor-links" tabIndex={-1}>
        Связанные материалы
      </Title>
      <Text size="sm" c="dimmed">
        Выберите до шести записей в каждом списке в порядке показа. Черновики появятся после публикации. Работы из
        портфолио привязываются в редакторе проекта.
      </Text>
      {options ? (
        <>
          {select('relatedIds', 'Другие услуги', options.services)}
          {select('postIds', 'Статьи блога', options.posts)}
        </>
      ) : error ? (
        <Alert color="red">
          Не удалось получить списки. Выбранные связи сохранятся.{' '}
          <Button type="button" variant="subtle" onClick={reload}>
            Повторить
          </Button>
        </Alert>
      ) : (
        <Text>Загружаем списки…</Text>
      )}
      <Title order={3} id="editor-cta" tabIndex={-1}>
        Заявка
      </Title>
      <TextInput
        label="Заголовок заявки"
        maxLength={160}
        value={view.action}
        onChange={(e) => update({ action: e.currentTarget.value })}
      />
      <TextInput
        label="Текст кнопки для этой услуги"
        maxLength={50}
        value={content.ctaLabel}
        onChange={(e) => change({ ctaLabel: e.currentTarget.value })}
      />
      <Textarea
        label="Подсказка перед заявкой"
        description="Объясните, с чего начнётся разговор с мастером."
        value={content.ctaText}
        maxLength={500}
        onChange={(e) => change({ ctaText: e.currentTarget.value })}
      />
    </Stack>
  );
}

export function CatalogSettings({
  form,
  set,
}: {
  form: Record<string, unknown>;
  set: (key: string, value: unknown) => void;
}) {
  return (
    <Stack gap="sm">
      <Title order={2} id="editor-terms" tabIndex={-1}>
        Условия работы
      </Title>
      <Text size="sm" c="dimmed">
        Общие для главной страницы и услуг. Чтобы скрыть условие, очистите его поле.
      </Text>
      <Textarea
        label="Гарантия на работы"
        autosize
        minRows={1}
        maxLength={180}
        value={String(form.workWarranty ?? '')}
        onChange={(e) => set('workWarranty', e.currentTarget.value)}
      />
      <Textarea
        label="Выезд и замер"
        autosize
        minRows={1}
        maxLength={420}
        value={String(form.workVisit ?? '')}
        onChange={(e) => set('workVisit', e.currentTarget.value)}
      />
      <Textarea
        label="Договор и оплата"
        autosize
        minRows={1}
        maxLength={320}
        value={String(form.workContract ?? '')}
        onChange={(e) => set('workContract', e.currentTarget.value)}
      />
      <Title order={2} id="editor-catalog" tabIndex={-1}>
        Каталог услуг
      </Title>
      <Textarea
        label="Введение в каталог"
        autosize
        minRows={1}
        maxLength={520}
        value={String(form.catalogIntro ?? '')}
        onChange={(e) => set('catalogIntro', e.currentTarget.value)}
      />
      <Textarea
        label="Заголовок под каталогом"
        autosize
        minRows={1}
        maxLength={140}
        value={String(form.catalogHeading ?? '')}
        onChange={(e) => set('catalogHeading', e.currentTarget.value)}
      />
      <Textarea
        label="Текст под каталогом"
        autosize
        minRows={4}
        maxLength={3000}
        value={String(form.catalogText ?? '')}
        onChange={(e) => set('catalogText', e.currentTarget.value)}
      />
      <Textarea
        label="Подпись кнопки заявки"
        autosize
        minRows={1}
        maxLength={50}
        value={String(form.catalogCta ?? '')}
        onChange={(e) => set('catalogCta', e.currentTarget.value)}
      />
      <Textarea
        label="Этапы по умолчанию, по одному на строке"
        autosize
        minRows={4}
        maxLength={1400}
        value={String(form.catalogSteps ?? '')}
        onChange={(e) => set('catalogSteps', e.currentTarget.value)}
      />
      <Textarea
        label="Заголовок каталога в поиске"
        autosize
        minRows={1}
        maxLength={180}
        value={String(form.catalogSeoTitle ?? '')}
        onChange={(e) => set('catalogSeoTitle', e.currentTarget.value)}
      />
      <Textarea
        label="Описание каталога в поиске"
        autosize
        minRows={1}
        maxLength={350}
        value={String(form.catalogSeoDescription ?? '')}
        onChange={(e) => set('catalogSeoDescription', e.currentTarget.value)}
      />
      <GuideSettings
        briefs={(form.cityBriefs ?? []) as CityBrief[]}
        examples={(form.serviceExamples ?? []) as ServiceExample[]}
        set={set}
      />
    </Stack>
  );
}

const directions = [
  { value: 'surveillance', label: 'Видеонаблюдение' },
  { value: 'climate', label: 'Кондиционеры' },
  { value: 'electrical', label: 'Электромонтаж' },
];
function GuideSettings({
  briefs,
  examples,
  set,
}: {
  briefs: CityBrief[];
  examples: ServiceExample[];
  set: (key: string, value: unknown) => void;
}) {
  const { options, error, reload } = useChoices();
  const [city, selectCity] = useState<string>(serviceCities[0].slug);
  const [direction, selectDirection] = useState<ServiceExample['direction']>('surveillance');
  const brief = briefs.find((item) => item.city === city) ?? { city, title: '', advice: '', postId: null };
  const example = examples.find((item) => item.direction === direction) ?? {
    direction,
    title: '',
    intro: '',
    note: '',
    sum: false,
    rows: Array.from({ length: 2 }, () => ({ id: null, quantity: 1, unit: '' })),
  };
  function changeBrief(patch: Partial<CityBrief>) {
    set('cityBriefs', [...briefs.filter((x) => x.city !== city), { ...brief, ...patch }]);
  }
  function change(patch: Partial<ServiceExample>) {
    set('serviceExamples', [...examples.filter((x) => x.direction !== direction), { ...example, ...patch }]);
  }
  function changeRow(i: number, patch: Partial<ServiceExample['rows'][number]>) {
    change({ rows: example.rows.map((row, j) => (i === j ? { ...row, ...patch } : row)) });
  }
  return (
    <>
      <Title order={2} id="editor-example" tabIndex={-1}>
        Примеры расчёта
      </Title>
      <Text size="sm" c="dimmed">
        Выберите две разные услуги из нужного направления. Сайт возьмёт цены из прайса. Если очистить заголовок или
        скрыть одну из услуг, пример исчезнет.
      </Text>
      {error && (
        <Alert color="red">
          Не удалось загрузить списки услуг и статей.{' '}
          <Button type="button" onClick={reload}>
            Повторить
          </Button>
        </Alert>
      )}
      <Select
        label="Направление"
        allowDeselect={false}
        data={directions}
        value={direction}
        onChange={(v) => {
          if (v) selectDirection(v as ServiceExample['direction']);
        }}
      />
      <TextInput
        label="Заголовок примера"
        maxLength={160}
        value={example.title}
        onChange={(e) => change({ title: e.currentTarget.value })}
      />
      <Textarea
        autosize
        maxLength={1000}
        label="Описание задачи"
        value={example.intro}
        onChange={(e) => change({ intro: e.currentTarget.value })}
      />
      <Switch
        label="Считать общую стоимость по минимальным ставкам"
        description="Если выключить, посетитель увидит сравнение двух вариантов."
        checked={example.sum}
        onChange={(e) => change({ sum: e.currentTarget.checked })}
      />
      {example.rows.map((row, i) => {
        const item = options?.services.find((s) => s.value === row.id);
        return (
          <Group key={direction + i} align="start">
            <Select
              label={'Услуга ' + (i + 1)}
              searchable
              clearable
              disabled={!options}
              style={{ flex: '1 1 220px', minWidth: 0 }}
              value={row.id}
              data={options?.services.filter((s) => s.value !== example.rows[1 - i].id) ?? []}
              onChange={(id) => changeRow(i, { id, unit: options?.services.find((s) => s.value === id)?.unit ?? '' })}
              error={
                options && row.id && !item
                  ? 'Выберите услугу заново'
                  : example.sum && item && row.unit !== (item.unit ?? '')
                    ? 'Единица изменилась. Выберите услугу заново.'
                    : undefined
              }
            />
            {example.sum && (
              <NumberInput
                label={row.unit ? 'Количество, ' + row.unit : 'Количество'}
                allowDecimal={false}
                min={1}
                max={10000}
                value={row.quantity}
                onChange={(n) => changeRow(i, { quantity: typeof n === 'number' ? n : 1 })}
              />
            )}
          </Group>
        );
      })}
      <Textarea
        autosize
        maxLength={1000}
        label="Пояснение под ценами"
        value={example.note}
        onChange={(e) => change({ note: e.currentTarget.value })}
      />
      <Title order={2} id="editor-city" tabIndex={-1}>
        Города выезда
      </Title>
      <Text size="sm" c="dimmed">
        Можно заполнить несколько городов и сохранить изменения одной кнопкой. Ссылка на статью появится после её
        публикации.
      </Text>
      <Select
        label="Город"
        allowDeselect={false}
        searchable
        data={serviceCities.map((c) => ({ value: c.slug, label: c.name }))}
        value={city}
        onChange={(v) => {
          if (v) selectCity(v);
        }}
      />
      <TextInput
        label="Заголовок блока о выезде"
        maxLength={160}
        value={brief.title}
        onChange={(e) => changeBrief({ title: e.currentTarget.value })}
      />
      <Textarea
        label="Что подготовить к выезду"
        autosize
        minRows={3}
        maxLength={1400}
        value={brief.advice}
        onChange={(e) => changeBrief({ advice: e.currentTarget.value })}
      />
      <Select
        label="Статья для города"
        searchable
        clearable
        disabled={!options}
        data={options?.posts ?? []}
        value={brief.postId}
        onChange={(postId) => changeBrief({ postId })}
      />
    </>
  );
}
