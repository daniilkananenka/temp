"""Собирает демо-дашборд «Закупки» через REST API Superset и включает для него встраивание.

Идемпотентно: старые объекты с теми же именами удаляются. Результат -> embed.json
(uuid встраиваемого дашборда, его читает token-server.mjs).
"""
import http.cookiejar
import json
import urllib.request
from pathlib import Path

BASE = "http://localhost:8088"
ROOT = Path(__file__).resolve().parent
DB_NAME = "Amina demo"
DB_URI = "sqlite:////app/demo/data/amina_demo.db"
DASH_TITLE = "Закупки клиента"

jar = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
headers = {"Content-Type": "application/json", "Referer": BASE}


def api(method, path, body=None):
    req = urllib.request.Request(BASE + path, method=method, headers=headers,
                                 data=json.dumps(body).encode() if body is not None else None)
    try:
        with opener.open(req) as r:
            raw = r.read()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        raise SystemExit(f"{method} {path} -> {e.code}: {e.read().decode()[:800]}")


def q(obj):  # rison-фильтр для списков
    return urllib.parse.quote(obj)


# --- вход -------------------------------------------------------------------
tok = api("POST", "/api/v1/security/login", {"username": "admin", "password": "admin", "provider": "db", "refresh": False})
headers["Authorization"] = f"Bearer {tok['access_token']}"
headers["X-CSRFToken"] = api("GET", "/api/v1/security/csrf_token/")["result"]

# --- перевод для гостя -------------------------------------------------------
# iframe грузит языковой пакет до того, как получит гостевой токен, т. е. анонимно.
# Даём роли Public ровно одно право — читать перевод, иначе встроенный дашборд будет на английском.
pubs = api("GET", f"/api/v1/security/roles/?q={q('(filters:!((col:name,opr:eq,value:Public)))')}")["result"]
pvs = api("GET", f"/api/v1/security/permissions-resources/?q={q('(page_size:100,filters:!((col:permission,opr:rel_o_m,value:%d)))' % next(
    p['id'] for p in api('GET', f"/api/v1/security/permissions/?q={q('(page_size:500)')}")['result'] if p['name'] == 'can_language_pack'))}")["result"]
api("POST", f"/api/v1/security/roles/{pubs[0]['id']}/permissions", {"permission_view_menu_ids": [pv["id"] for pv in pvs]})

# --- чистим прошлый прогон ----------------------------------------------------
for d in api("GET", f"/api/v1/dashboard/?q={q('(filters:!((col:dashboard_title,opr:eq,value:\'%s\')),page_size:100)' % DASH_TITLE)}")["result"]:
    for c in api("GET", f"/api/v1/dashboard/{d['id']}/charts")["result"]:
        api("DELETE", f"/api/v1/chart/{c['id']}")
    api("DELETE", f"/api/v1/dashboard/{d['id']}")

# --- база и датасет -----------------------------------------------------------
dbs = api("GET", f"/api/v1/database/?q={q('(filters:!((col:database_name,opr:eq,value:\'%s\')))' % DB_NAME)}")["result"]
db_id = dbs[0]["id"] if dbs else api("POST", "/api/v1/database/", {"database_name": DB_NAME, "sqlalchemy_uri": DB_URI, "expose_in_sqllab": True})["id"]

dss = api("GET", f"/api/v1/dataset/?q={q('(filters:!((col:table_name,opr:eq,value:sales)))')}")["result"]
for ds in dss:
    api("DELETE", f"/api/v1/dataset/{ds['id']}")
ds_id = api("POST", "/api/v1/dataset/", {"database": db_id, "table_name": "sales", "schema": None})["id"]

LABELS = {
    "order_no": "Заказ", "order_date": "Дата заказа", "client": "Клиент", "city": "Город",
    "category": "Категория", "product": "Товар", "sku": "Артикул", "qty": "Количество",
    "amount": "Сумма", "status": "Статус",
}
ds = api("GET", f"/api/v1/dataset/{ds_id}")["result"]
cols = []
for c in ds["columns"]:
    cols.append({k: c.get(k) for k in ("id", "column_name", "type", "groupby", "filterable", "expression", "description", "python_date_format")}
                | {"verbose_name": LABELS.get(c["column_name"]), "is_dttm": c["column_name"] == "order_date"})
cols.append({"column_name": "month", "verbose_name": "Месяц", "expression": "strftime('%Y-%m', order_date)",
             "type": "TEXT", "groupby": True, "filterable": True, "is_dttm": False})
api("PUT", f"/api/v1/dataset/{ds_id}?override_columns=true", {
    "main_dttm_col": "order_date",
    "columns": cols,
    "metrics": [
        {"metric_name": "revenue", "verbose_name": "Сумма закупок", "expression": "SUM(amount)", "d3format": "$,.0f"},
        {"metric_name": "orders", "verbose_name": "Заказов", "expression": "COUNT(DISTINCT order_no)", "d3format": ",d"},
        {"metric_name": "avg_order", "verbose_name": "Средний заказ", "expression": "SUM(amount) / COUNT(DISTINCT order_no)", "d3format": "$,.0f"},
        {"metric_name": "qty_sum", "verbose_name": "Штук", "expression": "SUM(qty)", "d3format": ",d"},
    ],
})

# --- графики ------------------------------------------------------------------
BASE_PARAMS = {"datasource": f"{ds_id}__table", "adhoc_filters": [], "time_range": "No filter", "color_scheme": "amina"}


def chart(name, viz, **params):
    p = BASE_PARAMS | {"viz_type": viz} | params
    return api("POST", "/api/v1/chart/", {
        "slice_name": name, "viz_type": viz, "datasource_id": ds_id,
        "datasource_type": "table", "params": json.dumps(p),
    })["id"]


k1 = chart("Сумма закупок", "big_number_total", metric="revenue", y_axis_format="$,.0f", subheader="за выбранный период", header_font_size=0.4, subheader_font_size=0.125)
k2 = chart("Заказов", "big_number_total", metric="orders", y_axis_format=",d", subheader="оформлено", header_font_size=0.4, subheader_font_size=0.125)
k3 = chart("Средний заказ", "big_number_total", metric="avg_order", y_axis_format="$,.0f", subheader="на один заказ", header_font_size=0.4, subheader_font_size=0.125)
bars = chart("Закупки по месяцам", "echarts_timeseries_bar", x_axis="month", xAxisForceCategorical=True,
             x_axis_sort_asc=True, metrics=["revenue"], groupby=["category"], stack="Stack", orientation="vertical",
             y_axis_format="$,.0f", show_legend=True, legendType="plain", legendOrientation="bottom", rich_tooltip=True, tooltipSortByMetric=True, row_limit=10000,
             truncateXAxis=True, zoomable=False, y_axis_title="", x_axis_title="")
pie = chart("По категориям", "pie", groupby=["category"], metric="revenue", donut=True,
            innerRadius=48, outerRadius=72, show_labels=False, show_legend=True, legendOrientation="right",
            legendType="plain", number_format="$,.0f", row_limit=10, sort_by_metric=True)
top = chart("Что берёте чаще всего", "table", query_mode="aggregate", groupby=["product", "category"],
            metrics=["qty_sum", "revenue"], timeseries_limit_metric="revenue", order_desc=True, row_limit=10,
            server_pagination=False, include_search=False, show_cell_bars=False, color_pn=False,
            column_config={"revenue": {"d3NumberFormat": "$,.0f"}, "qty_sum": {"d3NumberFormat": ",d"}})

# --- дашборд ------------------------------------------------------------------
layout = {"DASHBOARD_VERSION_KEY": "v2",
          "ROOT_ID": {"type": "ROOT", "id": "ROOT_ID", "children": ["GRID_ID"]},
          "GRID_ID": {"type": "GRID", "id": "GRID_ID", "children": [], "parents": ["ROOT_ID"]},
          "HEADER_ID": {"id": "HEADER_ID", "type": "HEADER", "meta": {"text": DASH_TITLE}}}
rows = [[(k1, 4, 22), (k2, 4, 22), (k3, 4, 22)], [(bars, 12, 58)], [(pie, 5, 58), (top, 7, 58)]]
names = {k1: "Сумма закупок", k2: "Заказов", k3: "Средний заказ", bars: "Закупки по месяцам", pie: "По категориям", top: "Что берёте чаще всего"}
for i, row in enumerate(rows, 1):
    rid = f"ROW-{i}"
    layout["GRID_ID"]["children"].append(rid)
    layout[rid] = {"type": "ROW", "id": rid, "children": [], "parents": ["ROOT_ID", "GRID_ID"], "meta": {"background": "BACKGROUND_TRANSPARENT"}}
    for cid, w, h in row:
        key = f"CHART-{cid}"
        layout[rid]["children"].append(key)
        layout[key] = {"type": "CHART", "id": key, "children": [], "parents": ["ROOT_ID", "GRID_ID", rid],
                       "meta": {"chartId": cid, "width": w, "height": h, "sliceName": names[cid]}}

all_scope = {"rootPath": ["ROOT_ID"], "excluded": []}
native_filters = [
    {"id": "NATIVE_FILTER-period", "name": "Период", "filterType": "filter_time", "type": "NATIVE_FILTER",
     "targets": [{}], "controlValues": {}, "cascadeParentIds": [], "scope": all_scope, "description": "",
     "defaultDataMask": {"filterState": {"value": "No filter"}, "extraFormData": {"time_range": "No filter"}}},
    {"id": "NATIVE_FILTER-category", "name": "Категория", "filterType": "filter_select", "type": "NATIVE_FILTER",
     "targets": [{"datasetId": ds_id, "column": {"name": "category"}}], "cascadeParentIds": [], "scope": all_scope,
     "controlValues": {"multiSelect": True, "enableEmptyFilter": False, "defaultToFirstItem": False,
                       "inverseSelection": False, "searchAllOptions": False},
     "defaultDataMask": {"filterState": {}, "extraFormData": {}}, "description": ""},
]

# Цвет каждой категории закреплён: у всех клиентов и во всех графиках одинаковый
LABEL_COLORS = {
    "Грунты и субстраты": "#1d5c3c", "Горшки литые твёрдые": "#b5582a", "Кассеты и поддоны": "#2f8f5b",
    "Агроткань и укрытие": "#2c5d8f", "Крепёж и аксессуары": "#8a5f00", "Удобрения и питание": "#7fd0a0",
    "Горшки мягкие формованные": "#c98a5e",
}

# CSS дашборда — то, чего нет в токенах темы. Применяется и во встроенном виде.
CSS = (ROOT / "dashboard.css").read_text()

dash_id = api("POST", "/api/v1/dashboard/", {
    "dashboard_title": DASH_TITLE, "published": True, "css": CSS,
    "position_json": json.dumps(layout),
    "json_metadata": json.dumps({"native_filter_configuration": native_filters, "color_scheme": "amina",
                                 "cross_filters_enabled": True, "label_colors": LABEL_COLORS, "shared_label_colors": [],
                                 "refresh_frequency": 0, "expanded_slices": {}, "timed_refresh_immune_slices": [],
                                 "chart_configuration": {}}),
})["id"]
for cid in names:
    api("PUT", f"/api/v1/chart/{cid}", {"dashboards": [dash_id]})

# Встраивание: allowed_domains — откуда можно показывать (пусто = откуда угодно с валидным токеном)
emb = api("POST", f"/api/v1/dashboard/{dash_id}/embedded", {"allowed_domains": ["http://localhost:8089", "http://127.0.0.1:8089"]})["result"]
(ROOT / "embed.json").write_text(json.dumps({"dashboardId": emb["uuid"], "supersetDomain": BASE}, indent=2) + "\n")
print(f"Дашборд {dash_id}: {BASE}/superset/dashboard/{dash_id}/  · embed uuid {emb['uuid']}")
