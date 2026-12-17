"""Русский интерфейс Superset. В образе есть только исходник перевода (messages.po),
а интерфейсу нужны собранные messages.json (фронтенд) и messages.mo (бэкенд).
Запускается внутри контейнера: docker exec -u root amina-superset python /app/demo/build_ru.py
"""
import json
from pathlib import Path

from babel.messages.mofile import write_mo
from babel.messages.pofile import read_po

d = Path("/app/superset/translations/ru/LC_MESSAGES")
with open(d / "messages.po", "rb") as f:
    cat = read_po(f, locale="ru")

data = {"": {"domain": "superset", "lang": "ru",
             "plural_forms": "nplurals=3; plural=(n%10==1 && n%100!=11 ? 0 : n%10>=2 && n%10<=4 && (n%100<10 || n%100>=20) ? 1 : 2)"}}
for m in cat:
    if not m.id or not m.string or m.fuzzy:
        continue
    if isinstance(m.id, tuple):
        if all(m.string):
            data[m.id[0]] = list(m.string)
    else:
        data[m.id] = [m.string]

# Строки, которых нет в переводе Superset
data.update({"Filters and controls": ["Фильтры"], "Select all": ["Выбрать все"]})

(d / "messages.json").write_text(json.dumps({"domain": "superset", "locale_data": {"superset": data}}, ensure_ascii=False))
with open(d / "messages.mo", "wb") as f:
    write_mo(f, cat)
print(f"ru: {len(data) - 1} строк перевода")
