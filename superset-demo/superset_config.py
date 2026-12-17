# Superset для локального демо встраивания дашборда в кабинет сайта Amina.
# Только для локалки: ключи и пароли здесь демонстрационные.
from superset.config import TALISMAN_CONFIG as _TALISMAN_DEFAULT

SECRET_KEY = "amina-demo-local-only-0f7c2b9e5d1a4c3b8e6f"
SQLALCHEMY_DATABASE_URI = "sqlite:////app/superset_home/superset.db"

# --- Встраивание -------------------------------------------------------------
FEATURE_FLAGS = {
    "EMBEDDED_SUPERSET": True,  # включает /embedded/<uuid> и выдачу гостевых токенов
}
# Права «гостя» (посетителя сайта). Доступ к данным он получает только к тем
# дашбордам, что перечислены в его токене, плюс фильтр строк (RLS) из токена.
GUEST_ROLE_NAME = "Gamma"
GUEST_TOKEN_JWT_SECRET = "amina-demo-guest-secret-change-me"
GUEST_TOKEN_JWT_EXP_SECONDS = 300  # SDK сам перезапрашивает токен до истечения

# Кто может показывать Superset у себя в iframe: CSP frame-ancestors.
# В бою — домены сайта, а не localhost.
SITE_ORIGINS = ["http://localhost:8089", "http://127.0.0.1:8089"]  # страница отчётов (token-server.mjs)
TALISMAN_CONFIG = {
    **_TALISMAN_DEFAULT,
    "content_security_policy": {
        **_TALISMAN_DEFAULT["content_security_policy"],
        "frame-ancestors": ["'self'", *SITE_ORIGINS],
    },
    "frame_options": None,  # X-Frame-Options: SAMEORIGIN запретил бы iframe на другом домене
}

# Демо-данные лежат в SQLite. В бою здесь будет Postgres/ClickHouse — флаг не нужен.
PREVENT_UNSAFE_DB_CONNECTIONS = False

# --- Язык и числа -------------------------------------------------------------
BABEL_DEFAULT_LOCALE = "ru"
LANGUAGES = {"ru": {"flag": "ru", "name": "Русский"}}
D3_FORMAT = {"decimal": ",", "thousands": " ", "grouping": [3], "currency": ["", " BYN"]}

# --- Оформление ---------------------------------------------------------------
# Тема — это токены Ant Design. Её видят и сотрудники в самом Superset, и клиенты
# во встроенном дашборде. Значения взяты из site/src/app/globals.css.
AMINA_TOKENS = {
    "brandAppName": "Amina — отчёты",
    "colorPrimary": "#1d5c3c",
    "colorLink": "#1d5c3c",
    "colorSuccess": "#2f8f5b",
    "colorWarning": "#8a5f00",
    "colorError": "#b3412a",
    "colorInfo": "#2c5d8f",
    "colorText": "#17201b",
    "colorTextSecondary": "#4f5b54",
    "colorBorder": "#dde2d8",
    "colorBorderSecondary": "#e3e8df",
    "colorBgLayout": "#f5f6f2",
    "colorBgContainer": "#ffffff",
    "colorBgBase": "#ffffff",
    "borderRadius": 10,
    "fontUrls": [
        "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;600&family=IBM+Plex+Mono:wght@500&family=Manrope:wght@600;700;800&display=swap",
    ],
    "fontFamily": "'IBM Plex Sans', system-ui, sans-serif",
    "fontFamilyCode": "'IBM Plex Mono', ui-monospace, monospace",
    "fontWeightStrong": "600",
}
THEME_DEFAULT = {"token": AMINA_TOKENS, "algorithm": "default"}
THEME_DARK = None  # у сайта только светлая тема

# Своя палитра для графиков: зелёные сайта + глиняный акцент. isDefault — для новых графиков.
EXTRA_CATEGORICAL_COLOR_SCHEMES = [
    {
        "id": "amina",
        "label": "Amina",
        "description": "Цвета сайта Amina",
        "isDefault": True,
        "colors": ["#1d5c3c", "#b5582a", "#2f8f5b", "#2c5d8f", "#8a5f00", "#7fd0a0", "#c98a5e", "#5c6860"],
    }
]

# Месяцы и дни недели по-русски на осях и в подсказках (локаль d3-time-format ru-RU)
D3_TIME_FORMAT = {
    "dateTime": "%A, %e %B %Y г. %X", "date": "%d.%m.%Y", "time": "%H:%M:%S", "periods": ["AM", "PM"],
    "days": ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"],
    "shortDays": ["вс", "пн", "вт", "ср", "чт", "пт", "сб"],
    "months": ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"],
    "shortMonths": ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"],
}
