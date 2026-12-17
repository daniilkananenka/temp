"""Синтетические закупки трёх демо-клиентов за 2025–2026 годы -> data/amina_demo.db (SQLite).

Товары и категории — из каталога сайта (site/seed-data/products.json).
Сезонность как у рассады: пик в феврале–апреле, провал летом.
"""
import json
import random
import sqlite3
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent
catalog = json.loads((ROOT.parent / "site/seed-data/products.json").read_text())
cats = {k: v["title"] for k, v in catalog["categories"].items()}
products = [p for p in catalog["products"] if p.get("price")]

CLIENTS = [
    # id, название, город, сколько заказов в сезонный месяц, любимые категории
    ("c1", "ООО «Зелёный двор»", "Минск", 9, ["kassety", "gorshki-litye", "grunt"]),
    ("c2", "КФХ «Ягодное поле»", "Брест", 5, ["agrotkan", "udobreniya", "kassety"]),
    ("c3", "ИП Ковалёв А. С.", "Гомель", 3, ["gorshki-myagkie", "grunt", "krepezh"]),
]
SEASON = {1: 0.7, 2: 1.3, 3: 1.6, 4: 1.4, 5: 0.9, 6: 0.4, 7: 0.3, 8: 0.4, 9: 0.6, 10: 0.7, 11: 0.6, 12: 0.4}
STATUSES = ["Отгружен"] * 8 + ["Оплачен"] * 3 + ["В работе"]

rnd = random.Random(42)
rows = []
order_no = 1000
d = date(2025, 1, 1)
end = date(2026, 11, 18)
while d <= end:
    for cid, name, city, per_month, fav in CLIENTS:
        if rnd.random() < per_month * SEASON[d.month] / 30:
            order_no += 1
            status = "В работе" if (end - d).days < 10 else rnd.choice(STATUSES[:-1])
            for _ in range(rnd.randint(2, 6)):
                cat = rnd.choice(fav) if rnd.random() < 0.75 else rnd.choice(list(cats))
                pool = [p for p in products if p["cat"] == cat] or products
                p = rnd.choice(pool)
                qty = rnd.choice([50, 100, 200, 500]) if p["price"] < 3 else rnd.randint(10, 80) if p["price"] < 50 else rnd.randint(1, 4)
                rows.append((
                    f"A-{order_no}", d.isoformat(), cid, name, city, cats[p["cat"]], p["name"], p.get("code") or p["id"],
                    qty, round(qty * p["price"] * rnd.uniform(0.92, 1.0), 2), status,
                ))
    d += timedelta(days=1)

(ROOT / "data").mkdir(exist_ok=True)
db_path = ROOT / "data/amina_demo.db"
db_path.unlink(missing_ok=True)
con = sqlite3.connect(db_path)
con.execute("""
create table sales (
  order_no text, order_date date, client_id text, client text, city text,
  category text, product text, sku text, qty integer, amount real, status text
)""")
con.executemany("insert into sales values (?,?,?,?,?,?,?,?,?,?,?)", rows)
con.commit()
print(f"{db_path}: {len(rows)} строк, заказов {len({r[0] for r in rows})}")
