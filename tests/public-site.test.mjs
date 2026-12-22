import sharp from 'sharp';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { promisify } from 'node:util';
import http from 'node:http';
import path from 'node:path';
import os from 'node:os';
import { spawn, execFile } from 'node:child_process';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const content = JSON.parse(await readFile('tests/fixtures/content-bootstrap.json', 'utf8'));
const fixture = JSON.parse((await readFile('tests/fixtures/catalog.json', 'utf8')).replace(/^\uFEFF/, ''));
const routes = [
  '/',
  '/services',
  '/videonablyudenie',
  '/kondicionery',
  '/elektromontazh',
  '/for-home',
  '/for-business',
  '/projects',
  '/blog',
  '/about',
  '/contacts',
  '/sitemap',
];
const indexable = routes.filter((route) => !['/projects', '/blog'].includes(route));
const keys = [
  'ahd',
  'rack',
  'ip',
  'airflow',
  'split',
  'outlets',
  'groove',
  'pipes',
  'nvr',
  'dvr',
  'studio',
  'two-rooms',
  'three-rooms',
  'four-rooms',
  'panel',
  'test',
  'trench',
  'span',
  'conduit',
  'utp',
  'router',
  'hdd',
  'poe',
];
function editorView(key) {
  return {
    heading: '',
    intro: '',
    snippet: '',
    scopeTitle: '',
    detailsTitle: '',
    action: '',
    stepsTitle: 'Этапы работы',
    faqTitle: 'Вопросы клиента',
    diagram: {
      key,
      title: 'Точки на схеме',
      hint: 'Выберите точку',
      points: Array.from({ length: 4 }, (_, j) => ({
        label: 'Зона ' + j,
        title: 'Ракурс ' + j,
        text: 'Пояснение ' + j,
      })),
    },
    stages: Array.from({ length: 4 }, (_, j) => ({ title: 'Этап ' + j, text: 'Описание ' + j })),
    guide:
      key === 'ip'
        ? {
            formula: 'height',
            heading: 'Две камеры',
            note: 'Монтаж',
            caption: 'По каталогу',
            linkPath: '/blog/gde-postavit-kamery-v-chastnom-dome',
            linkLabel: 'Места для камер',
          }
        : null,
  };
}
const published = fixture.services.map((service, i) => ({
  ...service,
  updatedAt: '2026-10-01T09:00:00.000Z',
  status: 'published',
  pageContent: {
    sections: [{ title: 'Об услуге ' + i, text: 'Пояснение из редактора' }],
    presentation: editorView(keys[i]),
    faq: Array.from({ length: keys[i] === 'ip' ? 6 : 5 }, (_, j) => ({
      title: 'Что входит в услугу ' + i + ' пункт ' + j + '?',
      text: 'Ответ из редактора',
    })),
    scope: 'Осмотр\nРасчёт стоимости',
    steps: 'Заявка\nМонтаж',
    ctaLabel: 'Уточнить цену',
    ctaText: 'Согласуем детали',
    postIds: [],
    relatedIds: [
      (service.slug === 'ustanovka-ip-kamer'
        ? fixture.services.find((s) => s.slug === 'podklyuchenie-setevogo-poe-kommutatora')
        : fixture.services[(i + 1) % fixture.services.length]
      ).id,
    ],
  },
}));
// Never write to the real backend or database. Status filtering is exercised in this fixture.
const records = [
  ...published,
  { ...published[0], id: 'hidden-id', slug: 'fixture-hidden', status: 'hidden' },
  { ...published[0], id: 'draft-id', slug: 'fixture-draft', status: 'draft' },
];
const mediaId = 'c866042d-3ba0-432a-ae87-f245a2316811';
const mediaBytes = await sharp('public/images/design-preview/hero-light.webp')
  .resize(1200)
  .webp({ quality: 90 })
  .toBuffer();
const publicContent = { posts: [], projects: [], 'blog-categories': [] };
let mediaPublished = true;
let unavailable = false;
let frontend, backend, origin;
const testProfile = { id: 'fixture-admin', email: 'simplify@example.test', role: 'ADMIN' };
const testAccess = [
  'e30',
  Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'),
  'fixture',
].join('.');
const contactKeys = [
  'cityBriefs',
  'serviceExamples',
  'workWarranty',
  'workVisit',
  'workContract',
  'catalogIntro',
  'catalogHeading',
  'catalogText',
  'catalogCta',
  'catalogSteps',
  'catalogSeoTitle',
  'catalogSeoDescription',
  'phone',
  'additionalPhone',
  'email',
  'additionalEmail',
  'address',
  'geography',
  'hours',
  'coverHeight',
  'mobileCoverHeight',
  'galleryRatio',
  'latitude',
  'longitude',
  'telegram',
  'maxUrl',
  'vk',
  'avito',
];
let adminContacts = Object.fromEntries(contactKeys.map((k) => [k, content.settings[k]]));
Object.assign(adminContacts, {
  workWarranty: 'Гарантия на работы — 3 года.',
  workVisit: 'Стоимость выезда и замера рассчитываем индивидуально',
  workContract: 'Заключаем договор. Для организаций доступна безналичная оплата.',
});
const adminPosts = new Map(),
  adminProjects = new Map(),
  adminMedia = new Map();
const pixel = await readFile('tests/fixtures/upload-32.png');
let runtimeOutput = '';
const mainFixturePids = [];

async function listen(server) {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return server.address().port;
}

test.before(async () => {
  backend = http.createServer(async (req, res) => {
    res.setHeader('content-type', 'application/json');
    if (unavailable) {
      res.writeHead(503);
      res.end('{"error":"fixture unavailable"}');
      return;
    }
    const url = new URL(req.url, 'http://fixture');
    const route = url.pathname;
    if (['POST', 'PATCH'].includes(req.method)) console.log('Fixture mutation received', req.method, route);
    if (route === '/api/admin/auth/login') {
      res.end(
        JSON.stringify({
          user: testProfile,
          accessToken: testAccess,
          refreshToken: 'a'.repeat(64),
          accessExpiresIn: 240,
          refreshExpiresIn: 3600,
        }),
      );
      return;
    }
    if (route.startsWith('/api/admin/')) {
      if (req.headers.authorization !== 'Bearer ' + testAccess) {
        res.statusCode = 401;
        res.end('{}');
        return;
      }
      let body;
      if (['POST', 'PATCH'].includes(req.method)) {
        let text = '';
        for await (const chunk of req) text += chunk;
        body = JSON.parse(text);
      }
      if (route === '/api/admin/auth/me') {
        res.end(JSON.stringify(testProfile));
        return;
      }
      if (route === '/api/admin/auth/logout') {
        res.statusCode = 204;
        res.end();
        return;
      }
      if (route === '/api/admin/cms/dashboard') {
        res.end(
          JSON.stringify({ services: 23, categories: 7, posts: 0, drafts: 0, projects: 0, leads: 0, recent: [] }),
        );
        return;
      }
      if (route === '/api/admin/cms/home' && req.method === 'PATCH') {
        res.end(JSON.stringify(body));
        return;
      }
      if (route === '/api/admin/cms/contacts') {
        if (req.method === 'PATCH') {
          assert.ok(Object.keys(body).every((k) => contactKeys.includes(k)));
          adminContacts = { ...adminContacts, ...body };
        }
        res.end(JSON.stringify(adminContacts));
        return;
      }
      if (route === '/api/admin/service-categories') {
        res.end(JSON.stringify({ items: fixture.categories }));
        return;
      }
      if (route === '/api/admin/services') {
        res.end(JSON.stringify({ items: fixture.services, total: 23 }));
        return;
      }
      if (route === '/api/admin/cms/blog-categories') {
        res.end(JSON.stringify({ items: [], total: 0 }));
        return;
      }
      if (route === '/api/admin/cms/media' && req.method === 'POST') {
        assert.equal(body.mime, 'image/png');
        assert.ok(Buffer.from(body.bytes, 'base64').length > 0);
        const id = randomUUID();
        const item = {
          id,
          title: body.title,
          alt: body.alt,
          width: 32,
          height: 32,
          previewUrl: '/api/admin/cms/media/' + id + '/file',
        };
        adminMedia.set(id, item);
        res.statusCode = 201;
        res.end(JSON.stringify(item));
        return;
      }
      const image = route.match(/^\/api\/admin\/cms\/media\/([^/]+)\/file$/);
      if (image) {
        res.setHeader('content-type', 'image/png');
        res.end(pixel);
        return;
      }
      const deleting = route.match(/^\/api\/admin\/cms\/media\/([^/]+)$/);
      if (deleting && req.method === 'DELETE') {
        const used = [...adminPosts.values(), ...adminProjects.values()].some((item) =>
          JSON.stringify(item).includes(deleting[1]),
        );
        if (used) res.statusCode = 409;
        else adminMedia.delete(deleting[1]);
        res.end('{}');
        return;
      }
      const record = route.match(/^\/api\/admin\/cms\/(posts|projects)(?:\/([^/]+))?$/);
      if (record) {
        const repo = record[1] === 'posts' ? adminPosts : adminProjects;
        let item;
        if (req.method === 'POST' || req.method === 'PATCH') {
          const id = record[2] || randomUUID();
          item = {
            ...repo.get(id),
            ...body,
            id,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            publishedAt: null,
          };
          repo.set(id, item);
          if (req.method === 'POST') res.statusCode = 201;
        } else if (req.method === 'DELETE') {
          repo.delete(record[2]);
          item = { deleted: true };
        } else item = record[2] ? repo.get(record[2]) : { items: [...repo.values()], total: repo.size };
        res.end(JSON.stringify(item));
        return;
      }
      res.statusCode = 404;
      res.end('{}');
      return;
    }
    if (url.pathname === '/api/content/media/' + mediaId) {
      if (!mediaPublished) {
        res.writeHead(404);
        res.end('{}');
        return;
      }
      res.setHeader('content-type', 'image/webp');
      res.end(mediaBytes);
      return;
    }
    if (url.pathname === '/api/content/bootstrap')
      res.end(JSON.stringify({ ...content, pages: [], settings: { ...content.settings, ...adminContacts } }));
    else if (/^\/api\/content\/(posts|projects|blog-categories)(?:\/[^/]+)?$/.test(url.pathname)) {
      const [, , , kind, slug] = url.pathname.split('/');
      const items = publicContent[kind].filter((item) => item.status === 'published');
      if (slug) {
        const item = items.find((item) => item.slug === decodeURIComponent(slug));
        res.statusCode = item ? 200 : 404;
        res.end(JSON.stringify(item ?? {}));
      } else {
        const limit = Number(url.searchParams.get('limit') || 12);
        const current = Number(url.searchParams.get('page') || 1);
        res.end(
          JSON.stringify({
            items: items.slice((current - 1) * limit, current * limit),
            total: items.length,
            page: current,
            limit,
          }),
        );
      }
    } else if (url.pathname === '/api/content/lead-config') res.end(JSON.stringify({ enabled: false }));
    else if (url.pathname === '/api/catalog/categories') res.end(JSON.stringify({ items: fixture.categories }));
    else if (url.pathname === '/api/catalog/services') {
      const items = records
        .filter((record) => record.status === 'published')
        .map(({ status: _status, ...record }) => record);
      res.end(JSON.stringify({ items, total: items.length, page: 1, limit: 100 }));
    } else {
      res.writeHead(404);
      res.end('{}');
    }
  });
  const backendPort = await listen(backend);
  const reservation = http.createServer();
  const frontendPort = await listen(reservation);
  await new Promise((resolve) => reservation.close(resolve));
  const appDirectory = process.env.VIDSAVE_PREBUILT_FRONTEND || process.cwd();
  const next = path.join(process.cwd(), 'node_modules/next/dist/bin/next');
  const fixtureEnv = {
    ...process.env,
    NODE_ENV: 'production',
    FRONTEND_ORIGIN: `http://localhost:${frontendPort}`,
    BACKEND_INTERNAL_URL: `http://127.0.0.1:${backendPort}`,
    NEXT_TELEMETRY_DISABLED: '1',
  };
  // Font preload and CSS assertions exercise the production bundle. CI already built it.
  if (!process.env.VIDSAVE_PREBUILT_FRONTEND) {
    await promisify(execFile)(process.execPath, [next, 'build'], { cwd: appDirectory, env: fixtureEnv });
  }
  frontend = spawn(process.execPath, [next, 'start', '--hostname', '127.0.0.1', '--port', String(frontendPort)], {
    cwd: appDirectory,
    env: fixtureEnv,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  mainFixturePids.push(frontend.pid);
  frontend.stdout.on('data', (data) => {
    runtimeOutput += data;
  });
  frontend.stderr.on('data', (data) => {
    runtimeOutput += data;
  });
  origin = `http://localhost:${frontendPort}`;
  console.log(
    `Isolated fixture: Next PID ${frontend.pid}, port ${frontendPort}; API port ${backendPort}, owner PID ${process.pid}`,
  );
  const deadline = Date.now() + 120000;
  while (Date.now() < deadline) {
    if (frontend.exitCode !== null) throw new Error(runtimeOutput);
    try {
      const res = await fetch(`${origin}/robots.txt`, { signal: AbortSignal.timeout(2000) });
      if (res.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Next fixture did not start: ${runtimeOutput}`);
});

test.after(async () => {
  if (frontend && frontend.exitCode === null) {
    const closed = new Promise((resolve) => frontend.once('exit', resolve));
    if (process.platform === 'win32') {
      await new Promise((resolve) => execFile('taskkill', ['/PID', String(frontend.pid), '/T', '/F'], resolve));
    } else frontend.kill('SIGTERM');
    await Promise.race([closed, new Promise((resolve) => setTimeout(resolve, 10000))]);
    if (frontend.exitCode === null) {
      frontend.kill('SIGKILL');
      await closed;
    }
  }
  if (backend) await new Promise((resolve) => backend.close(resolve));

  console.log(`Fixture cleaned up; owned Next PIDs: ${mainFixturePids.join(', ')}`);
});

async function page(route, expected = 200) {
  const response = await fetch(`${origin}${route}`, {
    headers: { 'user-agent': 'Googlebot' },
    redirect: 'manual',
    signal: AbortSignal.timeout(120000),
  });
  const html = await response.text();
  assert.equal(response.status, expected, `${route}: ${runtimeOutput.slice(0, 6000)} ${runtimeOutput.slice(-1000)}`);
  return html;
}
function attribute(html, name) {
  return html.match(new RegExp(`<meta name="${name}" content="([^"]*)"`))?.[1];
}

test('header and footer repeat public contact methods without inventing a MAX link', async () => {
  const html = await page('/');
  for (const area of ['header', 'footer']) {
    const region = html.match(new RegExp(`<${area}\\b[\\s\\S]*?</${area}>`))?.[0] ?? '';
    assert.equal((region.match(/href="tel:/g) ?? []).length, 2, area);
    assert.ok(region.includes(`href="mailto:${content.settings.email}"`), area);
    assert.ok(region.includes('href="/contacts#karta"'), area);
    for (const name of ['telegram', 'vk', 'avito', 'max']) {
      assert.ok(region.includes(`/images/contact-methods/${name}.svg`), area + ' ' + name);
    }
    assert.doesNotMatch(region, /href="https:\/\/max\.ru\//);
  }
});

test('all sections have one server-rendered H1, distinct metadata and canonical; navigation links are real routes', async () => {
  const titles = [],
    descriptions = [];
  for (const route of routes) {
    const html = await page(route);
    assert.equal((html.match(/<h1(?:\s|>)/g) ?? []).length, 1, route);
    const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
    assert.equal(new URL(canonical).href, `https://recsave.ru${route === '/' ? '/' : route}`);
    assert.match(html, /<meta property="og:title"/);
    assert.match(html, /<meta name="twitter:card"/);
    for (const target of routes.slice(1)) assert.ok(html.includes(`href="${target}"`), `${route} links to ${target}`);
    assert.doesNotMatch(html.match(/<header[\s\S]*?<\/header>/)?.[0] ?? '', /href="(?:\/)?#(?!request")/);
    assert.equal((html.match(/id="request"/g) ?? []).length, 1, route + ' has one final feedback section');
    if (indexable.includes(route)) {
      titles.push(html.match(/<title>([^<]*)/)[1]);
      descriptions.push(attribute(html, 'description'));
      assert.equal(attribute(html, 'robots'), 'index, follow, max-image-preview:large');
    } else assert.equal(attribute(html, 'robots'), 'noindex, follow, max-image-preview:large');
    const schemas = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((match) =>
      JSON.parse(match[1]),
    );
    assert.equal(schemas.filter((schema) => schema['@type'] === 'LocalBusiness').length, 1);
    assert.equal(schemas.filter((schema) => schema['@type'] === 'BreadcrumbList').length, route === '/' ? 0 : 1);
  }
  assert.equal(new Set(titles).size, indexable.length);
  assert.equal(new Set(descriptions).size, indexable.length);
});

test('surveillance landing uses published video services and handles an empty catalog', async () => {
  const html = await page('/videonablyudenie');
  for (const text of [
    'Вход и калитка',
    'Въезд и парковка',
    'Двор и границы участка',
    'Вход и посетители',
    'Парковка и разгрузка',
    'Территория объекта',
  ]) {
    assert.ok(html.includes(text), `${text} is available in server HTML before interaction`);
  }
  assert.equal((html.match(/name="surveillance-object"/g) || []).length, 2);
  assert.equal((html.match(/name="(?:home|business)-zone"/g) || []).length, 6);
  assert.ok(html.includes('Отдельные монтажные работы'));
  assert.ok(html.includes('/services/ustanovka-ip-kamer'));
  assert.ok(!html.includes('href="/services/obsluzhivanie-kondicionera"'));
  assert.ok(!html.includes('href="/services/fixture-hidden"'));
  const service = jsonLd(html).find((item) => item['@type'] === 'Service');
  assert.equal(service.provider['@id'], 'https://recsave.ru/#business');
  assert.equal(service.offers, undefined);
  const statuses = records.map((record) => record.status);
  try {
    records.forEach((record) => {
      record.status = 'hidden';
    });
    const empty = await page('/videonablyudenie');
    assert.ok(!empty.includes('Отдельные монтажные работы'));
    assert.ok(!empty.includes('href="/services/ustanovka-ip-kamer"'));
    assert.ok(empty.includes('Обсудить стоимость'));
    assert.ok(empty.includes('id="request"'));
  } finally {
    records.forEach((record, index) => {
      record.status = statuses[index];
    });
  }
});

test('audience catalog follows publication while object guidance and enquiry stay available', async () => {
  for (const [route, name] of [
    ['/for-home', 'home'],
    ['/for-business', 'business'],
  ]) {
    const html = await page(route);
    assert.equal((html.match(new RegExp(`name="${name}-task"`, 'g')) || []).length, 0);
    for (const direction of ['/videonablyudenie', '/kondicionery', '/elektromontazh']) {
      assert.ok(html.includes(`href="${direction}"`));
    }
    assert.ok(html.includes('Подходящие услуги из каталога'));
    assert.ok(html.includes('href="/services/ustanovka-ip-kamer"'));
    assert.ok(html.includes('data-catalog-row'));
  }
  const statuses = records.map((record) => record.status);
  try {
    records.forEach((record) => {
      record.status = 'hidden';
    });
    for (const route of ['/for-home', '/for-business']) {
      const html = await page(route);
      assert.ok(!html.includes('Подходящие услуги из каталога'));
      assert.ok(!html.includes('href="/services/ustanovka-ip-kamer"'));
      assert.ok(html.includes('Подключить оборудование'));
      assert.ok(html.includes('id="request"'));
    }
  } finally {
    records.forEach((record, index) => {
      record.status = statuses[index];
    });
  }
});

test('home describes all three trades and the agreed terms for work', async () => {
  const html = await page('/');
  assert.doesNotMatch(html, /pageContent\\?"\s*:\s*\{/);
  const hero = html.match(/<section[^>]+id="home"[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.match(hero, /Видеонаблюдение,[\s\S]*кондиционеры[\s\S]*и электромонтаж/);
  assert.ok(hero.includes('Гарантия на работы — 3 года.'));
  assert.ok(html.includes('Для организаций доступна безналичная оплата.'));
  assert.ok(html.includes('Стоимость выезда и замера рассчитываем индивидуально'));
});

test('catalog copy and service blocks can be changed or cleared in the CMS', async () => {
  const service = published[0];
  const previous = service.pageContent;
  const settings = adminContacts;
  try {
    adminContacts = {
      ...settings,
      catalogHeading: 'Как выбрать монтаж',
      catalogText: 'Текст о расчёте из редактора',
      catalogSteps: 'Уточняем задачу\nГотовим смету',
      catalogCta: 'Получить расчёт',
      catalogSeoTitle: 'Цены из каталога',
      catalogSeoDescription: 'Описание для каталога',
    };
    const catalog = await page('/services');
    assert.match(catalog, /<title>Цены из каталога/);
    assert.equal(attribute(catalog, 'description'), adminContacts.catalogSeoDescription);
    assert.ok(catalog.includes('<h2>Как выбрать монтаж</h2>'));
    service.pageContent = null;
    const html = await page('/services/' + service.slug);
    assert.ok(!html.includes('<summary>' + previous.faq[0].title + '</summary>'));
    assert.ok(!html.includes('Пояснение из редактора'));
    assert.ok(html.includes('Уточняем задачу'));
    assert.ok(html.includes('Получить расчёт'));
    assert.ok(html.includes('href="#request"'));
  } finally {
    adminContacts = settings;
    service.pageContent = previous;
  }
});

test('service recommendations disappear when unpublished and manual SEO wins', async () => {
  const camera = published.find((item) => item.slug === 'ustanovka-ip-kamer');
  const paired = published.find((item) => item.slug === 'podklyuchenie-setevogo-poe-kommutatora');
  const previous = { seoTitle: camera.seoTitle, seoDescription: camera.seoDescription };
  const status = paired.status;
  const route = '/services/' + camera.slug;
  const link = 'href="/services/' + paired.slug + '"';
  try {
    assert.ok((await page(route)).includes(link));
    paired.status = 'hidden';
    camera.seoTitle = 'Заголовок из каталога';
    camera.seoDescription = 'Описание из каталога';
    const html = await page(route);
    assert.ok(!html.includes(link));
    assert.ok(html.includes('<title>Заголовок из каталога'));
    assert.equal(attribute(html, 'description'), camera.seoDescription);
  } finally {
    paired.status = status;
    Object.assign(camera, previous);
  }
});

test('all 23 existing service URLs and prices survive; hidden, draft and unknown slugs return 404', async () => {
  const questions = new Set();
  assert.equal(published.length, 23);
  const catalog = await page('/services');
  for (const service of published) {
    assert.ok(catalog.includes(`/services/${service.slug}`));
    const html = await page(`/services/${service.slug}`);
    assert.equal((html.match(/<h1(?:\s|>)/g) ?? []).length, 1);
    assert.ok(html.includes(`href="https://recsave.ru/services/${service.slug}"`));
    assert.ok(html.includes(service.imagePath));
    assert.ok(html.includes('Описание услуги'));
    const details = html.split('aria-label="Описание услуги"')[1]?.split('</main>')[0] ?? '';
    const question = details.match(/<summary>([^<]+\?)<\/summary>/)?.[1];
    assert.equal(question, service.pageContent.faq[0].title);
    assert.ok(details.includes('Уточнить цену'));
    assert.ok(details.includes('Пояснение из редактора'));
    assert.ok(question, service.slug);
    assert.ok(!questions.has(question), question);
    questions.add(question);
    assert.ok(html.includes('Гарантия на работы — 3 года.'));
    assert.ok(details.includes('Заключаем договор.'));
    assert.ok(details.includes('href="#request"'));
    const companion = published.find((item) => item.id === service.pageContent.relatedIds[0]);
    assert.ok(details.includes('href="/services/' + companion.slug + '"'), service.slug);
    const amount = service.priceRub.split('.')[0].replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
    assert.ok(
      html.includes(`${service.priceMode === 'from' ? 'от ' : ''}${amount} ₽ / ${service.unitLabel}`),
      service.slug,
    );
    const schema = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)]
      .map((match) => JSON.parse(match[1]))
      .find((item) => item['@type'] === 'Service');
    assert.equal(schema.name, service.name);
    assert.equal(schema.description, service.description);
    if (service.priceMode === 'fixed') {
      assert.equal(schema.offers.price, service.priceRub);
      assert.equal(schema.offers.priceCurrency, 'RUB');
    } else if (service.priceMode === 'from') {
      assert.equal(schema.offers.price, undefined);
      assert.equal(schema.offers.priceSpecification.minPrice, service.priceRub);
    } else assert.equal(schema.offers, undefined);
  }
  for (const slug of ['fixture-hidden', 'fixture-draft', 'not-an-existing-service']) {
    assert.ok(!catalog.includes(`/services/${slug}`));
    await page(`/services/${slug}`, 404);
  }
});

test('public HTML preloads fonts and static images cache without exposing CMS media', async () => {
  const response = await fetch(origin + '/');
  const html = await response.text();
  // React may emit resource hints in the HTTP Link header instead of HTML.
  const hints = (response.headers.get('link') ?? '') + html;
  assert.equal(new Set(hints.match(/[^\s<>";,]+\.woff2/g) ?? []).size, 2);
  assert.match(html, /max-image-preview:large/);
  const image = await fetch(`${origin}/images/brand/logo-light.webp`);
  assert.equal(image.status, 200);
  assert.match(image.headers.get('cache-control'), /max-age=86400/);
  const api = await fetch(`${origin}/api/admin/me`);
  assert.match(api.headers.get('x-robots-tag'), /noindex/);
});

test('seven category filters work in server HTML and use an unfiltered canonical', async () => {
  assert.equal(fixture.categories.length, 7);
  for (const category of fixture.categories) {
    const html = await page(`/services?category=${category.slug}`);
    assert.equal(attribute(html, 'robots'), 'noindex, follow, max-image-preview:large');
    assert.ok(html.includes('<link rel="canonical" href="https://recsave.ru/services"'));
    for (const service of published)
      assert.equal(html.includes(`/services/${service.slug}`), service.category.id === category.id);
  }
  const fallback = await page('/services?category=unknown');
  assert.ok(fallback.includes('Категория не найдена'));
});

test('a service can be pinned to the homepage without moving it in the catalog', async () => {
  const item = { ...published[0], id: 'fixture-pinned', slug: 'fixture-pinned', homeOrder: null };
  records.push(item);
  try {
    assert.ok(!(await page('/')).includes('href="/services/fixture-pinned"'));
    item.homeOrder = 1;
    assert.ok((await page('/')).includes('href="/services/fixture-pinned"'));
    assert.ok((await page('/services')).includes('href="/services/fixture-pinned"'));
  } finally {
    records.splice(records.indexOf(item), 1);
  }
});

test('blog guides use current published titles and link to matching prices', async () => {
  const post = {
    id: 'guide-test',
    slug: 'gde-razmestit-videoregistrator',
    title: 'Выбор места для регистратора',
    status: 'published',
    publishedAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    categories: [{ id: 'video', slug: 'videonablyudenie', title: 'Видеонаблюдение' }],
  };
  publicContent.posts.push(post);
  try {
    const guides = 'aria-label="Подборки статей по задачам"';
    const blog = await page('/blog');
    assert.ok(blog.includes(guides));
    const navigation = blog.split(guides)[1].split('</nav>')[0];
    assert.ok(navigation.includes(post.title));
    assert.ok(navigation.includes('href="/blog/' + post.slug + '"'));
    assert.ok(navigation.includes('href="/videonablyudenie#pricing"'));
    assert.ok(!navigation.includes('/elektromontazh#cost'));
    const article = await page('/blog/' + post.slug);
    assert.ok(article.includes('aria-label="Цены по теме статьи"'));
    assert.ok(article.includes('href="/videonablyudenie#pricing"'));
    assert.ok(!(await page('/blog?search=registrator')).includes(guides));
    post.status = 'archived';
    assert.ok(!(await page('/blog')).includes(guides));
  } finally {
    publicContent.posts.splice(publicContent.posts.indexOf(post), 1);
  }
});

test('RSS includes published posts and escapes titles', async () => {
  const item = {
    id: 'rss-test',
    slug: 'rss-test',
    title: 'RSS <&>',
    excerpt: 'One & two',
    status: 'published',
    publishedAt: '2026-01-01T00:00:00Z',
  };
  publicContent.posts.push(item);
  try {
    const feed = await page('/blog/rss.xml');
    assert.ok(feed.includes('<title>RSS &lt;&amp;&gt;</title>'));
    assert.ok(feed.includes('<link>https://recsave.ru/blog/rss-test</link>'));
    item.status = 'archived';
    assert.ok(!(await page('/blog/rss.xml')).includes('rss-test'));
  } finally {
    publicContent.posts.splice(publicContent.posts.indexOf(item), 1);
  }
});

test('published service tariffs drive the visible table and structured offers', async () => {
  const record = records.find((service) => service.slug === 'ustanovka-ip-kamer');
  const previous = record.tariffs;
  try {
    record.tariffs = [
      { label: 'Первый вариант', priceRub: '1234.50' },
      { label: 'Второй вариант', priceRub: '2000' },
    ];
    const html = await page('/services/' + record.slug);
    assert.ok(html.includes('<dt>Первый вариант</dt>'));
    assert.ok(html.includes('<dt>Второй вариант</dt>'));
    const schema = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)]
      .map((match) => JSON.parse(match[1]))
      .find((item) => item['@type'] === 'Service');
    assert.deepEqual(
      schema.offers.map(({ name, price }) => [name, price]),
      record.tariffs.map(({ label, priceRub }) => [label, priceRub]),
    );
  } finally {
    record.tariffs = previous;
  }
});

test('landing and service guides follow published articles, project associations and current prices', async () => {
  const camera = records.find((item) => item.slug === 'ustanovka-ip-kamer');
  const cable = records.find((item) => item.slug === 'prokladka-kabelya-utp-cat-5e');
  const previousExamples = adminContacts.serviceExamples;
  adminContacts.serviceExamples = [
    {
      direction: 'surveillance',
      title: 'Две IP-камеры и 20 метров кабеля',
      sum: true,
      rows: [
        { id: camera.id, unit: 'камера', quantity: 2 },
        { id: cable.id, unit: 'м', quantity: 20 },
      ],
    },
  ];
  const savedCamera = { ...camera };
  const savedCable = { ...cable };
  const article = {
    id: randomUUID(),
    slug: 'gde-postavit-kamery-v-chastnom-dome',
    title: 'Выбор мест для камер',
    status: 'published',
  };
  const project = {
    id: randomUUID(),
    slug: 'test-camera',
    title: 'Монтаж у входа',
    services: [{ id: camera.id }],
    status: 'published',
  };
  const mixedProjects = ['outdoor', 'indoor'].map((slug) => ({
    ...project,
    id: randomUUID(),
    slug,
    services: [{ id: cable.id }, { id: randomUUID() }],
  }));
  publicContent.posts.push(article);
  publicContent.projects.push(...mixedProjects, project);
  try {
    Object.assign(camera, {
      pageContent: { ...camera.pageContent, postIds: [article.id] },
      unitLabel: 'камера',
      tariffs: [
        { label: 'Высоко', priceRub: '3500' },
        { label: 'До 3 м', priceRub: '2800' },
      ],
    });
    Object.assign(cable, {
      category: { ...cable.category, direction: 'surveillance' },
      priceRub: '60',
      priceMode: 'fixed',
      unitLabel: 'м',
    });
    const landing = await page('/videonablyudenie');
    assert.ok(landing.includes('6\u00a0800 ₽'));
    for (const html of [landing, await page('/services/' + camera.slug)]) {
      assert.ok(html.includes('href="/blog/' + article.slug + '"'));
      assert.ok(html.includes('href="/projects/' + project.slug + '"'));
    }
    const unrelated = await page('/services/obsluzhivanie-kondicionera');
    assert.ok(!unrelated.includes('href="/projects/' + project.slug + '"'));
    cable.priceRub = '75';
    assert.ok((await page('/videonablyudenie')).includes('7\u00a0100 ₽'));
    cable.status = 'hidden';
    article.status = 'draft';
    project.status = 'draft';
    for (const html of [await page('/videonablyudenie'), await page('/services/' + camera.slug)]) {
      assert.ok(!html.includes('Две IP-камеры и 20 метров кабеля'));
      assert.ok(!html.includes('href="/blog/' + article.slug + '"'));
      assert.ok(!html.includes('href="/projects/' + project.slug + '"'));
    }
  } finally {
    publicContent.posts.splice(publicContent.posts.indexOf(article), 1);
    publicContent.projects.splice(publicContent.projects.indexOf(mixedProjects[0]), mixedProjects.length + 1);
    adminContacts.serviceExamples = previousExamples;
    Object.assign(camera, savedCamera);
    if (!('tariffs' in savedCamera)) delete camera.tariffs;
    Object.assign(cable, savedCable);
  }
});

test('city landings resolve published prices and order options on all ten canonical URLs', async () => {
  const cityUrls = [
    ...(await page('/sitemap.xml')).matchAll(/<loc>(https:\/\/recsave\.ru\/goroda\/[^<]+)<\/loc>/g),
  ].map((match) => new URL(match[1]));
  assert.equal(cityUrls.length, 10);
  const headings = new Set();
  const visits = new Set();
  const previousBriefs = adminContacts.cityBriefs;
  adminContacts.cityBriefs = cityUrls.map((url) => ({
    city: url.pathname.split('/').pop(),
    title: 'Как согласовать выезд ' + url.pathname,
    advice: 'Подсказка из редактора',
  }));
  try {
    for (const url of cityUrls) {
      const html = await page(url.pathname);
      const heading = html.match(/<h1[^>]*>([^<]+)<\/h1>/)?.[1];
      assert.ok(heading);
      headings.add(heading);
      assert.ok(html.includes(`rel="canonical" href="${url.href}"`));
      assert.equal((html.match(/data-catalog-row=/g) ?? []).length, 9);
      assert.ok(html.includes('Купить кондиционер с установкой'));
      assert.ok(html.includes('Установить свой кондиционер'));
      assert.ok(html.includes('href="/projects"'));
      assert.ok(html.includes('Подсказка из редактора'));
      const visit = [...html.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map((match) => match[1]);
      visits.add(visit.join('|'));
    }
  } finally {
    adminContacts.cityBriefs = previousBriefs;
  }
  assert.equal(visits.size, 10);
  assert.equal(headings.size, 10);
  await page('/goroda/unknown-city', 404);
});

test('sitemap dates follow relevant published records and stay stable on unrelated edits', async () => {
  const post = {
    id: 'selected',
    slug: 'selected',
    title: 'Test',
    status: 'published',
    updatedAt: '2026-10-03T10:45:00.000Z',
    categories: [{ id: 'category' }],
  };
  const project = { ...post, slug: 'example', id: 'project', updatedAt: '2026-10-05T11:00:00.000Z' };
  const category = { ...post, id: 'category', slug: 'subject', updatedAt: '2026-10-01T11:00:00.000Z' };
  const dates = async () =>
    new Map(
      [...(await page('/sitemap.xml')).matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)].map(
        ([, url, stamp]) => [new URL(url).pathname, stamp],
      ),
    );
  publicContent.posts.push(post);
  publicContent.projects.push(project);
  publicContent['blog-categories'].push(category);
  try {
    const before = await dates();
    assert.equal(before.get('/blog'), post.updatedAt);
    assert.equal(before.get('/blog/category/subject'), post.updatedAt);
    assert.equal(before.get('/projects'), project.updatedAt);
    post.updatedAt = '2026-11-02T08:00:00.000Z';
    const after = await dates();
    assert.equal(after.get('/blog'), post.updatedAt);
    assert.equal(after.get('/blog/category/subject'), post.updatedAt);
    for (const key of ['/about', '/contacts', '/projects', '/goroda/topki'])
      assert.equal(before.get(key), after.get(key));
    assert.deepEqual(await dates(), after);
  } finally {
    publicContent.posts.pop();
    publicContent.projects.pop();
    publicContent['blog-categories'].pop();
  }
});

test('regional surveillance kits have consistent prices, canonical URLs and distinct page titles', async () => {
  const root = '/videonablyudenie/komplekty';
  const catalog = await page(root);
  const title = (html) => html.match(/<title>(.*?)<\/title>/)?.[1];
  const home = await page('/');
  const city = await page('/goroda/kemerovo');
  assert.notEqual(title(home), title(city));
  const header = home.match(/<header\b[\s\S]*?<\/header>/)?.[0] ?? '';
  const footer = home.match(/<footer\b[\s\S]*?<\/footer>/)?.[0] ?? '';
  assert.ok(header.includes('href="' + root + '">Комплекты</a>'));
  assert.ok(footer.includes('href="' + root + '"'));
  assert.ok(footer.includes('href="' + root + '#compare"'));
  assert.ok(catalog.includes('Как выбрать видеонаблюдение для частного дома или дачи'));
  assert.ok(catalog.includes('href="/services/ustanovka-ip-kamer"'));
  const cameraService = await page('/services/ustanovka-ip-kamer');
  assert.ok(cameraService.includes('href="' + root + '/byudzhetnyj"'));
  assert.ok(!cameraService.includes('href="' + root + '/gotovoe-reshenie"'));
  const climate = await page('/kondicionery');
  assert.ok(!climate.includes('href="' + root + '/byudzhetnyj"'));
  for (const html of [home, city, await page('/for-home'), await page('/videonablyudenie')]) {
    const main = html.match(/<main\b[\s\S]*?<\/main>/)?.[0] ?? '';
    assert.ok(main.includes('href="' + root + '"'));
  }
  const titles = new Set([title(catalog)]);
  for (const [slug, price] of Object.entries({
    '4g-lite': 16300,
    byudzhetnyj: 24400,
    'dostupnaya-bezopasnost': 41400,
    'gotovoe-reshenie': 56200,
    'maksimum-detalej': 81200,
  })) {
    const path = root + '/' + slug;
    assert.ok(catalog.includes('href="' + path + '"'), path);
    const html = await page(path);
    assert.ok(html.includes('rel="canonical" href="https://recsave.ru' + path + '"'), path);
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
    titles.add(title(html));
    const service = jsonLd(html).find((item) => item['@type'] === 'Service');
    assert.equal(service.offers.price, price);
    assert.equal(service.offers.priceCurrency, 'RUB');
    assert.match(html, /Как принять работу/);
    assert.match(html, /Как записывается видео и где его смотреть/);
    assert.match(html, /Пример размещения камер/);
    assert.match(html, /дороже|дешевле/);
    assert.ok(html.includes('data-kit="' + slug + '"'));
  }
  assert.equal(titles.size, 6);
  await page(root + '/missing', 404);
});

test('sitemap, robots and YML retain public semantics and omit empty sections and private routes', async () => {
  const sitemap = await page('/sitemap.xml');
  assert.equal((sitemap.match(/<url>/g) ?? []).length, 49);
  assert.equal((sitemap.match(/<lastmod>/g) ?? []).length, 49);
  assert.equal((sitemap.match(/<loc>https:\/\/recsave\.ru\/videonablyudenie\/komplekty/g) ?? []).length, 6);
  assert.doesNotMatch(sitemap, /Invalid Date/);
  const directory = (await page('/sitemap')).match(/<main[\s\S]*?<\/main>/)?.[0];
  for (const [, url] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const path = new URL(url).pathname;
    if (path !== '/sitemap') assert.ok(directory.includes(`href="${path}"`), path);
  }
  assert.doesNotMatch(directory, /fixture-hidden|fixture-draft|href="\/admin/);
  assert.equal((sitemap.match(/<loc>https:\/\/recsave\.ru\/goroda\//g) ?? []).length, 10);
  for (const route of indexable.slice(1)) assert.ok(sitemap.includes(`https://recsave.ru${route}<`));
  assert.doesNotMatch(sitemap, /\/blog|\/projects|\/admin|\/api|\?category|fixture-hidden|fixture-draft/);
  const robots = await page('/robots.txt');
  assert.match(robots, /Sitemap: https:\/\/recsave\.ru\/sitemap\.xml/);
  assert.doesNotMatch(robots, /Disallow:\s*\/(blog|projects)/);
  const feed = await page('/feed/services');
  assert.equal((feed.match(/<offer id=/g) ?? []).length, 23);
  assert.ok(feed.includes(`<email>${content.settings.email}</email>`));
  assert.ok(feed.includes(`<company>${content.settings.companyName}</company>`));
  assert.ok(feed.includes(`<param name="Регион">${content.settings.geography}</param>`));
  assert.doesNotMatch(feed, /Годы опыта|Конверсия|Рейтинг|Число отзывов/);
  for (const service of published) {
    assert.ok(feed.includes(`<offer id="${service.legacyId}">`));
    assert.ok(feed.includes(`<price${service.priceMode === 'from' ? ' from="true"' : ''}>${service.priceRub}</price>`));
    assert.ok(feed.includes(`/services/${encodeURIComponent(service.slug)}`));
  }
});

test('anonymous admin and BFF stay protected without changing the authentication implementation', async () => {
  await page('/admin/login');
  const admin = await fetch(`${origin}/admin`, { redirect: 'manual' });
  assert.ok([302, 307].includes(admin.status));
  assert.match(admin.headers.get('location'), /\/admin\/login/);
  for (const route of ['/api/admin/me', '/api/admin/services', '/api/admin/service-categories']) await page(route, 401);
});

test('catalog-dependent routes and feeds fail visibly when API is unavailable', async () => {
  unavailable = true;
  try {
    for (const route of [
      '/',
      '/services',
      '/for-home',
      '/for-business',
      `/services/${published[0].slug}`,
      '/sitemap.xml',
      '/feed/services',
    ]) {
      await page(route, 500);
    }
  } finally {
    unavailable = false;
  }
});

test(
  'simplified admin: retired routes, contact-only settings and inline image uploads',
  { skip: process.env.VIDSAVE_ADMIN_BROWSER_TESTS !== '1', timeout: 360000 },
  async () => {
    const module = process.env.VIDSAVE_PLAYWRIGHT_MODULE
      ? pathToFileURL(process.env.VIDSAVE_PLAYWRIGHT_MODULE).href
      : '@playwright/test';
    const { chromium } = await import(module);
    const browser = await chromium.launch({ headless: false });
    const cdp = await browser.newBrowserCDPSession();
    console.log('Simplified browser PIDs', JSON.stringify((await cdp.send('SystemInfo.getProcessInfo')).processInfo));
    await cdp.detach();
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    context.setDefaultNavigationTimeout(120000);
    context.setDefaultTimeout(60000);
    const screenshots = await mkdtemp(path.join(os.tmpdir(), 'vidsave-simplify-browser-'));
    await context.route('**/*', (r) => (new URL(r.request().url()).origin === origin ? r.continue() : r.abort()));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    try {
      await page.goto(origin + '/admin/login', { waitUntil: 'networkidle' });
      await page.getByRole('textbox', { name: 'Email', exact: true }).fill(testProfile.email);
      await page.getByRole('textbox', { name: 'Пароль', exact: true }).fill('Fixture-password-12345');
      await page.getByRole('button', { name: 'Войти', exact: true }).click();
      await page.waitForURL(origin + '/admin');
      for (const label of ['Страницы сайта', 'Медиа', 'SEO'])
        assert.equal(await page.getByRole('link', { name: label, exact: true }).count(), 0);
      for (const route of ['/admin/pages', '/admin/pages/home', '/admin/media', '/admin/seo'])
        assert.equal((await context.request.get(origin + route)).status(), 404);
      for (const route of ['pages', 'settings', 'seo', 'media'])
        assert.equal((await context.request.get(origin + '/api/admin/cms/' + route)).status(), 404);
      await page.goto(origin + '/admin/home', { waitUntil: 'networkidle' });
      const block = page.locator('[data-block="services"]');
      const switches = block.locator('input[type=checkbox]');
      assert.equal(await switches.count(), published.length);
      await switches.nth(0).press('Space');
      await switches.nth(1).press('Space');
      await block.getByRole('button', { name: /^Ниже/ }).first().click();
      const saveHome = page.waitForResponse(
        (r) => r.url().endsWith('/api/admin/cms/home') && r.request().method() === 'PATCH',
      );
      await page.getByRole('button', { name: 'Сохранить подборку' }).click();
      assert.deepEqual(await (await saveHome).json(), {
        posts: [],
        projects: [],
        services: [published[1].id, published[0].id],
      });
      await page.getByText('Подборка сохранена', { exact: true }).waitFor();
      await page.goto(origin + '/admin/settings', { waitUntil: 'networkidle' });
      assert.equal(await page.locator('h1').innerText(), 'Контакты и услуги');
      assert.equal(await page.locator('input[type=file]').count(), 0);
      assert.equal(await page.locator('.tiptap').count(), 0);
      await page.getByRole('textbox', { name: 'Основной телефон', exact: true }).fill('8-900-777-66-55');
      await page.getByRole('textbox', { name: /Ссылка на профиль MAX/ }).fill('https://max.ru/u/test-profile');
      const contactSave = page.waitForResponse(
        (r) =>
          r.request().method() === 'PATCH' &&
          new URL(r.url()).pathname.replace(/\/$/, '') === '/api/admin/cms/contacts',
      );
      await page.getByRole('button', { name: 'Сохранить', exact: true }).click();
      const savedContacts = await contactSave;
      console.log('Contact save HTTP', savedContacts.status());
      assert.equal(savedContacts.status(), 200, 'Contact save HTTP status');
      await page.getByText('Изменения сохранены', { exact: true }).waitFor();
      assert.equal(adminContacts.phone, '8-900-777-66-55');
      assert.equal(adminContacts.maxUrl, 'https://max.ru/u/test-profile');
      assert.equal(adminContacts.coverHeight, 420);
      assert.equal(adminContacts.mobileCoverHeight, 240);
      assert.equal(adminContacts.galleryRatio, '4/3');
      await page.goto(origin + '/contacts', { waitUntil: 'networkidle' });
      assert.ok(await page.locator('a[href="tel:+79007776655"]').count());
      assert.equal(await page.locator('#contacts a[href="https://max.ru/u/test-profile"]').count(), 1);
      for (const area of ['header', 'footer']) {
        const region = page.locator(area);
        assert.equal(await region.locator('a[href="tel:+79007776655"]').count(), 1);
        assert.equal(await region.locator('a[href="https://max.ru/u/test-profile"] img[src$="/max.svg"]').count(), 1);
        assert.equal(await region.locator('a[href="/contacts#karta"]').count(), 1);
      }
      adminContacts.maxUrl = '';
      await page.setViewportSize({ width: 375, height: 200 });
      await page.goto(origin + '/contacts', { waitUntil: 'networkidle' });
      assert.equal(
        await page.locator('header a[href^="https://max.ru/"], footer a[href^="https://max.ru/"]').count(),
        0,
      );
      const mapRoute = page.getByRole('link', { name: 'Построить маршрут в 2ГИС ↗' });
      assert.equal(await page.locator('iframe').count(), 0, 'Distant map does not load on arrival');
      await mapRoute.scrollIntoViewIfNeeded();
      await page.locator('iframe[src^="https://widgets.2gis.com/"]').waitFor();
      await page.setViewportSize({ width: 1440, height: 1000 });
      for (const kind of ['blog', 'projects']) {
        await page.goto(origin + '/admin/' + kind + '/new', { waitUntil: 'networkidle' });
        await page.getByRole('textbox', { name: 'Заголовок', exact: true }).fill('Запись из браузера ' + kind);
        assert.equal(await page.getByRole('textbox', { name: 'Адрес страницы', exact: true }).count(), 0);
        await page.getByRole('textbox', { name: 'Краткое описание', exact: true }).fill('Описание тестовой записи');
        if (kind === 'blog') {
          await page.locator('.tiptap').fill('Содержимое тестовой статьи');
          await page.getByRole('button', { name: 'Заголовок 2', exact: true }).click();
          assert.equal(await page.locator('.tiptap h2').innerText(), 'Содержимое тестовой статьи');
          await page.getByRole('button', { name: 'Жирный', exact: true }).click();
          await page.locator('.tiptap').press('End');
          await page.locator('.tiptap').pressSequentially(' — выделение');
          assert.ok(await page.locator('.tiptap strong').count());
          await page.locator('input[type=file]').nth(1).setInputFiles(path.resolve('tests/fixtures/upload-16.png'));
          await page.waitForFunction(() => !document.querySelector('[data-media-uploading="true"]'));
          assert.equal(await page.locator('.tiptap img').count(), 1);
          await page.locator('.tiptap img').click();
          await page.getByRole('button', { name: 'Маленькое', exact: true }).click();
          assert.equal(await page.locator('.tiptap img').getAttribute('width'), '320');
          await page.getByRole('textbox', { name: 'Описание изображения', exact: true }).fill('Камера на объекте');
          await page.getByRole('button', { name: 'Удалить изображение из текста', exact: true }).click();
          assert.equal(await page.locator('.tiptap img').count(), 0);
          await page.getByRole('button', { name: 'Отменить', exact: true }).click();
          assert.equal(await page.locator('.tiptap img').count(), 1);
        }
        const input = page.locator('input[type=file]').nth(0);
        await input.setInputFiles(path.resolve('tests/fixtures/upload-32.png'));
        await page.getByRole('button', { name: 'Сохранить', exact: true }).waitFor({ state: 'visible' });
        await page.waitForFunction(() => !document.querySelector('[data-media-uploading="true"]'));
        assert.equal(await page.getByRole('dialog').count(), 0);
        if (kind === 'blog') {
          await page.getByRole('button', { name: 'Предпросмотр', exact: true }).click();
          const preview = page.getByRole('dialog');
          assert.ok(await preview.getByRole('heading', { name: /Содержимое тестовой статьи/ }).count());
          assert.equal(await preview.locator('img').count(), 2, 'Cover and inline image in preview');
          await preview.getByRole('button', { name: 'Закрыть', exact: true }).click();
        }
        await page.getByRole('button', { name: 'Сохранить', exact: true }).click();
        await page.waitForURL((url) => !url.pathname.endsWith('/new'));
        const repo = kind === 'blog' ? adminPosts : adminProjects;
        const item = [...repo.values()][0];
        assert.ok(adminMedia.has(item.coverId));
        assert.match(item.slug, /^zapis-iz-brauzera-/);
        const savedSlug = item.slug;
        await page.getByRole('textbox', { name: 'Заголовок', exact: true }).fill('Новое название');
        await page.getByRole('button', { name: 'Сохранить', exact: true }).click();
        await page.waitForFunction(() => !document.querySelector('button[data-loading]'));
        assert.equal(repo.get(item.id).slug, savedSlug);
        if (kind === 'projects') {
          await page.locator('input[type=file]').nth(1).setInputFiles(path.resolve('tests/fixtures/upload-16.png'));
          await page.waitForFunction(() => !document.querySelector('[data-media-uploading="true"]'));
          await page.getByRole('button', { name: 'Сохранить', exact: true }).click();
          await page.getByText('Изменения сохранены', { exact: true }).last().waitFor();
          assert.equal([...adminProjects.values()][0].galleryIds.length, 1);
        }
      }
      await page.goto(origin + '/admin/blog', { waitUntil: 'networkidle' });
      await page.locator('table').getByRole('button', { name: 'Опубликовать', exact: true }).click();
      await page.locator('table').getByRole('button', { name: 'Скрыть', exact: true }).waitFor();
      assert.equal([...adminPosts.values()][0].status, 'published');
      await page.locator('table').getByRole('button', { name: 'Скрыть', exact: true }).click();
      await page.locator('table').getByRole('button', { name: 'Опубликовать', exact: true }).waitFor();
      assert.equal([...adminPosts.values()][0].status, 'archived');
      await page.locator('table').getByRole('button', { name: 'Удалить', exact: true }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Удалить', exact: true }).click();
      await page.getByText(/Записей пока нет/).waitFor();
      assert.equal(adminPosts.size, 0);
      for (const width of [375, 1440]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.goto(origin + '/admin/settings', { waitUntil: 'networkidle' });
        for (const theme of ['light', 'dark']) {
          if ((await page.locator('html').getAttribute('data-mantine-color-scheme')) !== theme)
            await page.getByRole('button', { name: 'Переключить цветовую тему', exact: true }).click();
          await page.reload({ waitUntil: 'networkidle' });
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
          // Reproduce slow render-blocking styles: hero discovery must not wait for them.
          await page.route('**/*.css', async (route) => {
            const response = await route.fetch();
            await new Promise((resolve) => setTimeout(resolve, 1500));
            await route.fulfill({ response });
          });
          await page.goto(origin + '/', { waitUntil: 'networkidle' });
          await page.unroute('**/*.css');
          const earlyHero = await page.evaluate(() => {
            const resources = performance.getEntriesByType('resource');
            const hero = resources.find((entry) => /\/hero-(light|dark)-\d+\.avif/.test(entry.name));
            const styles = resources.filter((entry) => entry.name.endsWith('.css'));
            return { start: hero?.startTime, cssEnd: Math.min(...styles.map((entry) => entry.responseEnd)) };
          });
          assert.ok(earlyHero.start < earlyHero.cssEnd, 'Hero starts before blocking CSS completes');
          console.log('CSS-independent hero', width, theme, earlyHero);
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false);
          const expectedHero = `/images/home-v2/hero-${theme}-${width <= 960 ? '960' : '1920'}.avif`;
          assert.equal(
            await page.locator('link[rel="preload"][as="image"][type="image/avif"]').getAttribute('href'),
            expectedHero,
          );
          const heroRequests = await page.evaluate(() =>
            performance
              .getEntriesByType('resource')
              .filter((entry) => /\/hero-(light|dark)-\d+\.avif/.test(entry.name))
              .map((entry) => entry.name),
          );
          assert.equal(heroRequests.length, 1, 'Only the visible theme and viewport hero should download');
          assert.ok(heroRequests[0].endsWith(expectedHero));
          const cssBytes = await page.evaluate(() =>
            performance
              .getEntriesByType('resource')
              .filter((entry) => entry.name.includes('/_next/') && entry.name.endsWith('.css'))
              .reduce((sum, entry) => sum + entry.decodedBodySize, 0),
          );
          assert.ok(cssBytes > 0 && cssBytes < 150_000, `Public CSS budget exceeded: ${cssBytes}`);
          console.log('Public CSS bytes', width, theme, cssBytes);
          if (width === 375) {
            await page.getByRole('button', { name: 'Открыть меню', exact: true }).click();
            const drawer = page.getByRole('dialog');
            await drawer.waitFor();
            const box = await drawer.boundingBox();
            assert.ok(box.width > 250 && box.width <= width, 'Mobile drawer remains sized to viewport');
            await page.keyboard.press('Escape');
            await drawer.waitFor({ state: 'hidden' });
          }
          if (process.env.VIDSAVE_AXE_SCRIPT) {
            await page.addScriptTag({ content: await readFile(process.env.VIDSAVE_AXE_SCRIPT, 'utf8') });
            const audit = await page.evaluate(async () => {
              const result = await window.axe.run(document, { runOnly: ['color-contrast'] });
              return result.violations.map((v) => ({
                id: v.id,
                nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })),
              }));
            });
            assert.deepEqual(audit, [], 'Contrast: ' + width + '/' + theme);
          }
          console.log(
            'Hero timing',
            width,
            theme,
            await page.evaluate(() => {
              const nav = performance.getEntriesByType('navigation')[0];
              const image = performance
                .getEntriesByType('resource')
                .find((r) => /hero-(light|dark)-\d+\.avif/.test(r.name));
              return { discoveryAfterFirstByte: image?.startTime - nav.responseStart };
            }),
          );
          await page.screenshot({
            path: path.join(screenshots, 'home-' + width + '-' + theme + '.png'),
            fullPage: true,
          });
          await page.goto(origin + '/admin/settings', { waitUntil: 'networkidle' });
        }
      }
      assert.deepEqual(errors, []);
      console.log('Inline uploads/contact editing/removed sections/themes browser PASS');
      console.log('Browser screenshots', screenshots);
    } catch (e) {
      console.log('Next fixture diagnostics', runtimeOutput.slice(-12000));
      throw e;
    } finally {
      await context.close();
      await browser.close();
      console.log('Simplified browser closed');
    }
  },
);

test('responsive media is smaller, bounded, and withdrawn images remain private after caching', async () => {
  const original = await fetch(origin + '/media/' + mediaId);
  assert.equal(original.status, 200);
  const full = Buffer.from(await original.arrayBuffer());
  const url = origin + '/media/' + mediaId + '?w=384&q=75';
  const resized = await fetch(url);
  assert.equal(resized.status, 200);
  assert.equal(resized.headers.get('cache-control'), 'no-store');
  const bytes = Buffer.from(await resized.arrayBuffer());
  assert.equal((await sharp(bytes).metadata()).width, 384);
  assert.ok(bytes.length < full.length * 0.6);
  assert.deepEqual(Buffer.from(await (await fetch(url)).arrayBuffer()), bytes);
  for (const query of ['?w=99999&q=75', '?w=384&q=1', '?q=75', '?w=384&w=640', '?w=384&file=secret'])
    assert.equal((await fetch(origin + '/media/' + mediaId + query)).status, 400);
  mediaPublished = false;
  try {
    assert.equal((await fetch(url)).status, 404);
    assert.equal((await fetch(origin + '/media/' + mediaId)).status, 404);
  } finally {
    mediaPublished = true;
  }
  assert.equal(
    (await fetch(origin + '/_next/image?url=' + encodeURIComponent('/media/' + mediaId) + '&w=384&q=75')).status,
    400,
  );
  console.log('Media byte comparison', full.length, '->', bytes.length);
});
test('brand icons and web manifest have valid public assets', async () => {
  for (const [file, size] of [
    ['favicon-16x16.png', 16],
    ['favicon-32x32.png', 32],
    ['favicon-96x96.png', 96],
    ['apple-touch-icon.png', 180],
    ['web-app-manifest-192x192.png', 192],
    ['web-app-manifest-512x512.png', 512],
  ]) {
    const r = await fetch(origin + '/' + file);
    assert.equal(r.status, 200);
    const meta = await sharp(Buffer.from(await r.arrayBuffer())).metadata();
    assert.equal(meta.width, size);
    assert.equal(meta.height, size);
  }
  assert.equal((await fetch(origin + '/favicon.ico')).status, 200);
  const manifest = await (await fetch(origin + '/site.webmanifest')).json();
  assert.equal(manifest.name, 'ВИДЕОХРАНИТЕЛЬ');
  assert.equal(manifest.icons.length, 2);
  const html = await page('/');
  assert.match(html, /rel="icon"/);
  assert.match(html, /rel="apple-touch-icon"/);
  assert.match(html, /rel="manifest"/);
  assert.match(html, /images\/brand\/mark.webp/);
  assert.match(html, /images\/brand\/social.jpg/);
});

function jsonLd(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((match) =>
    JSON.parse(match[1]),
  );
}
test('FAQ schema matches rendered answers and contact address follows current settings', async () => {
  const catalog = '/videonablyudenie/komplekty';
  const seen = new Set();
  for (const route of [
    '/',
    '/for-home',
    '/for-business',
    '/videonablyudenie',
    '/kondicionery',
    '/elektromontazh',
    catalog,
    ...['4g-lite', 'byudzhetnyj', 'dostupnaya-bezopasnost', 'gotovoe-reshenie', 'maksimum-detalej'].map(
      (slug) => catalog + '/' + slug,
    ),
  ]) {
    const html = await page(route);
    const faq = jsonLd(html).find((item) => item['@type'] === 'FAQPage');
    assert.ok(faq?.mainEntity.length, route);
    for (const item of faq.mainEntity) {
      assert.equal(item['@type'], 'Question');
      for (const value of [item.name, item.acceptedAnswer.text]) {
        assert.ok(!seen.has(value), route + ' repeated FAQ: ' + value);
        seen.add(value);
      }
      assert.equal(item.acceptedAnswer['@type'], 'Answer');
      // Exclude JSON-LD and RSC scripts: answers must exist in visible/expandable HTML too.
      const visible = html.replace(/<script[\s\S]*?<\/script>/g, '');
      assert.ok(visible.includes(item.name), route + ' question');
      assert.ok(visible.includes(item.acceptedAnswer.text), route + ' answer');
    }
  }
  const original = adminContacts.address;
  try {
    adminContacts.address = 'Россия, 650000, г. Проверочный, ул. Новая, д. 2';
    const business = jsonLd(await page('/')).find((item) => item['@type'] === 'LocalBusiness');
    assert.equal(business.address.addressCountry, 'RU');
    assert.equal(business.address.addressLocality, 'Проверочный');
    assert.equal(business.address.streetAddress, 'ул. Новая, д. 2');
    assert.equal(business.address.postalCode, '650000');
    assert.equal(business.priceRange, undefined);
    adminContacts.address = 'Адрес уточняется';
    const changed = jsonLd(await page('/')).find((item) => item['@type'] === 'LocalBusiness');
    assert.deepEqual(changed.address, { '@type': 'PostalAddress', name: 'Адрес уточняется' });
  } finally {
    adminContacts.address = original;
  }
});
test('new service schemas use live prices and disappear after withdrawal', async () => {
  const service = {
    ...published[0],
    id: 'future-service',
    legacyId: null,
    slug: 'future-service',
    name: 'Новая услуга',
    priceMode: 'fixed',
    priceRub: '1250.50',
    status: 'published',
  };
  records.push(service);
  try {
    for (const mode of ['fixed', 'from', 'on_request']) {
      service.priceMode = mode;
      const schema = jsonLd(await page('/services/future-service')).find((item) => item['@type'] === 'Service');
      assert.equal(schema.name, service.name);
      assert.equal(schema.url, 'https://recsave.ru/services/future-service');
      assert.equal(schema.provider['@id'], 'https://recsave.ru/#business');
      assert.ok(schema.image.startsWith('https://'));
      if (mode === 'fixed') {
        assert.equal(schema.offers.price, '1250.50');
        assert.equal(schema.offers.priceCurrency, 'RUB');
      } else if (mode === 'from') {
        assert.equal(schema.offers.priceSpecification.minPrice, '1250.50');
        assert.equal(schema.offers.price, undefined);
      } else assert.equal(schema.offers, undefined);
    }
    service.priceMode = 'fixed';
    service.priceRub = null;
    assert.equal(
      jsonLd(await page('/services/future-service')).find((item) => item['@type'] === 'Service').offers,
      undefined,
    );
    service.status = 'hidden';
    await page('/services/future-service', 404);
    assert.ok(!(await page('/sitemap.xml')).includes('future-service'));
  } finally {
    records.splice(records.indexOf(service), 1);
  }
});
test('new blog and portfolio schemas follow publication, edits, media and deletion', async () => {
  const title = 'Новая запись </script><script>alert(1)</script>';
  for (const [kind, route, type] of [
    ['posts', '/blog', 'BlogPosting'],
    ['projects', '/projects', 'CreativeWork'],
  ]) {
    const item = {
      id: 'future-' + kind,
      slug: 'future-' + kind,
      title,
      excerpt: 'Описание',
      status: 'draft',
      seoTitle: null,
      seoDescription: null,
      coverId: mediaId,
      coverUrl: '/media/' + mediaId,
      ogImageUrl: null,
      body: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Содержимое записи' }] }] },
      categories: [],
      services: [published[0]],
      galleryIds: [mediaId],
      publishedAt: '2026-10-01T10:00:00.000Z',
      createdAt: '2026-10-01T09:00:00.000Z',
      updatedAt: '2026-10-02T11:00:00.000Z',
    };
    if (kind === 'posts') {
      const paragraph = (text) => ({ type: 'paragraph', content: [{ type: 'text', text }] });
      const cell = (type, text, attrs = {}) => ({ type, attrs, content: [paragraph(text)] });
      item.body = {
        type: 'doc',
        content: [
          { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Раздел статьи' }] },
          {
            type: 'orderedList',
            attrs: { start: 5 },
            content: [{ type: 'listItem', content: [paragraph('Пятый пункт')] }],
          },
          {
            type: 'table',
            content: [
              { type: 'tableRow', content: [cell('tableHeader', 'Услуга'), cell('tableHeader', 'Цена')] },
              { type: 'tableRow', content: [cell('tableCell', 'Монтаж'), cell('tableCell', '100')] },
            ],
          },
          {
            type: 'table',
            content: [
              {
                type: 'tableRow',
                content: [cell('tableHeader', 'Общий заголовок', { rowspan: 2 }), cell('tableHeader', 'Колонка')],
              },
              { type: 'tableRow', content: [cell('tableCell', 'Значение')] },
            ],
          },
        ],
      };
    }
    publicContent[kind].push(item);
    const url = route + '/' + item.slug;
    try {
      await page(url, 404);
      item.status = 'published';
      const html = await page(url);
      const schema = jsonLd(html).find((entry) => entry['@type'] === type);
      assert.equal(schema.headline || schema.name, title);
      assert.equal(schema.datePublished, item.publishedAt);
      assert.equal(schema.dateModified, item.updatedAt);
      assert.equal(schema.url, 'https://recsave.ru' + url);
      assert.ok(JSON.stringify(schema.image).includes('https://recsave.ru/media/'));
      assert.ok(!html.includes('<script>alert(1)</script>'));
      if (kind === 'posts') {
        const article = html.match(/<article id="article">([\s\S]*?)<\/article>/)?.[1];
        assert.equal(schema['@id'], schema.url + '#article');
        assert.ok(article, 'Blog content has an article landmark');
        assert.equal((article.match(/<h1[ >]/g) || []).length, 1);
        assert.ok(article.includes('<time dateTime=') || article.includes('<time datetime='));
        assert.match(article, /<h2><span>Раздел статьи<\/span><\/h2>/);
        assert.match(article, /<ol start="5">/);
        assert.match(article, /<thead><tr><th scope="col">/);
        assert.match(article, /<\/thead><tbody><tr><td>/);
        assert.match(article, /<table><tbody><tr><th rowSpan="2">/i);
        assert.ok(!article.includes('Другие материалы'));
        assert.ok(!article.includes('id="request"'));
      }
      const crumbs = jsonLd(html).find((entry) => entry['@type'] === 'BreadcrumbList');
      assert.equal(crumbs.itemListElement.at(-1).item, schema.url);
      const list = jsonLd(await page(route)).find((entry) => entry['@type'] === 'ItemList');
      assert.equal(list.itemListElement[0].url, schema.url);
      assert.ok((await page('/sitemap.xml')).includes(item.slug));
      assert.ok((await page('/sitemap')).includes(`href="${url}"`));
      item.title = 'Обновлено';
      item.updatedAt = '2026-10-03T11:00:00.000Z';
      const updated = jsonLd(await page(url)).find((entry) => entry['@type'] === type);
      assert.equal(updated.headline || updated.name, 'Обновлено');
      assert.equal(updated.dateModified, item.updatedAt);
      item.status = 'archived';
      await page(url, 404);
      assert.ok(!(await page('/sitemap.xml')).includes(item.slug));
      assert.ok(!(await page('/sitemap')).includes(`href="${url}"`));
    } finally {
      publicContent[kind].splice(publicContent[kind].indexOf(item), 1);
    }
    await page(url, 404);
  }
});

test('static preview optimization reduces transferred bytes without changing dimensions', async () => {
  for (const name of ['preview-home', 'preview-business']) {
    const request = async (q) => {
      const response = await fetch(
        origin + '/_next/image?url=' + encodeURIComponent('/images/media-pack/' + name + '.webp') + '&w=640&q=' + q,
        { headers: { accept: 'image/webp' } },
      );
      assert.equal(response.status, 200);
      return Buffer.from(await response.arrayBuffer());
    };
    const before = await request(75),
      after = await request(60);
    assert.equal((await sharp(after).metadata()).width, (await sharp(before).metadata()).width);
    assert.ok(after.length < before.length * 0.9, name + ': ' + before.length + ' -> ' + after.length);
    console.log('Preview bytes', name, before.length, '->', after.length);
  }
});

test(
  'Metrica and optional GA4 queue one view per navigation and count confirmed leads only',
  { skip: process.env.VIDSAVE_HOME_BROWSER_TESTS !== '1', timeout: 100000 },
  async () => {
    const { chromium } = await import('@playwright/test');
    const browser = await chromium.launch({ headless: false });
    const fixtureOrigin = origin;
    try {
      // Exercise the production host guard, routing every site request to the isolated fixture.
      const origin = 'https://recsave.ru';
      const tab = await browser.newPage({ serviceWorkers: 'block' });
      const id = Number(content.settings.analyticsId);
      const gaId = 'G-G5YXEJ834X';
      let googleLoads = 0;
      const google = () => tab.evaluate(() => (window.dataLayer || []).map((args) => Array.from(args)));
      let loads = 0,
        submitted = 0;
      await tab.route('**/*', async (route) => {
        const url = new URL(route.request().url());
        if (url.href === 'https://www.googletagmanager.com/gtag/js?id=' + gaId) {
          googleLoads++;
          return route.fulfill({ contentType: 'application/javascript', body: '/* test */' });
        }
        if (url.href === 'https://mc.yandex.ru/metrika/tag.js?id=' + id) {
          loads++;
          // Keep the loader stub in place to observe the queue. No traffic goes to Yandex.
          return route.fulfill({ contentType: 'application/javascript', body: '/* test */' });
        }
        if (url.origin !== origin) return route.abort();
        if (url.pathname === '/api/leads') {
          if (route.request().method() === 'GET')
            return route.fulfill({ json: { enabled: true, policyVersion: 'v1' } });
          submitted++;
          return route.fulfill({ status: submitted === 1 ? 500 : 201, json: { accepted: submitted > 1 } });
        }
        const response = await route.fetch({ url: fixtureOrigin + url.pathname + url.search, maxRedirects: 0 });
        return route.fulfill({ response });
      });
      await tab.goto(origin + '/sitemap');
      const banner = tab.getByRole('complementary', { name: 'Файлы cookie' });
      await banner.waitFor();
      assert.equal(googleLoads, 0);
      assert.equal(await banner.getByRole('button').count(), 1);
      assert.doesNotMatch(await banner.innerText(), /Google Analytics/i);
      await banner.getByRole('link', { name: 'Настройки' }).click();
      await tab.waitForURL(origin + '/privacy#analytics');
      await tab.locator('#analytics').getByText('Отказаться').click();
      await tab.goto(origin + '/sitemap');
      await tab.reload();
      await tab.waitForFunction(() => window.ym?.a?.length >= 2);
      assert.equal(await banner.count(), 0);
      assert.equal(googleLoads, 0);
      assert.deepEqual(await google(), []);
      await tab.evaluate(() => localStorage.removeItem('vidsave_ga4_v1'));
      loads = 0;
      await tab.reload();
      await banner.getByRole('button', { name: 'Хорошо', exact: true }).click();
      await tab.waitForFunction(() => window.dataLayer?.length >= 4);
      assert.equal(await banner.count(), 0);
      assert.equal(await tab.evaluate(() => localStorage.getItem('vidsave_ga4_v1')), 'granted');
      assert.equal(await tab.locator('#request a[href^="https://max.ru/"]').count(), 0);
      assert.match(await tab.locator('#request').innerText(), /MAX · \+7 /);
      for (const theme of ['light', 'dark']) {
        const colors = await tab
          .locator('#directory a')
          .first()
          .evaluate((el, scheme) => {
            document.documentElement.setAttribute('data-mantine-color-scheme', scheme);
            const selection = getComputedStyle(el, '::selection');
            return [selection.backgroundColor, selection.color];
          }, theme);
        assert.deepEqual(
          colors,
          theme === 'dark' ? ['rgb(121, 206, 255)', 'rgb(7, 22, 43)'] : ['rgb(23, 73, 199)', 'rgb(255, 255, 255)'],
        );
      }
      const queue = () => tab.evaluate(() => window.ym.a);
      await tab.waitForFunction(() => window.ym?.a?.length >= 2);
      const [[counter, command, options], first] = await queue();
      assert.equal(counter, id);
      assert.equal(command, 'init');
      for (const option of ['ssr', 'defer', 'webvisor', 'clickmap', 'accurateTrackBounce', 'trackLinks', 'disableYtm'])
        assert.equal(options[option], true);
      assert.equal(options.ecommerce, false);
      assert.deepEqual(first.slice(0, 3), [id, 'hit', origin + '/sitemap']);
      await tab.locator('#directory a[href="/services"]').first().click();
      await tab.waitForFunction(() => window.ym?.a?.length === 3);
      await tab.evaluate(() => {
        history.pushState(null, '', '/services?page=2&search=private-search');
      });
      await tab.waitForFunction(() => window.ym?.a?.length === 4);
      await tab.evaluate(() => {
        location.hash = 'request';
      });
      const form = tab.locator('form[aria-label="Форма заявки"]');
      assert.ok(await form.evaluate((el) => el.classList.contains('ym-hide-content')));
      assert.equal(
        await form
          .locator('input:not([type=hidden],[type=checkbox],.ym-disable-keys),textarea:not(.ym-disable-keys)')
          .count(),
        0,
      );
      await form.locator('input[autocomplete="name"]').fill('Test Person');
      await form.locator('input[type="tel"]').fill('+79001234567');
      await form.locator('textarea').fill('private-message');
      await form.locator('input[type="checkbox"]').check();
      await form.locator('button[type="submit"]').click();
      await form.getByRole('alert').waitFor();
      assert.deepEqual(
        (await queue()).slice(4).map((e) => e[2]),
        ['lead_start', 'lead_submit', 'lead_error'],
      );
      await form.locator('button[type="submit"]').click();
      await tab
        .getByText(/Заявка сохранена/)
        .first()
        .waitFor();
      await tab.evaluate(() => {
        for (const selector of [
          '#request a[href^="tel:"]',
          '#request a[href^="https://t.me/"]',
          '#request a[href^="mailto:"]',
        ]) {
          const link = document.querySelector(selector);
          link.addEventListener('click', (e) => e.preventDefault(), { once: true });
          link.click();
        }
        const a = document.createElement('a');
        a.addEventListener('click', (e) => e.preventDefault());
        document.body.append(a);
        for (const href of [
          '#request',
          '#request-installation',
          '/contacts#karta',
          'https://2gis.ru/kemerovo/directions/points/',
          'https://vk.com/test',
          'https://www.avito.ru/test',
          'https://max.ru/u/test',
          'https://max.ru.example.org/u/test',
        ]) {
          a.href = href;
          a.click();
        }
        a.remove();
      });
      const events = await queue();
      assert.equal(loads, 1);
      assert.deepEqual(
        events.slice(2).map((e) => e.slice(0, 3)),
        [
          [id, 'hit', origin + '/services'],
          [id, 'hit', origin + '/services?page=2'],
          [id, 'reachGoal', 'lead_start'],
          [id, 'reachGoal', 'lead_submit'],
          [id, 'reachGoal', 'lead_error'],
          [id, 'reachGoal', 'lead_submit'],
          [id, 'reachGoal', 'lead_success'],
          [id, 'reachGoal', 'phone_click'],
          [id, 'reachGoal', 'telegram_click'],
          [id, 'reachGoal', 'email_click'],
          [id, 'reachGoal', 'request_click'],
          [id, 'reachGoal', 'request_click'],
          [id, 'reachGoal', 'map_click'],
          [id, 'reachGoal', 'route_click'],
          [id, 'reachGoal', 'vk_click'],
          [id, 'reachGoal', 'avito_click'],
          [id, 'reachGoal', 'max_click'],
        ],
      );
      assert.equal(events[2][3].referer, origin + '/sitemap');
      assert.doesNotMatch(JSON.stringify(events), /Test Person|79001234567|private-message|private-search/);
      await tab.evaluate(() => {
        history.pushState(null, '', '/blog/test?email=private-mail&search=private-search');
      });
      await tab.waitForFunction(() => window.ym.a.at(-1)[1] === 'hit');
      await tab.evaluate(() => {
        const a = document.createElement('a');
        a.href = '/services/test';
        a.onclick = (event) => event.preventDefault();
        document.body.append(a);
        a.click();
        a.remove();
      });
      const ga = await google();
      assert.equal(googleLoads, 1);
      assert.deepEqual(
        ga.filter(([cmd]) => cmd === 'config').map(([, stream, opts]) => [stream, opts.send_page_view]),
        [[gaId, false]],
      );
      const sent = ga.filter(([cmd]) => cmd === 'event');
      assert.deepEqual(
        sent.filter(([, name]) => name === 'page_view').map(([, , params]) => params.page_location),
        ['/sitemap', '/services', '/services?page=2', '/blog/test'].map((path) => origin + path),
      );
      assert.deepEqual(
        sent.filter(([, name]) => name !== 'page_view').map(([, name]) => name),
        (await queue())
          .filter(([, cmd]) => cmd === 'reachGoal')
          .map(([, , name]) => (name === 'lead_success' ? 'generate_lead' : name)),
      );
      assert.equal(sent.at(-1)[1], 'article_to_service');
      assert.ok(sent.every(([, , params]) => params.send_to === gaId));
      assert.doesNotMatch(
        JSON.stringify(ga),
        /Test Person|79001234567|private-message|private-search|private-mail|mailto:|tel:/,
      );
      await tab.goto(origin + '/videonablyudenie/komplekty/4g-lite');
      await tab.waitForFunction(() => window.dataLayer?.some((a) => a[1] === 'kit_view'));
      await tab.locator('a[data-kit="4g-lite"]').first().click();
      for (const goal of ['kit_view', 'kit_request']) {
        assert.ok(
          (await queue()).some(
            ([, cmd, name, params]) => cmd === 'reachGoal' && name === goal && params?.kit_slug === '4g-lite',
          ),
          goal,
        );
        assert.ok(
          (await google()).some(
            ([cmd, name, params]) => cmd === 'event' && name === goal && params?.kit_slug === '4g-lite',
          ),
          goal,
        );
      }
      await tab.goto(origin + '/privacy');
      await tab.getByText('Отозвать согласие').click();
      const before = await google();
      await tab.evaluate(() => history.pushState(null, '', '/contacts'));
      await tab.waitForFunction(() => window.ym.a.at(-1)[2] === location.href);
      assert.deepEqual(await google(), before);
      assert.equal(await tab.evaluate((id) => window['ga-disable-' + id], gaId), true);
      const count = loads;
      await tab.goto(origin + '/admin/login');
      assert.equal(await tab.evaluate(() => typeof window.ym), 'undefined');
      assert.equal(await tab.evaluate(() => typeof window.gtag), 'undefined');
      assert.equal(loads, count);
      // Drain in-flight fixture requests (including the favicon) before browser.close disposes route.fetch.
      await tab.unrouteAll({ behavior: 'wait' });
    } finally {
      await browser.close();
    }
  },
);

test(
  'kit coverage, card target and smooth FAQ opening and closing on kits and services',
  { skip: process.env.VIDSAVE_HOME_BROWSER_TESTS !== '1', timeout: 90000 },
  async () => {
    const { chromium } = await import('@playwright/test');
    const browser = await chromium.launch({ headless: false });
    try {
      const tab = await browser.newPage({ reducedMotion: 'no-preference' });
      await tab.route('**/*', (route) =>
        new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
      );
      const catalog = origin + '/videonablyudenie/komplekty';
      await tab.goto(catalog);
      const plan = tab.locator('section[aria-label="Пример размещения камер"]');
      for (const [n, matches] of [
        [4, 1],
        [1, 1],
        [2, 3],
      ]) {
        await plan.getByRole('button', { name: new RegExp('^' + n + ' ') }).click();
        await tab.waitForFunction(
          (count) => document.querySelectorAll('section[aria-label="Пример размещения камер"] li').length === count,
          n,
        );
        assert.equal(await plan.locator('a').count(), matches);
        const marker = plan.getByRole('button', { name: 'Камера ' + n + ' —' });
        await marker.click();
        assert.equal(await plan.locator('li button').last().getAttribute('aria-pressed'), 'true');
        await plan.locator('li button').last().click();
        assert.equal(await marker.getAttribute('aria-pressed'), 'false');
      }
      const question = tab.locator('main details').filter({ hasText: 'На сколько дней хватит памяти' }).first();
      const heights = await question.evaluate(async (element) => {
        const summary = element.querySelector('summary');
        const height = () => element.getBoundingClientRect().height;
        const closed = height();
        summary.click();
        await Promise.all(element.getAnimations().map((animation) => animation.finished));
        const open = height();
        summary.click();
        const animation = element.getAnimations()[0];
        const end = parseFloat(animation.effect.getKeyframes().at(-1).height);
        await animation.finished;
        return { closed, open, end };
      });
      assert.ok(heights.open > heights.closed && Math.abs(heights.end - heights.closed) < 1);
      const card = tab.locator('article:has(a[data-kit="byudzhetnyj"])').first();
      await card.locator('p').evaluate((node) => node.scrollIntoView({ block: 'center', behavior: 'instant' }));
      const box = await card.locator('p').boundingBox();
      await tab.mouse.click(box.x + 20, box.y + 5);
      await tab.waitForURL(catalog + '/byudzhetnyj');

      await tab.goto(origin + '/services/ustanovka-ip-kamer');
      const answer = tab.locator('main details:not([open])').first();
      await answer.scrollIntoViewIfNeeded();
      const sizes = await answer.evaluate(async (details) => {
        await document.fonts.ready;
        const height = () => details.getBoundingClientRect().height;
        const toggle = async () => {
          details.querySelector('summary').click();
          const animation = details.getAnimations()[0];
          animation.currentTime = animation.effect.getTiming().duration / 4;
          const during = height();
          await animation.finished;
          return { during, after: height() };
        };
        return { closed: height(), opening: await toggle(), closing: await toggle() };
      });
      const { closed, opening, closing } = sizes;
      assert.ok(opening.during > closed && opening.during < opening.after);
      assert.ok(closing.during < opening.after && closing.during > closed);
      assert.ok(Math.abs(closing.after - closed) < 1);
    } finally {
      await browser.close();
    }
  },
);

test(
  'home redesign: responsive themes, navigation, semantics and image budget',
  { skip: process.env.VIDSAVE_HOME_BROWSER_TESTS !== '1', timeout: 240000 },
  async () => {
    const { chromium } = await import('@playwright/test');
    const browser = await chromium.launch({ headless: false });
    const cdp = await browser.newBrowserCDPSession();
    console.log('Home browser PIDs', JSON.stringify((await cdp.send('SystemInfo.getProcessInfo')).processInfo));
    await cdp.detach();
    const screenshots = await mkdtemp(path.join(os.tmpdir(), 'vidsave-home-redesign-'));
    try {
      for (const width of [1280, 390, 768, 320])
        for (const theme of ['light', 'dark']) {
          const context = await browser.newContext({ viewport: { width, height: width > 1000 ? 760 : 1000 } });
          await context.addInitScript((theme) => {
            localStorage.setItem('vidsave_theme', theme);
            window.__homeMetrics = { cls: 0, lcp: 0 };
            new PerformanceObserver((list) => {
              for (const e of list.getEntries()) if (!e.hadRecentInput) window.__homeMetrics.cls += e.value;
            }).observe({ type: 'layout-shift', buffered: true });
            new PerformanceObserver((list) => {
              window.__homeMetrics.lcp = list.getEntries().at(-1)?.startTime || 0;
            }).observe({ type: 'largest-contentful-paint', buffered: true });
          }, theme);
          await context.route('**/*', (route) =>
            new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
          );
          const page = await context.newPage();
          const errors = [];
          page.on('pageerror', (e) => errors.push(e.message));
          const response = await page.goto(origin + '/', { waitUntil: 'networkidle', timeout: 90000 });
          assert.equal(response.status(), 200);
          await page.evaluate(() => document.fonts.ready);
          assert.equal(await page.locator('h1').count(), 1);
          assert.match(await page.locator('h1').innerText(), /Видеонаблюдение,\s+кондиционеры\s+и электромонтаж/i);
          assert.equal(await page.locator('main').count(), 1);
          assert.equal(await page.locator('#solutions h2').count(), 3);
          assert.equal(await page.locator('html').getAttribute('data-mantine-color-scheme'), theme);
          assert.equal(
            await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1),
            false,
            `Overflow at ${width} ${theme}`,
          );
          const expected = `/images/home-v2/hero-${theme}-${width <= 960 ? 960 : 1920}.avif`;
          const resources = await page.evaluate(() =>
            performance
              .getEntriesByType('resource')
              .map((e) => ({ name: e.name, bytes: e.encodedBodySize, decoded: e.decodedBodySize })),
          );
          const heroes = resources.filter((e) => /\/hero-(light|dark)-\d+\.(avif|webp)/.test(e.name));
          assert.equal(heroes.length, 1, 'Download only the selected theme/size, without duplicate fallback');
          assert.ok(heroes[0].name.endsWith(expected));
          assert.ok(heroes[0].bytes > 0 && heroes[0].bytes < 100000);
          const cssBytes = resources.filter((e) => /\.css/.test(e.name)).reduce((sum, e) => sum + e.decoded, 0);
          assert.ok(cssBytes < 150000, `CSS budget: ${cssBytes}`);
          const heroBox = await page.locator('#home').boundingBox();
          assert.ok(Math.abs(heroBox.y) <= 1, 'Hero background continues behind header');
          const headerBox = await page.locator('header').boundingBox();
          const titleBox = await page.locator('h1').boundingBox();
          assert.ok(titleBox.y >= headerBox.height, 'Title clears header');
          if (process.env.VIDSAVE_AXE_SCRIPT) {
            await page.addScriptTag({ content: await readFile(process.env.VIDSAVE_AXE_SCRIPT, 'utf8') });
            const violations = await page.evaluate(async () =>
              (
                await window.axe.run(
                  { include: ['header', '#home', '#solutions'] },
                  { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } },
                )
              ).violations.map((v) => ({
                id: v.id,
                impact: v.impact,
                nodes: v.nodes.map((n) => ({ target: n.target, failureSummary: n.failureSummary })),
              })),
            );
            assert.deepEqual(violations, [], 'Home accessibility: ' + JSON.stringify(violations));
          }
          if (width === 1280 || width === 390)
            await page.screenshot({ path: path.join(screenshots, `home-${width}-${theme}.png`) });
          console.log(
            'Home metrics',
            width,
            theme,
            JSON.stringify({
              ...(await page.evaluate(() => window.__homeMetrics)),
              heroBytes: heroes[0].bytes,
              cssBytes,
            }),
          );
          if (width === 1280) {
            const services = page.locator('header summary').filter({ hasText: 'Услуги' });
            const cities = page.locator('header summary').filter({ hasText: 'Города выезда' });
            await services.hover();
            await page.locator('header details[open] a[href="/for-home"]').waitFor();
            await cities.hover();
            await page.locator('header details[open] a[href="/goroda/topki"]').waitFor();
            assert.equal(await page.locator('header details[open]').count(), 1);
            await page.keyboard.press('Escape');
            assert.equal(await page.locator('header details[open]').count(), 0);
            await services.hover();
            await page.locator('header details[open] a[href="/for-home"]').click();
            await page.waitForURL(origin + '/for-home');
            assert.equal(await page.locator('header details[open]').count(), 0);
            await page.goto(origin + '/', { waitUntil: 'networkidle' });
          } else {
            await page.getByRole('button', { name: 'Открыть меню', exact: true }).click();
            await page.getByRole('dialog').waitFor();
            await page.keyboard.press('Escape');
            await page.getByRole('dialog').waitFor({ state: 'hidden' });
          }
          await page.getByRole('button', { name: 'Переключить цветовую тему', exact: true }).click();
          assert.equal(
            await page.locator('html').getAttribute('data-mantine-color-scheme'),
            theme === 'light' ? 'dark' : 'light',
          );
          await page.locator('#home a[href="#request"]').click();
          await page.waitForURL(origin + '/#request');
          await page.locator('#request').waitFor();
          assert.deepEqual(errors, []);
          await context.close();
        }
      console.log('Home screenshots', screenshots);
    } finally {
      await browser.close();
    }
  },
);

test('service copy, diagram and FAQ come from the API, including edits and removal', async () => {
  const camera = published.find((item) => item.slug === 'ustanovka-ip-kamer');
  const previous = camera.pageContent;
  try {
    camera.pageContent = structuredClone(previous);
    const view = camera.pageContent.presentation;
    view.heading = 'Монтаж у ворот';
    view.diagram.points[1].text = 'Пояснение с сервера';
    view.stages[0].title = 'Этап из базы';
    camera.pageContent.faq[0].text = 'Новый ответ';
    const html = await page('/services/' + camera.slug);
    const main = html.split('</main>')[0];
    for (const text of [
      'Пояснение из редактора',
      '<h1>Монтаж у ворот</h1>',
      'Пояснение с сервера',
      'Этап из базы',
      'Новый ответ',
    ])
      assert.ok(main.includes(text), text);
    assert.equal((main.match(/name="camera-zone"/g) ?? []).length, 4);
    for (let i = 0; i < 4; i++) {
      assert.ok(main.includes('for="zone-' + i + '"'));
      assert.ok(main.includes('id="zone-info-' + i + '"'));
    }
    const faq = jsonLd(html).filter((entry) => entry['@type'] === 'FAQPage');
    assert.equal(faq.length, 1);
    const rendered = [...main.matchAll(/<summary>([^<]+)<\/summary><p>([^<]+)<\/p>/g)].map((match) => match.slice(1));
    assert.equal(rendered.length, 6);
    assert.deepEqual(
      rendered,
      faq[0].mainEntity.map((item) => [item.name, item.acceptedAnswer.text]),
    );
    view.diagram.key = 'rack';
    assert.ok((await page('/services/' + camera.slug)).includes('services-guides/rack.svg'));
    view.diagram = null;
    view.stages = [];
    camera.pageContent.faq = [];
    const cleared = await page('/services/' + camera.slug);
    assert.doesNotMatch(cleared, /camera-zone-title|Этап из базы|FAQPage/);
  } finally {
    camera.pageContent = previous;
  }
});

test('each published service has its own interactive illustration, four steps and distinct FAQ', async () => {
  const pictures = new Set();
  const questions = new Set();
  for (const service of published) {
    const main = (await page('/services/' + service.slug)).split('</main>')[0];
    const art = main
      .match(/(\/images\/(?:services-guides\/)?[a-z0-9-]+\.svg)/g)
      ?.find((path) => path.includes('/services-guides/') || path.endsWith('ip-camera-zones.svg'));
    assert.ok(art, service.slug);
    assert.ok(!pictures.has(art), art);
    pictures.add(art);
    const svg = await readFile('public' + art, 'utf8');
    assert.ok(svg.includes('viewBox="0 0 720 452"'), art);
    assert.equal((main.match(/data-pin="/g) ?? []).length, 4);
    const steps = main.split('aria-labelledby="camera-steps"')[1]?.split('</section>')[0];
    assert.equal(steps?.match(/<li>/g)?.length, 4, service.slug);
    const faq = jsonLd(main).find((item) => item['@type'] === 'FAQPage');
    assert.ok(faq?.mainEntity.length >= 5, service.slug);
    for (const { name, acceptedAnswer } of faq.mainEntity) {
      assert.ok(!questions.has(name), name);
      questions.add(name);
      assert.ok(main.includes('<summary>' + name + '</summary><p>' + acceptedAnswer.text + '</p>'), name);
    }
  }
});

test('Business feed publishes exact, current tariffs and keeps the original feed independent', async () => {
  const camera = published.find((item) => item.slug === 'ustanovka-ip-kamer');
  const snapshot = { ...camera };
  const fixed = published.find((item) => item.priceMode === 'fixed' && item !== camera);
  const oldMode = fixed.priceMode;
  try {
    camera.tariffs = [
      { label: 'До 3 м включительно', priceRub: '2800' },
      { label: 'Выше 3 м и до 5 м включительно', priceRub: '3500' },
    ];
    camera.description = 'Вход & зал <A>';
    const path = '/feed/yandex-business.xml';
    const feed = await page(path);
    assert.ok(feed.includes('Вход &amp; зал &lt;A&gt;'));
    assert.match(feed, /<vendor>[^<]+<\/vendor>/);
    assert.ok(feed.includes('<url>https://recsave.ru/services/' + fixed.slug + '</url>'));
    assert.doesNotMatch(feed, /fixture-hidden|fixture-draft|from="true"/);
    const offers = [...feed.matchAll(/<offer id="([^"]+)">([\s\S]*?)<\/offer>/g)];
    assert.equal(offers.length, new Set(offers.map((m) => m[1])).size);
    assert.equal(offers.filter((m) => m[2].includes('/services/' + camera.slug + '</url>')).length, 2);
    for (const item of published.filter((s) => s !== camera && s.priceMode !== 'fixed'))
      assert.ok(!feed.includes('/services/' + item.slug + '</url>'));
    assert.match(await page('/services/' + camera.slug), /6.300 ₽/u);
    camera.tariffs[1].priceRub = '3700';
    fixed.priceMode = 'on_request';
    const updated = await page(path);
    assert.ok(updated.includes('<price>3700</price>'));
    assert.ok(!updated.includes('/services/' + fixed.slug + '</url>'));
    assert.match(await page('/services/' + camera.slug), /6.500 ₽/u);
  } finally {
    delete camera.tariffs;
    Object.assign(camera, snapshot);
    fixed.priceMode = oldMode;
  }
});
