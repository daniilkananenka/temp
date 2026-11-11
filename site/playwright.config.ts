import { defineConfig, devices } from '@playwright/test'

/**
 * Тесты: unit-проверки очистки сохранения (tests/sanitize.spec.ts) и прогон страниц в браузере
 * с испорченным localStorage (tests/storage.spec.ts).
 * Запуск: npm test — собирает статичную версию (как на Firebase) и гоняет тесты по ней.
 */
const PORT = Number(process.env.TEST_PORT ?? 3210)

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  reporter: [['list']],
  timeout: 60_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `node scripts/serve.mjs out`,
    env: { PORT: String(PORT) },
    url: `http://localhost:${PORT}/robots.txt`,
    reuseExistingServer: !process.env.CI,
  },
})
