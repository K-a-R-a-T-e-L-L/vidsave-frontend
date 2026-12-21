'use client';
import { Button, Group, Select, Stack, Textarea, TextInput, Title } from '@mantine/core';
import type { Diagram, ServiceGuide, ServicePresentation } from '@/app/lib/catalog-types';
import { diagramAssets } from '@/app/(frontend)/services/illustrations/assets';
import styles from './service-presentation.module.scss';

export const emptyView: ServicePresentation = {
  heading: '',
  intro: '',
  snippet: '',
  scopeTitle: '',
  detailsTitle: '',
  action: '',
  stepsTitle: '',
  faqTitle: '',
  diagram: null,
  stages: [],
  guide: null,
};
const choices = [...diagramAssets]
  .map(([value, a]) => ({ value, label: a.name }))
  .sort((a, b) => a.label.localeCompare(b.label, 'ru'));
const required = { required: true, pattern: '.*\\S.*' };
export function DiagramEditor({
  value,
  onChange,
}: {
  value?: Diagram | null;
  onChange: (value: Diagram | null) => void;
}) {
  const asset = value && diagramAssets.get(value.key);
  const edit = (patch: Partial<Diagram>) => value && onChange({ ...value, ...patch });
  const choose = (key: string | null) => {
    if (!key) {
      if (value && window.confirm('Убрать схему с пояснениями? На сайте они исчезнут после сохранения.'))
        onChange(null);
      return;
    }
    if (value) {
      edit({ key });
      return;
    }
    onChange({
      key,
      title: '',
      hint: 'Выберите точку на схеме или в списке.',
      points: Array.from({ length: 4 }, () => ({ label: '', title: '', text: '' })),
    });
  };
  return (
    <Stack gap="sm">
      <Title id="editor-diagram" order={3} tabIndex={-1}>
        Инфографика
      </Title>
      <Select
        label="Схема услуги"
        searchable
        clearable
        clearButtonProps={{ 'aria-label': 'Убрать схему' }}
        placeholder="Без схемы"
        data={choices}
        nothingFoundMessage="Нет совпадений"
        value={value?.key ?? null}
        onChange={choose}
        description="При смене рисунка подписи останутся на своих номерах. Проверьте их перед сохранением."
      />
      {value && (
        <>
          <TextInput
            {...required}
            maxLength={160}
            label="Заголовок схемы"
            value={value.title}
            onChange={(e) => edit({ title: e.currentTarget.value })}
          />
          <TextInput
            maxLength={240}
            label="Подсказка к схеме"
            value={value.hint}
            onChange={(e) => edit({ hint: e.currentTarget.value })}
          />
          <div className={styles.diagram}>
            {asset && (
              <div
                className={styles.preview}
                style={{ backgroundImage: 'url("' + asset.image + '")' }}
                role="group"
                aria-label="Предпросмотр схемы"
              >
                {asset.markers.map(({ pin }, i) => (
                  <button
                    type="button"
                    key={i}
                    style={{ left: pin[0] / 7.2 + '%', top: pin[1] / 4.52 + '%' }}
                    aria-label={'Изменить точку ' + (i + 1)}
                    onClick={() => {
                      const input = document.getElementById('diagram-point-' + i);
                      input?.focus({ preventScroll: true });
                      input?.scrollIntoView({ block: 'center' });
                    }}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            )}
            <Stack gap="sm" className={styles.fields}>
              {value.points.map((point, i) => {
                const change = (key: keyof typeof point, v: string) =>
                  edit({ points: value.points.map((p, j) => (j === i ? { ...p, [key]: v } : p)) });
                return (
                  <fieldset key={i}>
                    <legend>Точка {i + 1}</legend>
                    <TextInput
                      {...required}
                      maxLength={32}
                      label={'Подпись точки ' + (i + 1)}
                      id={'diagram-point-' + i}
                      value={point.label}
                      onChange={(e) => change('label', e.currentTarget.value)}
                    />
                    <TextInput
                      {...required}
                      maxLength={160}
                      label={'Заголовок точки ' + (i + 1)}
                      value={point.title}
                      onChange={(e) => change('title', e.currentTarget.value)}
                    />
                    <Textarea
                      autosize
                      minRows={2}
                      maxRows={8}
                      required
                      maxLength={3000}
                      label={'Пояснение к точке ' + (i + 1)}
                      value={point.text}
                      onChange={(e) => change('text', e.currentTarget.value)}
                    />
                  </fieldset>
                );
              })}
            </Stack>
          </div>
        </>
      )}
    </Stack>
  );
}
export function GuideEditor({
  value,
  onChange,
}: {
  value?: ServiceGuide | null;
  onChange: (value: ServiceGuide | null) => void;
}) {
  const edit = (patch: Partial<ServiceGuide>) => value && onChange({ ...value, ...patch });
  return (
    <Stack gap="xs">
      <Title order={3} id="editor-guide" tabIndex={-1}>
        Пояснение к стоимости
      </Title>
      {value ? (
        <>
          <TextInput
            {...required}
            label="Заголовок пояснения"
            maxLength={160}
            value={value.heading}
            onChange={(e) => edit({ heading: e.currentTarget.value })}
          />
          <Textarea
            label="Текст перед расчётом"
            autosize
            minRows={2}
            maxLength={1400}
            value={value.note}
            onChange={(e) => edit({ note: e.currentTarget.value })}
          />
          <Select
            label="Расчёт из тарифов"
            allowDeselect={false}
            value={value.formula}
            onChange={(v) => v && edit({ formula: v as ServiceGuide['formula'] })}
            data={[
              { value: 'none', label: 'Только текст' },
              { value: 'height', label: 'Две камеры на разной высоте' },
              { value: 'channels', label: 'Регистратор на 16 каналов' },
              { value: 'span', label: '20 метров по текущему тарифу' },
              { value: 'route', label: '5 метров по текущему тарифу' },
            ]}
            description="Сумма появится при наличии соответствующего тарифа. Сверьте длину или число камер с текстом."
          />
          <Textarea
            label="Текст после расчёта"
            autosize
            minRows={2}
            maxLength={1400}
            value={value.caption}
            onChange={(e) => edit({ caption: e.currentTarget.value })}
          />
          <TextInput
            label="Путь к статье или услуге"
            placeholder="/services/ustanovka-ip-kamer"
            description="Ссылка появится, если услуга опубликована или статья выбрана в связанных материалах."
            required={!!value.linkLabel}
            maxLength={255}
            pattern={'/(blog|services)/[a-z0-9][a-z0-9._\\(\\)\\-]*'}
            value={value.linkPath}
            onChange={(e) => edit({ linkPath: e.currentTarget.value })}
          />
          <TextInput
            label="Подпись ссылки"
            required={!!value.linkPath}
            maxLength={160}
            value={value.linkLabel}
            onChange={(e) => edit({ linkLabel: e.currentTarget.value })}
          />
          <Group>
            <Button
              type="button"
              color="red"
              variant="subtle"
              onClick={() => {
                if (window.confirm('Убрать пояснение к стоимости после сохранения?')) onChange(null);
              }}
            >
              Убрать пояснение
            </Button>
          </Group>
        </>
      ) : (
        <Button
          type="button"
          variant="light"
          onClick={() => onChange({ formula: 'none', heading: '', note: '', caption: '', linkLabel: '', linkPath: '' })}
        >
          Добавить пояснение
        </Button>
      )}
    </Stack>
  );
}
