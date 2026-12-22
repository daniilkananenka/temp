#!/usr/bin/env node
/**
 * Выкладка демо на Firebase Hosting: прод и дев — два сайта одного проекта.
 *   npm run deploy:dev   → https://amina-demo-development.web.app (проверяем здесь)
 *   npm run deploy:prod  → https://amina-demo.web.app (показываем клиенту)
 *
 * Собирает статичную версию со ссылками на нужный адрес и выкладывает. Конфиг один — firebase.json
 * (заголовки, редиректы); для дева в его копии меняется только сайт.
 */
import { execSync } from 'node:child_process'
import fs from 'node:fs'

const SITES = {
  prod: 'amina-demo',
  dev: 'amina-demo-development',
  v2: 'amina-demo-v2',
  'v2-dev': 'amina-demo-v2-development',
}
const env = process.argv[2]
const site = SITES[env]
if (!site) {
  console.error('Куда выкладывать: node scripts/deploy.mjs dev | prod | v2 | v2-dev')
  process.exit(1)
}

const run = (cmd, extra = {}) => execSync(cmd, { stdio: 'inherit', env: { ...process.env, ...extra } })

run('npx next build', { NEXT_PUBLIC_SITE_URL: `https://${site}.web.app` })

const config = JSON.parse(fs.readFileSync('firebase.json', 'utf8'))
config.hosting.site = site
const tmp = `.firebase-${env}.json`
fs.writeFileSync(tmp, JSON.stringify(config, null, 2))
// Подпись версии в консоли Firebase: коммит, «+правки» — если выкладываем незакоммиченное
const sh = (cmd) => execSync(cmd).toString().trim()
const version = `${sh('git rev-parse --short HEAD')}${sh('git status --porcelain -- .') ? '+правки' : ''}`
try {
  // Firebase при тысячах файлов иногда обрывает загрузку («Maximum number of open connections»):
  // повторяем — уже загруженные файлы второй раз не отправляются
  for (let i = 1; ; i++) {
    try {
      run(`npx -y firebase-tools deploy --only hosting --config ${tmp} --message "${env}: ${version}"`, {
        FIREBASE_HOSTING_UPLOAD_CONCURRENCY: '15',
      })
      break
    } catch (e) {
      if (i === 3) throw e
      console.log(`\nЗагрузка оборвалась, попытка ${i + 1} из 3…\n`)
    }
  }
} finally {
  fs.rmSync(tmp, { force: true })
}
console.log(`\nГотово: https://${site}.web.app`)
