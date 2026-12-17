# Отчёты на Superset через embed (локальное демо)

Полноэкранная страница отчётов в стиле сайта Amina. Внутри дашборд Superset 6.1, встроенный через
`@superset-ui/embedded-sdk`. Данные синтетические: закупки трёх клиентов за 2025–2026 годы, товары из каталога сайта.

## Запуск

```bash
./up.sh                 # Superset в Docker на :8088 (admin / admin), собирает дашборд
node token-server.mjs   # страница отчётов и гостевые токены на :8089
```

Открыть http://localhost:8089/. Остановить: `docker rm -f amina-superset` (метаданные лежат в томе `amina-superset-home`).

## Как устроено

```
браузер ── GET / ───────────────▶ token-server.mjs (в бою — бэкенд сайта)
        ── GET /embed?client= ──▶   вход в Superset → CSRF → POST /api/v1/security/guest_token/
                                    { resources: [дашборд], rls: [client_id = '…'] }
        ◀── token ──────────────
embedDashboard({ id, supersetDomain, fetchGuestToken, dashboardUiConfig }) → iframe :8088/embedded/<uuid>
```

| Файл | Что делает |
|---|---|
| `superset_config.py` | встраивание, CSP `frame-ancestors`, роль гостя, тема, палитра, русские форматы чисел и дат |
| `make_data.py` | демо-данные → `data/amina_demo.db` |
| `bootstrap.py` | датасет, графики, дашборд, фильтры, включение встраивания через REST API |
| `dashboard.css` | CSS дашборда: то, чего нет в токенах темы |
| `build_ru.py` | собирает русский перевод (в образе есть только `.po`) |
| `index.html` | сама страница: шапка, выбор организации, вызов SDK |

## Что можно настроить в оформлении

1. **Тема (токены Ant Design)**: цвета, шрифт, скругления, фон. Задаётся в `THEME_DEFAULT` (`superset_config.py`)
   или со страницы на лету: `dashboard.setThemeConfig({ theme_default: {...} })`. Шрифты подключаются
   через `fontUrls`, по умолчанию разрешены только Google Fonts и Adobe Fonts.
2. **Палитра графиков**: `EXTRA_CATEGORICAL_COLOR_SCHEMES`. Цвет каждой категории закрепляется
   через `label_colors` в метаданных дашборда.
3. **CSS дашборда**: карточки, заголовки графиков, крупные числа, шапка таблицы (`dashboard.css`).
   Классы внутренние и могут поменяться при обновлении Superset.
4. **Интерфейс через SDK** (`dashboardUiConfig`): скрыть заголовок, вкладки, меню графиков, панель фильтров
   (показать или свернуть), передать параметры URL.
5. **Числа и даты**: `D3_FORMAT` (пробел между разрядами, «BYN»), `D3_TIME_FORMAT` (русские месяцы).

Что не настраивается: сами графики рисуются на canvas (ECharts), их внешний вид меняется только параметрами
графика, CSS на них не действует. Кнопки «Всё / Обратить» у легенды не отключаются. Сетка дашборда
не перестраивается под телефон: на узком экране колонки просто сжимаются.

## Перед боем

- `client_id` в токене брать из сессии, а не из параметра запроса.
- Служебный пользователь с минимальными правами вместо admin, свои `SECRET_KEY` и `GUEST_TOKEN_JWT_SECRET`.
- `frame-ancestors` и `allowed_domains` — только домены сайта. Postgres вместо SQLite, Redis для кэша.
- Роли Public выдано одно право `can_language_pack`: iframe грузит перевод до получения токена.
