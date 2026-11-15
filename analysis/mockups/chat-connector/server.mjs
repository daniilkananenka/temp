// Прототип варианта 2: свой чат на сайте + коннектор к открытым линиям Битрикс24.
// Запуск: PUBLIC_URL=https://<туннель> node server.mjs   → сайт на http://localhost:8790
// Без зависимостей. Состояние (токены, переписка) в data.json, секреты приложения в secrets.json.

import http from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8790);
let PUBLIC_URL = (process.env.PUBLIC_URL || '').replace(/\/$/, '');
// Адрес туннеля узнаём из первого запроса, пришедшего не с localhost (VS Code Dev Tunnels, ngrok и т. п.)
function learnPublic(req) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || '';
  if (!PUBLIC_URL && host && !/^(localhost|127\.0\.0\.1)(:|$)/.test(host)) {
    PUBLIC_URL = `https://${host.split(',')[0].trim()}`;
    log('публичный адрес:', PUBLIC_URL);
  }
}
const CONNECTOR = 'amina_site_chat';
// Отдельный чат на каждый заказ (ORDER_THREADS=1) или один чат с клиентом и ссылками на сделки (по умолчанию)
const ORDER_THREADS = process.env.ORDER_THREADS === '1';
// Присоединять переписку гостя к клиенту после входа (MERGE_GUEST=1). По умолчанию выключено:
// на общем компьютере в историю клиента попала бы чужая переписка.
const MERGE_GUEST = process.env.MERGE_GUEST === '1';
const DATA_FILE = path.join(DIR, 'data.json');
const SECRETS_FILE = path.join(DIR, 'secrets.json');

const USERS = {
  ivan: { id: 101, name: 'Иван', lastName: 'Петров', email: 'ivan.petrov@example.com', phone: '+375291111111', org: 'ООО «Ромашка-Агро»', unp: '190000001' },
  olga: { id: 102, name: 'Ольга', lastName: 'Смирнова', email: 'olga.smirnova@example.com', phone: '+375332222222', org: 'ИП Смирнова О. В.', unp: '290000002' },
};

// ---------- состояние ----------
let state = { auth: null, appToken: null, line: null, chats: {} };
try { state = { ...state, ...JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) }; } catch {}
let saveTimer = null;
function save() { clearTimeout(saveTimer); saveTimer = setTimeout(() => writeFile(DATA_FILE, JSON.stringify(state, null, 1)), 200); }
function secrets() { try { return JSON.parse(fs.readFileSync(SECRETS_FILE, 'utf8')); } catch { return {}; } }

const log = (...a) => console.log(new Date().toLocaleTimeString('ru-RU'), ...a);

// ---------- разбор запросов ----------
async function readRaw(req) { let d = ''; for await (const c of req) d += c; return d; }
// data[MESSAGES][0][im][chat_id]=5 → { data: { MESSAGES: { 0: { im: { chat_id: '5' } } } } }
function parseForm(raw) {
  const out = {};
  for (const [key, value] of new URLSearchParams(raw)) {
    const parts = key.replace(/\]/g, '').split('[');
    let o = out;
    parts.forEach((p, i) => { if (i === parts.length - 1) o[p] = value; else o = o[p] ??= {}; });
  }
  return out;
}
const list = (o) => (Array.isArray(o) ? o : Object.values(o || {}));
function cookies(req) { return Object.fromEntries((req.headers.cookie || '').split(';').map((c) => c.trim().split('=')).filter((p) => p[0])); }
function send(res, code, body, headers = {}) {
  const isHtml = typeof body === 'string';
  res.writeHead(code, { 'content-type': isHtml ? 'text/html; charset=utf-8' : 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers });
  res.end(isHtml ? body : JSON.stringify(body));
}
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- REST Битрикс24 ----------
function takeAuth(a) {
  if (!a) return;
  const token = a.AUTH_ID || a.access_token;
  if (!token) return;
  state.auth = {
    ...(state.auth || {}),
    access_token: token,
    refresh_token: a.REFRESH_ID || a.refresh_token || state.auth?.refresh_token,
    domain: a.DOMAIN || a.domain || state.auth?.domain,
    client_endpoint: a.client_endpoint || state.auth?.client_endpoint,
    member_id: a.member_id || state.auth?.member_id,
  };
  if (a.application_token) state.appToken = a.application_token;
  save();
}

async function refresh() {
  const s = secrets();
  if (!s.client_id || !s.client_secret || !state.auth?.refresh_token) throw new Error('нет client_id/client_secret в secrets.json или refresh_token');
  const u = new URL('https://oauth.bitrix.info/oauth/token/');
  Object.entries({ grant_type: 'refresh_token', client_id: s.client_id, client_secret: s.client_secret, refresh_token: state.auth.refresh_token }).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u).then((x) => x.json());
  if (!r.access_token) throw new Error('refresh не удался: ' + JSON.stringify(r));
  takeAuth(r);
  log('токен обновлён');
}

async function rest(method, params = {}, retried = false) {
  if (!state.auth?.access_token) throw new Error('приложение ещё не установлено: нет токена');
  const base = state.auth.client_endpoint || `https://${state.auth.domain}/rest/`;
  const r = await fetch(base + method + '.json', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...params, auth: state.auth.access_token }),
  }).then((x) => x.json()).catch((e) => ({ error: 'network', error_description: String(e) }));
  if ((r.error === 'expired_token' || r.error === 'invalid_token') && !retried) { await refresh(); return rest(method, params, true); }
  log('REST', method, r.error ? `ОШИБКА ${r.error}: ${r.error_description}` : 'ok');
  return r;
}

// ---------- регистрация канала ----------
const ICON_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 70 71"><path fill="#fff" d="M35 14c-12.7 0-23 8.7-23 19.5 0 5.6 2.8 10.7 7.3 14.2L17 57l11-5.2c2.2.5 4.6.7 7 .7 12.7 0 23-8.7 23-19.5S47.7 14 35 14z"/></svg>';
const iconData = 'data:image/svg+xml;charset=US-ASCII,' + encodeURIComponent(ICON_SVG);

async function setup() {
  const out = [];
  const step = async (title, method, params, okIf) => {
    const r = await rest(method, params);
    const ok = !r.error || (okIf && okIf(r));
    out.push({ title, ok, detail: r.error ? `${r.error}: ${r.error_description || ''}` : '' });
    return r;
  };
  if (!PUBLIC_URL) { out.push({ title: 'PUBLIC_URL не задан', ok: false }); return out; }
  await step('Регистрация канала «Чат сайта Amina»', 'imconnector.register', {
    ID: CONNECTOR,
    NAME: 'Чат сайта Amina',
    ICON: { DATA_IMAGE: iconData, COLOR: '#1d5c3c', SIZE: '90%', POSITION: 'center' },
    ICON_DISABLED: { DATA_IMAGE: iconData, COLOR: '#c9d0c4', SIZE: '90%', POSITION: 'center' },
    PLACEMENT_HANDLER: PUBLIC_URL + '/b24/placement',
  });
  for (const ev of ['OnImConnectorMessageAdd', 'OnImConnectorMessageUpdate', 'OnImConnectorMessageDelete', 'OnImConnectorDialogFinish']) {
    await step(`Подписка на ${ev}`, 'event.bind', { event: ev, handler: PUBLIC_URL + '/b24/event' }, (r) => /already|ALREADY/i.test(r.error_description || r.error));
  }
  const lines = await rest('imopenlines.config.list.get', {});
  const first = list(lines.result)[0];
  const line = state.line || first?.ID;
  out.push({ title: `Открытая линия: ${line ? `№${line} «${first?.LINE_NAME || ''}»` : 'не найдена'}`, ok: !!line });
  if (line) await activate(line, out);
  return out;
}

async function activate(line, out = []) {
  const r1 = await rest('imconnector.activate', { CONNECTOR, LINE: line, ACTIVE: 1 });
  out.push({ title: `Подключение канала к линии №${line}`, ok: !r1.error, detail: r1.error_description || '' });
  const r2 = await rest('imconnector.connector.data.set', {
    CONNECTOR, LINE: line,
    DATA: { id: `${CONNECTOR}_${line}`, url: PUBLIC_URL, url_im: PUBLIC_URL, name: 'Чат сайта Amina' },
  });
  out.push({ title: 'Данные канала', ok: !r2.error, detail: r2.error_description || '' });
  if (!r1.error) { state.line = String(line); save(); }
  return out;
}

function b24Page(title, body) {
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>${esc(title)}</title>
<script src="//api.bitrix24.com/api/v1/"></script>
<style>body{font:14px/1.5 system-ui,sans-serif;margin:24px;color:#17201b}h1{font-size:20px}li{margin:4px 0}.ok{color:#2f8f5b}.bad{color:#b3412a}code{background:#edf0ea;padding:1px 4px;border-radius:4px}button{font:inherit;padding:8px 14px;border-radius:8px;border:1px solid #1d5c3c;background:#1d5c3c;color:#fff;cursor:pointer}</style>
</head><body><h1>${esc(title)}</h1>${body}</body></html>`;
}
const stepsHtml = (steps) => '<ul>' + steps.map((s) => `<li class="${s.ok ? 'ok' : 'bad'}">${s.ok ? '✓' : '✗'} ${esc(s.title)}${s.detail ? ` <code>${esc(s.detail)}</code>` : ''}</li>`).join('') + '</ul>';

// ---------- переписка ----------
// У клиента основной чат (u-101 или g-<гость>) и чаты по заказам (u-101-o-1042).
// Поток событий браузера подписан на основной чат, а push сам находит, кому доставить сообщение.
const streams = new Map(); // основной chatId → Set(res)
const baseOf = (chatId) => String(chatId).replace(/-o-\d+$/, '');
const orderOf = (chatId) => (String(chatId).match(/-o-(\d+)$/) || [])[1] || null;
function push(chatId, payload) {
  const targets = new Set([baseOf(chatId)]);
  for (const [cid, c] of Object.entries(state.chats)) if (c.mergedFrom?.includes(baseOf(chatId))) targets.add(cid);
  for (const t of targets) for (const res of streams.get(t) || []) res.write(`data: ${JSON.stringify(payload)}\n\n`);
}
function chat(chatId) {
  state.chats[chatId] ??= { messages: [], mergedFrom: [], threads: [], named: false };
  state.chats[chatId].threads ??= [];
  return state.chats[chatId];
}

function identity(req) {
  const c = cookies(req);
  const u = USERS[c.uid];
  if (u) return { kind: 'user', key: c.uid, user: u, chatId: `u-${u.id}`, gid: c.gid };
  return { kind: 'guest', chatId: `g-${c.gid}`, gid: c.gid };
}
function chatIdsFor(id) {
  const own = state.chats[id.chatId];
  const merged = own?.mergedFrom || [];
  const threads = [id.chatId, ...merged].flatMap((cid) => state.chats[cid]?.threads || []);
  return [id.chatId, ...merged, ...threads];
}
function history(id) {
  const merged = state.chats[id.chatId]?.mergedFrom || [];
  return chatIdsFor(id).flatMap((cid) => (state.chats[cid]?.messages || []).map((m) => ({ ...m, chatId: cid, thread: orderOf(cid), fromGuest: merged.includes(baseOf(cid)) })))
    .sort((a, b) => a.date - b.date);
}

// Заказ = сделка в Битрикс24. Для теста создаём сделку один раз и привязываем к контакту клиента.
async function ensureDeal(order, u) {
  state.deals ??= {};
  if (state.deals[order]) return state.deals[order];
  let contactId = null;
  if (u) {
    const rc = await rest('crm.contact.list', { filter: { EMAIL: u.email }, select: ['ID'] });
    contactId = list(rc.result)[0]?.ID || null;
  }
  const rd = await rest('crm.deal.add', { fields: {
    TITLE: `Заказ № ${order} (тест чата по заказу)`, OPPORTUNITY: 1240, CURRENCY_ID: 'BYN',
    ...(contactId ? { CONTACT_ID: contactId } : {}),
    COMMENTS: 'Горшок 0,5 л × 500, горшок 1 л × 600, кассета 6 ячеек × 200',
  } });
  if (!rd.result) return null;
  state.deals[order] = { id: rd.result, url: `https://${state.auth.domain}/crm/deal/details/${rd.result}/`, contactId };
  save();
  return state.deals[order];
}

async function sendToBitrix(id, text, order) {
  const threaded = order && ORDER_THREADS;
  const chatId = threaded ? `${id.chatId}-o-${order}` : id.chatId;
  const base = chat(id.chatId);
  if (threaded && !base.threads.includes(chatId)) { base.threads.push(chatId); }
  const c = chat(chatId);
  const first = c.messages.length === 0;
  const msg = { id: 'cl-' + crypto.randomUUID(), from: 'client', text, order: threaded ? null : order || null, date: Date.now(), status: 'sending' };
  c.messages.push(msg); save();
  push(chatId, { type: 'message', message: { ...msg, chatId, thread: threaded ? order : null } });

  const u = id.user;
  const deal = order ? await ensureDeal(order, u) : null;
  const bxUser = u
    ? { id: id.chatId, name: u.name, last_name: u.lastName, email: u.email, phone: u.phone, skip_phone_validate: 'Y', url: `${PUBLIC_URL}/admin/clients/${u.id}` }
    : { id: id.chatId, name: 'Гость сайта' };
  // Битрикс привязывает новый диалог к последней изменённой открытой сделке клиента.
  // Поэтому прямо перед сообщением обновляем сделку этого заказа: тогда диалог встанет на неё.
  if (deal && threaded) await rest('crm.deal.update', { id: deal.id, fields: { SOURCE_DESCRIPTION: `Чат по заказу на сайте, последнее сообщение ${new Date().toLocaleString('ru-RU')}` } });
  const orderLink = deal ? `[url=${deal.url}]№ ${order}[/url]` : `№ ${order}`;
  const fullText = !order ? text
    : threaded ? (first ? `[b]Чат по заказу ${orderLink}[/b][br]${text}` : text)
    : `[b]Вопрос по заказу ${orderLink}[/b][br]${text}`;
  const r = await rest('imconnector.send.messages', {
    CONNECTOR, LINE: state.line,
    MESSAGES: [{
      user: bxUser,
      message: { id: msg.id, date: Math.floor(msg.date / 1000), text: fullText },
      chat: { id: chatId, url: PUBLIC_URL + '/' },
    }],
  });
  const res0 = list(r.result?.DATA?.RESULT)[0];
  msg.status = r.error || !res0 ? 'error' : 'sent';
  if (res0?.session) c.session = res0.session;
  if (msg.status === 'error') msg.error = r.error_description || r.error || 'нет ответа';
  save();
  push(chatId, { type: 'status', id: msg.id, status: msg.status, chatId });

  // Дело диалога Битрикс прикрепляет ко всем открытым сделкам клиента. Оставляем только сделку заказа и контакт.
  if (deal && threaded && res0?.session?.ID && c.cleanedSession !== res0.session.ID) {
    const ra = await rest('crm.activity.list', { filter: { PROVIDER_ID: 'IMOPENLINES_SESSION', ASSOCIATED_ENTITY_ID: res0.session.ID }, select: ['ID'] });
    const activityId = list(ra.result)[0]?.ID;
    if (activityId) {
      const rb = await rest('crm.activity.binding.list', { activityId });
      for (const bnd of list(rb.result)) {
        if (bnd.entityTypeId === 2 && String(bnd.entityId) !== String(deal.id)) {
          await rest('crm.activity.binding.delete', { activityId, entityTypeId: 2, entityId: bnd.entityId });
        }
      }
      c.cleanedSession = res0.session.ID; save();
    }
  }

  // В режиме одного чата отмечаем вопрос в ленте сделки заказа, чтобы его было видно из сделки
  if (deal && !threaded && msg.status === 'sent') {
    await rest('crm.timeline.comment.add', { fields: { ENTITY_ID: deal.id, ENTITY_TYPE: 'deal',
      COMMENT: `Вопрос клиента по заказу в чате сайта: «${text.slice(0, 300)}»` } });
  }

  // Название диалога в Битриксе: кто пишет, от какой организации, по какому заказу
  if (msg.status === 'sent' && !c.named) {
    const who = u ? `${u.name} ${u.lastName} · ${u.org} · УНП ${u.unp}` : `Гость сайта ${id.chatId.slice(2, 8)}`;
    const name = threaded ? `Заказ № ${order} · ${who}` : who;
    const rn = await rest('imconnector.chat.name.set', { CONNECTOR, LINE: state.line, CHAT_ID: chatId, USER_ID: id.chatId, NAME: name });
    if (!rn.error) { c.named = true; save(); }
    if (deal && first && threaded) {
      await rest('crm.timeline.comment.add', { fields: { ENTITY_ID: deal.id, ENTITY_TYPE: 'deal',
        COMMENT: `Клиент открыл чат по заказу на сайте. Первое сообщение: «${text.slice(0, 200)}». Диалог в открытой линии: «${name}».` } });
    }
  }
  return msg;
}

// Ответ оператора из Битрикс24
async function onOperatorMessages(data) {
  const delivered = [];
  for (const m of list(data.MESSAGES)) {
    const chatId = m.chat?.id;
    if (!chatId) continue;
    const c = chat(chatId);
    const ourId = 'op-' + (m.im?.message_id || crypto.randomUUID());
    if (c.messages.some((x) => x.id === ourId)) continue;
    const msg = {
      id: ourId, from: 'operator', text: m.message?.text || '', date: Date.now(),
      operator: m.message?.user_id || null, im: m.im, read: false,
      files: list(m.message?.files).map((f) => ({ name: f.name, link: f.link })),
    };
    c.messages.push(msg);
    push(chatId, { type: 'message', message: { ...msg, chatId, thread: orderOf(chatId) } });
    delivered.push({ im: m.im, message: { id: [ourId] }, chat: { id: chatId } });
  }
  save();
  if (delivered.length) await rest('imconnector.send.status.delivery', { CONNECTOR, LINE: data.LINE || state.line, MESSAGES: delivered });
}

async function markRead(id, ids) {
  const items = [];
  for (const cid of chatIdsFor(id)) {
    for (const m of state.chats[cid]?.messages || []) {
      if (m.from === 'operator' && !m.read && ids.includes(m.id)) { m.read = true; items.push({ im: m.im, message: { id: [m.id] }, chat: { id: cid } }); }
    }
  }
  save();
  if (items.length) await rest('imconnector.send.status.reading', { CONNECTOR, LINE: state.line, MESSAGES: items });
  return items.length;
}

// ---------- сервер ----------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const p = url.pathname;
  learnPublic(req);
  try {
    // ----- Битрикс24 -----
    if (p === '/b24/install') {
      const form = req.method === 'POST' ? parseForm(await readRaw(req)) : {};
      takeAuth({ ...Object.fromEntries(url.searchParams), ...form });
      log('установка приложения, портал', state.auth?.domain);
      const steps = await setup();
      const allOk = steps.every((s) => s.ok);
      return send(res, 200, b24Page('Чат сайта Amina: установка', stepsHtml(steps) +
        (allOk ? '<p class="ok">Готово. Канал появился в Контакт-центре и подключён к открытой линии.</p>' : '<p class="bad">Не всё прошло, пришлите скриншот.</p>') +
        `<script>if (window.BX24) BX24.init(function(){ ${allOk ? 'BX24.installFinish();' : ''} });</script>`));
    }
    if (p === '/b24/app') {
      const form = req.method === 'POST' ? parseForm(await readRaw(req)) : {};
      // Запасной путь: авторизация через OAuth (Битрикс возвращает сюда ?code=…)
      if (url.searchParams.get('code')) {
        const s = secrets();
        const u = new URL('https://oauth.bitrix.info/oauth/token/');
        Object.entries({ grant_type: 'authorization_code', client_id: s.client_id || '', client_secret: s.client_secret || '', code: url.searchParams.get('code') }).forEach(([k, v]) => u.searchParams.set(k, v));
        const r = await fetch(u).then((x) => x.json());
        if (!r.access_token) return send(res, 200, b24Page('OAuth не прошёл', `<code>${esc(JSON.stringify(r))}</code>`));
        takeAuth({ ...r, domain: url.searchParams.get('domain') || r.domain });
        const steps = await setup();
        return send(res, 200, b24Page('Чат сайта Amina: подключение через OAuth', stepsHtml(steps)));
      }
      takeAuth({ ...Object.fromEntries(url.searchParams), ...form });
      const chats = Object.entries(state.chats).map(([k, v]) => `<li><code>${esc(k)}</code> — ${v.messages.length} сообщ.</li>`).join('');
      return send(res, 200, b24Page('Чат сайта Amina', `<p>Портал: <code>${esc(state.auth?.domain)}</code>, линия: <code>${esc(state.line)}</code>, адрес сервера: <code>${esc(PUBLIC_URL)}</code></p>
        <form method="post" action="${PUBLIC_URL}/b24/resetup"><button>Перерегистрировать канал</button></form><h2>Диалоги</h2><ul>${chats || '<li>пока нет</li>'}</ul>`));
    }
    if (p === '/b24/resetup') {
      const steps = await setup();
      return send(res, 200, b24Page('Перерегистрация канала', stepsHtml(steps)));
    }
    if (p === '/b24/placement') {
      const form = parseForm(await readRaw(req));
      takeAuth({ ...Object.fromEntries(url.searchParams), ...form });
      let opts = {}; try { opts = JSON.parse(form.PLACEMENT_OPTIONS || '{}'); } catch {}
      log('настройка канала из Контакт-центра', opts);
      const steps = opts.LINE ? await activate(opts.LINE) : [{ title: 'Битрикс не передал номер линии', ok: false }];
      return send(res, 200, b24Page('Чат сайта Amina', stepsHtml(steps) + '<p>Можно закрыть это окно.</p><script>if (window.BX24) BX24.init(function(){});</script>'));
    }
    if (p === '/b24/event') {
      const body = parseForm(await readRaw(req));
      fs.appendFileSync(path.join(DIR, 'events.log'), JSON.stringify(body) + '\n');
      takeAuth(body.auth);
      log('событие', body.event);
      if (body.event === 'ONIMCONNECTORMESSAGEADD' && body.data?.CONNECTOR === CONNECTOR) await onOperatorMessages(body.data);
      return send(res, 200, { ok: true });
    }

    // ----- отладка: создать сделку заказа заранее и посмотреть, к каким диалогам привязаны сделки -----
    if (p === '/debug/deal') {
      const order = url.searchParams.get('order');
      return send(res, 200, await ensureDeal(order, USERS[url.searchParams.get('user') || 'ivan']));
    }
    if (p === '/debug/deal-chats') {
      const out = {};
      for (const [order, d] of Object.entries(state.deals || {})) {
        const r = await rest('imopenlines.crm.chat.get', { CRM_ENTITY_TYPE: 'DEAL', CRM_ENTITY: d.id, ACTIVE_ONLY: 'N' });
        out[order] = { dealId: d.id, chats: r.result ?? r.error_description ?? r.error };
      }
      return send(res, 200, out);
    }

    // отладка: произвольный вызов REST от имени приложения (только с localhost)
    if (p === '/debug/rest' && req.method === 'POST' && /^(localhost|127\.0\.0\.1)(:|$)/.test(req.headers.host || '')) {
      const { method, params } = JSON.parse((await readRaw(req)) || '{}');
      return send(res, 200, await rest(method, params || {}));
    }

    // ----- заглушка админки: куда ведёт ссылка на заказ из Битрикса -----
    const om = p.match(/^\/admin\/orders\/(\d+)$/);
    if (om) {
      return send(res, 200, b24Page(`Заказ № ${om[1]}`, `<p><b>ООО «Ромашка-Агро»</b>, УНП 190000001 · Иван Петров, +375 29 111-11-11</p>
        <p>от 14.11.2026 · статус «Подтверждён» · 1 240,00 BYN · доставка: Минск, ул. Тестовая, 1</p>
        <table cellpadding="6" style="border-collapse:collapse"><tr><th align="left">Товар</th><th>Кол-во</th><th align="right">Сумма</th></tr>
        <tr><td>Горшок 0,5 л, чёрный</td><td align="center">500</td><td align="right">410,00</td></tr>
        <tr><td>Горшок 1 л, чёрный</td><td align="center">600</td><td align="right">690,00</td></tr>
        <tr><td>Кассета 6 ячеек</td><td align="center">200</td><td align="right">140,00</td></tr></table>
        <p style="color:#5c6860">Заглушка: в боевой системе здесь карточка заказа в админке сайта или сделка в Битрикс24.</p>`));
    }

    // ----- сайт -----
    if (p === '/' || p === '/index.html') {
      const c = cookies(req);
      const headers = {};
      if (!c.gid) headers['set-cookie'] = `gid=${crypto.randomUUID()}; Path=/; Max-Age=31536000; SameSite=Lax`;
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...headers });
      return res.end(await readFile(path.join(DIR, 'index.html')));
    }
    if (p === '/api/me') {
      const id = identity(req);
      return send(res, 200, { orderThreads: ORDER_THREADS, kind: id.kind, user: id.user || null, chatId: id.chatId, installed: !!state.auth, line: state.line });
    }
    if (p === '/api/login' && req.method === 'POST') {
      const { user } = JSON.parse((await readRaw(req)) || '{}');
      const u = USERS[user];
      if (!u) return send(res, 400, { error: 'нет такого пользователя' });
      // Гость, который уже писал, входит: его переписка становится частью переписки клиента
      const gid = cookies(req).gid;
      const guestChat = `g-${gid}`;
      const own = chat(`u-${u.id}`);
      let merged = false;
      if (MERGE_GUEST && gid && state.chats[guestChat]?.messages.length && !own.mergedFrom.includes(guestChat)) {
        own.mergedFrom.push(guestChat); merged = true; save();
        if (state.line && state.auth) {
          const n = state.chats[guestChat].messages.length;
          rest('imconnector.send.messages', { CONNECTOR, LINE: state.line, MESSAGES: [{
            user: { id: `u-${u.id}`, name: u.name, last_name: u.lastName, email: u.email, phone: u.phone, skip_phone_validate: 'Y' },
            message: { id: 'sys-' + crypto.randomUUID(), date: Math.floor(Date.now() / 1000), text: `[i]Клиент вошёл на сайт. До входа писал как гость (${n} сообщ.), диалог «Гость сайта ${guestChat.slice(2, 8)}».[/i]` },
            chat: { id: `u-${u.id}`, url: PUBLIC_URL + '/' },
          }] });
        }
      }
      return send(res, 200, { ok: true, merged }, { 'set-cookie': `uid=${user}; Path=/; SameSite=Lax` });
    }
    if (p === '/api/logout' && req.method === 'POST') {
      // новый гость после выхода, чтобы следующий человек за этим компьютером не продолжил чужую переписку
      res.setHeader('set-cookie', ['uid=; Path=/; Max-Age=0', `gid=${crypto.randomUUID()}; Path=/; Max-Age=31536000; SameSite=Lax`]);
      return send(res, 200, { ok: true });
    }
    if (p === '/api/chat/history') return send(res, 200, { messages: history(identity(req)) });
    if (p === '/api/chat/send' && req.method === 'POST') {
      const { text, order } = JSON.parse((await readRaw(req)) || '{}');
      if (!text || !String(text).trim()) return send(res, 400, { error: 'пустое сообщение' });
      if (!state.line) return send(res, 409, { error: 'канал не подключён к линии' });
      const msg = await sendToBitrix(identity(req), String(text).slice(0, 4000), order);
      return send(res, 200, { message: msg });
    }
    if (p === '/api/chat/read' && req.method === 'POST') {
      const { ids } = JSON.parse((await readRaw(req)) || '{}');
      return send(res, 200, { read: await markRead(identity(req), ids || []) });
    }
    if (p === '/api/chat/stream') {
      const id = identity(req);
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
      res.write('retry: 2000\n\n');
      if (!streams.has(id.chatId)) streams.set(id.chatId, new Set());
      streams.get(id.chatId).add(res);
      const ping = setInterval(() => res.write(': ping\n\n'), 25000);
      req.on('close', () => { clearInterval(ping); streams.get(id.chatId)?.delete(res); });
      return;
    }
    send(res, 404, { error: 'not found' });
  } catch (e) {
    log('ошибка', p, e.message);
    send(res, 500, { error: e.message });
  }
});

server.listen(PORT, () => log(`Прототип чата: http://localhost:${PORT}  публичный адрес: ${PUBLIC_URL || '(не задан)'}`));
