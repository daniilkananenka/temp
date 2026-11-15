// Стенд проверки онлайн-чата Битрикс24 (вариант 1).
// Запуск: node server.mjs  → http://localhost:8787
// Без зависимостей. Вход имитируется cookie, hash для виджета считается здесь, на сервере.

import http from 'node:http';
import { readFile } from 'node:fs/promises';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);
// Секрет должен быть постоянным: от него зависит hash, а по hash Битрикс узнаёт клиента.
const SECRET = process.env.CHAT_SECRET || 'amina-stand-secret';
const SITE = process.env.SITE || 'amina-stand';

const USERS = {
  ivan: {
    id: 101, name: 'Иван', lastName: 'Петров', email: 'ivan.petrov@example.com',
    phone: '+375 29 111-11-11', org: 'ООО «Ромашка-Агро»', unp: '190000001',
  },
  olga: {
    id: 102, name: 'Ольга', lastName: 'Смирнова', email: 'olga.smirnova@example.com',
    phone: '+375 33 222-22-22', org: 'ИП Смирнова О. В.', unp: '290000002',
  },
};

const md5 = (s) => crypto.createHash('md5').update(s).digest('hex');
const hashFor = (u) => md5(`${u.id}_${SITE}_${SECRET}`);

function cookies(req) {
  return Object.fromEntries((req.headers.cookie || '').split(';').map((c) => c.trim().split('=')).filter((p) => p[0]));
}

function json(res, code, body, headers = {}) {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  let data = '';
  for await (const chunk of req) data += chunk;
  try { return JSON.parse(data || '{}'); } catch { return {}; }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname === '/' || url.pathname === '/index.html') {
    const html = await readFile(path.join(DIR, 'index.html'));
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    return res.end(html);
  }

  if (url.pathname === '/api/me') {
    const key = cookies(req).uid;
    const u = USERS[key];
    if (!u) return json(res, 200, { user: null });
    return json(res, 200, { user: { key, ...u }, hash: hashFor(u) });
  }

  if (url.pathname === '/api/login' && req.method === 'POST') {
    const { user } = await readBody(req);
    if (!USERS[user]) return json(res, 400, { error: 'нет такого пользователя' });
    return json(res, 200, { ok: true }, { 'set-cookie': `uid=${user}; Path=/; SameSite=Lax` });
  }

  if (url.pathname === '/api/logout' && req.method === 'POST') {
    return json(res, 200, { ok: true }, { 'set-cookie': 'uid=; Path=/; Max-Age=0' });
  }

  res.writeHead(404); res.end('not found');
});

server.listen(PORT, () => {
  console.log(`Стенд чата: http://localhost:${PORT}`);
});
