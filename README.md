# Amina — проект DivaTech

Материалы по клиенту **Amina** (производитель пластиковых изделий для рассады, Гродно; сайты amina.by, aminaplast.ru, aminaplast.kz) и демонстрационный прототип нового сайта.

## Структура

```
amina/
├── analysis/               Аналитика и исследование
│   ├── tech-audit.md           Технический разбор трёх сайтов (находки Н1–Н14)
│   ├── research.md             Компания, конкуренты, сегменты, задачи
│   ├── hypotheses.md           Гипотезы по автоматизации
│   ├── market-research-data-layer.md   Ресёрч «единый слой данных»
│   ├── stage0-platform-comparison.md   Сравнение платформ для этапа 0
│   ├── decisions-2026-11-12.md         Решения 12.11: сайт, CMS, архитектура ядра (ядро как продукт)
│   ├── research-notes/         Сырые заметки ресёрча
│   ├── recon/                  Разведка сайтов (HTML, заголовки, DNS, sitemap, GTM, калькуляторы)
│   ├── source/                 Исходники: встречи, сообщения, голосовые; recordings/ — записи созвонов (не в git)
│   └── transcripts/            Расшифровки голосовых и созвонов
│
└── site/                   Демо сайта (этап #0): Next.js, статичная сборка, кабинет с юрлицами и дебиторкой
```

КП (вёрстка и заметки) — `../brand/products/amina-kp/`. Черновики текста КП удалены 12.11, есть в истории git.

## Сайт

```bash
cd site && npm install && npm run dev      # http://localhost:3000
```

Сценарии показа, демо-доступ и устройство — в [site/README.md](site/README.md),
скорость — в [site/benchmarks/summary.md](site/benchmarks/summary.md).
