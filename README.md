# Amina — проект DivaTech

Материалы по клиенту **Amina** (производитель пластиковых изделий для рассады, Гродно; сайты amina.by, aminaplast.ru, aminaplast.kz) и демонстрационный прототип нового сайта.

## Структура

```
amina/
├── analysis/               Аналитика и исследование
│   ├── tech-audit.md           Технический разбор трёх сайтов (находки Н1–Н14)
│   ├── research.md             Компания, конкуренты, сегменты, задачи
│   ├── hypotheses.md           Гипотезы по автоматизации (финал; v1 — черновик)
│   ├── market-research-data-layer.md   Ресёрч «единый слой данных»
│   ├── stage0-platform-comparison.md   Сравнение платформ для этапа 0
│   ├── research-notes/         Сырые заметки ресёрча
│   ├── recon/                  Разведка сайтов (HTML, заголовки, DNS, sitemap, GTM, калькуляторы)
│   ├── source/                 Исходники: встречи, сообщения, голосовые; recordings/ — записи созвонов (не в git)
│   └── transcripts/            Расшифровки голосовых и созвонов
│
├── proposal/               Коммерческое предложение (рабочие версии текста)
│   ├── kp-v2-draft.md, kp-v2-slides.md   Текст v2 и решения по слайдам
│   ├── kp-text.md, kp-plan.md            v1 (устарело, история)
│   ├── alternatives.md, stack.md         Альтернативы и выбор стека
│   └── Актуальная вёрстка КП — ../brand/products/amina-kp/ (deck.html, notes.md)
│
└── site/                   Демо сайта (этап #0): Next.js, статичная сборка, кабинет с юрлицами и дебиторкой
```

## Сайт

```bash
cd site && npm install && npm run dev      # http://localhost:3000
```

Сценарии показа, демо-доступ и устройство — в [site/README.md](site/README.md),
скорость — в [site/benchmarks/summary.md](site/benchmarks/summary.md).
