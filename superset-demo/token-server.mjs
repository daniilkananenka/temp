// Страница отчётов + сервер гостевых токенов (то, что в бою делает бэкенд сайта).
//
//   GET /                 ->  index.html — полноэкранная страница с встроенным дашбордом
//   GET /embed?client=c1  ->  { dashboardId, supersetDomain, token }
//
// Шаги как в бою: служебный вход в Superset -> CSRF -> POST /api/v1/security/guest_token/
// с перечнем дашбордов и фильтром строк (RLS). Браузер клиента пароль Superset не видит.
// ВАЖНО: в демо клиент передаётся параметром, чтобы его можно было переключать.
// В бою client_id берётся только из сессии пользователя, иначе любой увидит чужие данные.
import http from 'node:http'
import { readFileSync } from 'node:fs'

const PORT = 8089
const SUPERSET = 'http://localhost:8088'
const CLIENTS = { c1: 'ООО «Зелёный двор»', c2: 'КФХ «Ягодное поле»', c3: 'ИП Ковалёв А. С.' }

async function guestToken(clientId, dashboardId) {
  const login = await fetch(`${SUPERSET}/api/v1/security/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'admin', provider: 'db', refresh: false }),
  }).then((r) => r.json())
  const auth = { Authorization: `Bearer ${login.access_token}` }
  const csrfRes = await fetch(`${SUPERSET}/api/v1/security/csrf_token/`, { headers: auth })
  const cookie = csrfRes.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ')
  const csrf = (await csrfRes.json()).result
  const res = await fetch(`${SUPERSET}/api/v1/security/guest_token/`, {
    method: 'POST',
    headers: { ...auth, 'Content-Type': 'application/json', 'X-CSRFToken': csrf, Cookie: cookie, Referer: SUPERSET },
    body: JSON.stringify({
      user: { username: `client-${clientId}`, first_name: CLIENTS[clientId], last_name: '' },
      resources: [{ type: 'dashboard', id: dashboardId }],
      rls: [{ clause: `client_id = '${clientId}'` }], // без dataset — ко всем датасетам дашборда
    }),
  })
  if (!res.ok) throw new Error(`guest_token ${res.status}: ${await res.text()}`)
  return (await res.json()).token
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x')
    if (url.pathname === '/') return res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(readFileSync(new URL('./index.html', import.meta.url)))
    if (url.pathname !== '/embed') return res.writeHead(404).end()
    const client = url.searchParams.get('client') ?? 'c1'
    if (!CLIENTS[client]) return res.writeHead(400).end('unknown client')
    try {
      const { dashboardId, supersetDomain } = JSON.parse(readFileSync(new URL('./embed.json', import.meta.url)))
      const token = await guestToken(client, dashboardId)
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ dashboardId, supersetDomain, token }))
    } catch (e) {
      console.error(e)
      res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' }).end(String(e.message ?? e))
    }
  })
  .listen(PORT, () => console.log(`Отчёты: http://localhost:${PORT}/`))
