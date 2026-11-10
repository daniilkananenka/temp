> **СТАТУС: ГОТОВО** (08.11.2026). Celonis: продукт, цены, сравнение с Palantir, 4 кейса O2C (маркетинг вендора) + критика, РФ/СНГ-аналоги, выводы для КП.

# Celonis (process mining / process intelligence) — применимость для Amina

Пометки источника: **[маркетинг]** — материал Celonis/партнёра (самоотчёт), **[независимый]** — пресса, аналитики, отзывы, научные работы.

## 1. Что Celonis продаёт сейчас и как устроена модель данных

### Вывод
Celonis эволюционировал от «process mining по журналу событий» к «Process Intelligence Platform»: в центре — **Process Intelligence Graph (PI Graph)**, объектно-центричная модель «объекты + события + связи» поверх данных из ERP/CRM; сверху — аналитика, автоматизации (Action Flows / Orchestration Engine) и с 2025 г. — слой для ИИ-агентов (MCP-сервер). Коннекторы — под крупные западные системы (SAP, Oracle, Salesforce, Dynamics, ServiceNow); готовых коннекторов к 1С/МойСклад/Битрикс24 не найдено.

### Факты
- PI Graph Celonis называет «фундаментальным семантическим слоем» — системно-независимым объектно-центричным цифровым двойником операций, объединяющим данные из нескольких систем — [docs.celonis.com: Process Intelligence Graph](https://docs.celonis.com/en/process-intelligence-graph.html) [маркетинг/документация; страница теперь за логином, суть — из поисковой выдачи 07.11.2026]
- Модель (OCDM — object-centric data model) состоит из **объектов** (типы: счёт, заказ на закупку, заказ клиента и т.п.), **событий** и **связей** объект↔объект и событие↔объект; одно событие может ссылаться на несколько объектов; есть «master data» объекты без событий; можно добавлять свои атрибуты, связи, типы объектов/событий; «perspectives» — отфильтрованные представления под конкретный анализ — [docs.celonis.com: object-centric data model](https://docs.celonis.com/en/the-object-centric-data-model.html), [docs.celonis.com: OCPM](https://docs.celonis.com/en/object-centric-process-mining.html) [документация]
- Отличие от классического process mining: case-centric следует за одним case ID по линейному потоку; object-centric связывает события со всеми затронутыми объектами — там же. Celonis рекомендует стартовать с готовых «core processes» (преднастроенные типы объектов/событий под O2C, P2P и т.д.), а не строить модель вручную — там же
- Celosphere 2025 (Мюнхен, 04.11.2025): GA **Celonis Data Core** (zero-copy двунаправленная интеграция с data lake — Databricks, Microsoft), GA **Orchestration Engine** (оркестрация ИИ-агентов, людей и систем в сквозных процессах), **Process Intelligence MCP Server** (контекст PI Graph для ИИ-агентов, в т.ч. в Amazon Bedrock и Microsoft Copilot Studio), Celonis Networks (неструктурированные данные — PDF, письма, данные партнёров), «60+ преднастроенных объектов и событий» — [Celonis press release, 04.11.2025](https://www.celonis.com/de/news/press/celonis-unveils-platform-innovations-to-power-the-ai-driven-composable-enterprise); [itwire](https://itwire.com/business-it-news/data/celonis-unveils-ai-driven-platform-innovations-at-celosphere-2025.html); [VentureBeat (спонсорский материал Celonis)](https://develop.venturebeat.com/ai/celosphere-2025-where-enterprise-ai-moved-from-experiment-to-execution) [маркетинг]
- AgentC (бренд набора ИИ-агентов/интеграций с агентными платформами, анонс 2024) в найденных материалах 2025 не упоминается — актуальный статус не проверен.
- Коннекторы: в каталоге есть SAP ECC/BW, SAP S/4HANA (on-prem/private и public cloud; отдельный on-prem extractor для SAP), Oracle Fusion Cloud, Oracle EBS, Salesforce (Sales+Service Cloud), ServiceNow, Microsoft Dynamics 365 CRM и F&O, Dynamics AX — [docs.celonis.com: Connection catalog](https://docs.celonis.com/en/connection-catalog.html) (за логином; список — по выдаче), [docs.celonis.com: SAP ECC/S4](https://docs.celonis.com/en/connecting-to-sap-ecc-and-s-4-hana-on-prem-and-private-cloud.html). Celonis заявляет «более 100 Process Connectors» и «600+ команд используют Extractor для SAP» — [Celonis blog](https://www.celonis.com/blog/celonis-process-connectors-free-your-processes-and-fuel-your-ai-revolution) [маркетинг]
- 1С / МойСклад / Битрикс24: в каталоге коннекторов (по доступной выдаче) не фигурируют; упоминаний готовой интеграции не найдено. Подключить их теоретически можно только через универсальные механизмы (БД/JDBC, API, загрузка файлов) с ручным построением модели — это вывод, документацию проверить не удалось (за логином).

### Выводы (inference)
- Концептуально PI Graph ≈ наша идея «единой модели объектов поверх систем», но заточен под **анализ и ускорение процессов** (O2C, P2P), а не под «операционную систему компании» с формами и действиями для сотрудников.
- Для 1С-ландшафта вся ценность «готовых коннекторов и core processes» Celonis теряется — главная работа (выгрузка, маппинг объектов) остаётся ручной.

## 2. Цены и целевой размер клиента

### Вывод
Публичного прайса нет, цена — по запросу (объём данных, число процессов/пользователей). Независимые агрегаторы дают разброс от ~$6k до $130k+/год за отдельные контракты и $60–100k/год за типовой mid-market; плюс внедрение партнёром. Бесплатный план (бывший Snap) с 2024–2026 фактически закрыт для самостоятельной регистрации. Для компании размера Amina (десятки сотрудников, 1С) Celonis нереалистичен ни по цене, ни по коннекторам.

### Факты
- Vendr (агрегатор закупочных данных): медиана контракта **$12 775/год**, диапазон **$6 000 – $130 277** — [Vendr: Celonis](https://www.vendr.com/marketplace/celonis) [независимый, выборка не раскрыта]
- Оценки mid-market внедрения (1–2 процесса, базовые коннекторы) — **$60–100k/год** лицензий; пользователь сообщал **$80–95k/год** за конфигурацию EMS на 10 пользователей; внедрение/партнёры/CoE — сверх лицензии — [SpendHound](https://www.spendhound.com/marketplace/celonis-pricing), [PeerSpot/IT Central Station Q&A](https://www.itcentralstation.com/questions/what-is-your-experience-regarding-pricing-and-costs-for-celonis) [независимые агрегаторы, точность средняя — по выдаче поиска, страницы целиком не проверялись]
- AWS Marketplace: в листингах цена-заглушка, покупка через private offer — [AWS Marketplace](https://aws.amazon.com/marketplace/pp/prodview-f32veo3usywac)
- G-Cloud (госзакупки UK): минимальный срок контракта Process Intelligence Platform — 12 месяцев — [Digital Marketplace UK](https://www.applytosupply.digitalmarketplace.service.gov.uk/g-cloud/services/126717370475188) (по выдаче)
- Бесплатный тариф: Snap (2020) → «Celonis Free Plan»; в мае 2026 участник сообщества пишет, что Celonis «недавно закрыл мгновенный self-serve Free Plan», «Try for Free» даёт в основном Academy/Community; Academic Alliance — только по приглашению преподавателя / academic.alliance@celonis.com. Официального заявления нет — [Celonis Community, 14–22.05.2026](https://community.celonis.com/general-product-q-a-2/celonis-free-plan-academic-alliance-no-longer-accessible-for-new-users-is-this-discontinued-6430); аналогичная жалоба [окт. 2024](https://community.celonis.com/general-q-a-10/celonis-free-plan-and-academic-alliance-no-longer-available-4852); [Academic Alliance](https://www.celonis.com/company/our-programs/academic-alliance) [форум, не подтверждено вендором]
- Отрицательный сигнал по SAP-зависимости: в марте 2025 Celonis подал антимонопольный иск к SAP (затруднение и удорожание доступа к данным SAP в пользу SAP Signavio); в июне 2025 SAP до решения суда согласился не мешать работе Celonis extractor и не брать доп. плату; часть исков суд отклонил, Celonis подал уточнённый иск — [Celonis press](https://www.celonis.com/news/press/legal-update-sap-agrees-to-not-interfere-with-celonis-extractor-in-antitrust-litigation), [Constellation Research](https://www.constellationr.com/blog-news/insights/celonis-sap-reach-data-access-cease-fire-amid-litigation), [Process Excellence Network](https://processexcellencenetwork.com/process-mining/news/celonis-files-updated-complaint-in-sap-antitrust-case) [независимые]. Статус на ноябрь 2026 не проверялся.

### Выводы (inference)
- Даже «нижняя» медиана Vendr ($12,8k/год) — без внедрения и без готового коннектора к 1С; реальный TCO для Amina был бы кратно выше и не окупился бы на десятках сотрудников.
- История с SAP показывает: «слой поверх систем» критически зависит от права/технической возможности выгружать данные — для 1С это решается проще (открытые механизмы обмена, OData/HTTP-сервисы), что — аргумент за собственный слой.

## 3. Celonis vs Palantir Foundry Ontology (и наша концепция)

### Вывод
Оба строят объектную модель бизнеса поверх систем-источников, но с разным «центром тяжести»: Celonis — **процессо-центричный** (события во времени → поток, узкие места, отклонения, KPI процесса; действия — триггеры автоматизаций), Palantir — **объектно/действие-центричный** (объекты, связи, action types как «операционный слой», куда сотрудники и приложения пишут решения). Наша концепция ближе к Palantir, но идея «событий на объектах» из Celonis ценна для аналитики O2C.

### Факты
- Palantir: Ontology — «операционный слой организации» поверх датасетов и моделей; **семантические** элементы — object types, properties, link types; **кинетические** — action types (сбор данных от операторов и оркестрация решений с существующими системами) и functions (бизнес-логика) — [Palantir docs: Ontology overview](https://www.palantir.com/docs/foundry/ontology/overview/) [документация вендора]
- Celonis: OCDM = объекты + **события** + связи; события привязаны к нескольким объектам; анализ строится на «perspectives» и готовых core processes — [docs.celonis.com OCDM](https://docs.celonis.com/en/the-object-centric-data-model.html) [документация]
- Прямого независимого сравнения Celonis vs Palantir в найденных источниках нет (поиск 07.11.2026).

### Выводы (inference)
| | Celonis PI Graph | Palantir Ontology | Наш слой для Amina |
|---|---|---|---|
| Ядро | события процесса на объектах (журнал) | объекты, связи, действия | объекты + связи + действия + журнал событий |
| Главный вопрос | «где и почему процесс тормозит / отклоняется» | «какое решение принять и записать» | «одна карточка клиента/заказа/партии + автоматизации» |
| Действия | Action Flows/Orchestration: триггеры, письма, задачи, агенты | action types с записью обратно, права | действия в 1С/Б24/порталах через API |
| Источники | SAP/Oracle/Salesforce и др. коннекторы | любые через пайплайны | 1С:ERP, 1С:Бух, Б24, Excel, сайты |
| Масштаб клиента | enterprise | enterprise/гос | SMB |
- Полезный приём из Celonis для КП: хранить в слое не только «текущее состояние» объектов, но и **журнал событий** по ним (создан заказ → согласован → отгружен → оплачен) — это даёт метрики O2C (цикл заказа, просрочка оплаты, % вовремя отгруженного) почти бесплатно.

## 4. Кейсы с цифрами (производство / order-to-cash)

Все четыре кейса — **[маркетинг]** (страницы Celonis, самоотчёт заказчика + вендора); независимого подтверждения цифр не найдено. Все — крупные компании на SAP или собственных системах.

### 4.1 Malvern Panalytical (Великобритания, производитель лабораторных приборов, дочка Spectris) — дебиторка / DSO
- Проблема: кредитные блокировки в O2C, разнобой в работе с дебиторкой, письмо клиенту ~12,4 мин, работа с просрочкой начиналась ~через 120 дней после неоплаты.
- Что сделали (старт 2021): Celonis подключён к 3 системам (какие — не названо), выявлены узкие места; шаблонные письма клиентам «в один клик»; дашборд взыскания с RAG-статусами и приоритизацией должников; ежедневный контроль вместо ~120 дней.
- Результат: **DSO −50%** «в течение месяцев»; «миллионы фунтов» высвобожденного кэша; **ROI 17x** за год; расширение на Lead-to-Order.
- Источник: [Celonis: Malvern Panalytical](https://celonis.com/solutions/stories/malvern-panalytical-accounts-receivable) [маркетинг]
- Для Amina: самый релевантный сценарий — дебиторка оптовиков (BY/RU/KZ) — делается и без Celonis: объединённые данные «отгрузка (1С) + оплата (1С:Бух) + менеджер (Б24)» + приоритизация + шаблонные напоминания.

### 4.2 Stora Enso (Финляндия/Швеция, упаковка и биоматериалы) — исполнение заказов / OTIF
- Проблема: исполнение заказов на ручном труде — поиск причин задержек в нескольких системах, обновления клиентам по email, ручные отчёты.
- Что сделали: собственные (bespoke) системы с малым числом готовых коннекторов; внутренняя команда citizen developers на Celonis Studio; алерты о задержках, автообновление статусов, маршрутизация уведомлений в back/front office, кейсы в Salesforce для общения с клиентом. Go-live — январь 2023.
- Результат (данные 2023): **OTIF +20%**; клиент получает обновление по заказу за ≤1 рабочий день вместо нескольких дней; 50+ пользователей, 1 000+ задач; 50% пользователей отмечают снижение ручной работы.
- Источник: [Celonis: Stora Enso](https://celonis.com/customer/stora-enso-order-fulfillment) [маркетинг]
- Для Amina: аналог — автоуведомление оптового клиента о статусе заказа/задержке отгрузки (сезонный спрос на кассеты для рассады).

### 4.3 RATIONAL AG (Германия, оборудование для профкухонь) — order management в SAP
- Проблема: документация процессов не соответствует реальности; ручные обходные пути, заказы FIFO, ручные правки полей SAP, задержки согласований → заблокированные заказы и длинный цикл продаж.
- Что сделали: пилоты 2019 (США, Франция, Япония), O2C-воркшопы, чистка мастер-данных и контроль полей SAP; в 2021 совместно с Celonis — приложение Order Management Execution: ролевые представления, приоритизация, алерты, next-best-action, действия из приложения (переход в SAP, предзаполненные письма).
- Результат: цикл продаж по заблокированным заказам **−40%**; **120 000** ручных операций устранено; first-time-right до **+30%**; соответствие процессу при релизе заказов **70% → 90%**; 3 300 алертов за 2 года. Сроки по большинству метрик не указаны.
- Источник: [Celonis: RATIONAL](https://www.celonis.com/solutions/stories/rational-customer-experience-process-mining) [маркетинг]

### 4.4 DSM (Нидерланды, нутрициология/биотех) — O2C, кредитные и отгрузочные блокировки
- Проблема: много ручных вмешательств в O2C (правки цены, количества, площадки по заблокированным заказам) → страдает OTIF.
- Что сделали (с 2020, с Accenture): анализ причин в Celonis — **>60% кредитных и отгрузочных блокировок признаны избыточными**; алерты по заказам с риском опоздания; прототипы автоматического снятия блокировок в SAP; обучение команд.
- Результат: ценность пилота за 3 месяца; блокировки отгрузки −10%; ручные изменения заказов −10%; FTR в APAC **18% → 42%**; OTIF в Северной Америке **84% → 90%** за 6 мес.
- Источник: [Celonis: DSM](https://www.celonis.com/solutions/stories/dsm-execution-management-process-mining) [маркетинг]
- Для Amina: идея «найти, какие блокировки/ручные правки заказов лишние» применима к сценарию «заказ из B2B-портала → 1С», но требует сначала накопить журнал событий.

### 4.5 Критика и ограничения [независимые / полунезависимые]
- **Объём работы с данными.** Широко цитируется оценка Gartner: ~80% усилий в process mining уходит на поиск, выгрузку и трансформацию данных; первоисточник (Gartner Market Guide) проверить не удалось (платный). Академическое исследование факторов успеха process mining (QUT, Mamudu et al.) рассматривает качество данных как ключевой фактор — [QUT eprints](https://eprints.qut.edu.au/233144/1/A_process_mining_success_factors_model_Mamudu_et_al.pdf) [научная работа; цифра 60–90% усилий на предобработку — из выдачи поиска, в PDF не сверена]
- **Ценность ≠ реализованная ценность.** Deloitte Global Process Mining Survey 2021: 84% респондентов считают, что process mining приносит ценность — [Deloitte KZ](https://www.deloitte.com/kz/en/services/risk-advisory/research/global-process-mining-survey-2021.html); в выдаче встречается цифра «лишь 31% сказали, что меры по оптимизации реально дали ценность» — первоисточник не найден, использовать нельзя. Важно: Deloitte — партнёр Celonis, отчёт продвигается Celonis ([celonis.com](https://www.celonis.com/insights/reports/global-process-mining-survey)) — полунезависимый.
- **Зависимость от доступа к данным ERP**: конфликт Celonis vs SAP 2025 (см. раздел 2) — даже лидер рынка рискует потерять/удорожить доступ к данным клиента.
- **Цена и enterprise-фокус**: $60–100k+/год за mid-market внедрение по агрегаторам (раздел 2); free plan закрыт для self-serve.
- **Сам Сбер** (крупнейший игрок РФ) говорит, что process mining «наиболее актуален для крупных компаний со сложными процессами» — [ComNews, 04.09.2024](https://www.comnews.ru/digital-economy/content/235037/2024-09-04/2024-w36/1012/finansovyy-effekt-dlya-sbera-primeneniya-process-mining-prevysil-20-mlrd-rubley) [независимый]

## 5. Celonis в РФ/РБ/СНГ и локальные аналоги

### Вывод
Официального заявления Celonis об уходе из России в 2022 г. найти не удалось (в новостях об уходе SAP/Oracle и др. Celonis не упоминается). Российские обзоры говорят об уходе «ряда иностранных вендоров» и замещении их Proceset, Sber Process Mining, VK Process Mining, «Промайн». Рынок РФ маленький (~0,9 млрд ₽ в 2024) и ориентирован на банки/госсектор/крупный бизнес; кейсов process mining на 1С у производителя/дистрибьютора размера Amina не найдено.

### Факты
- До 2022: в индексе CNews есть запись «19.10.2020 — Продажи SAP Process Mining by Celonis стартуют из российского дата-центра» — [CNews, индекс](https://www.cnews.ru/book/mutual/415/65257) (страница за капчей, текст — по выдаче поиска; не сверено).
- Статус Celonis в РФ/РБ после 2022: подтверждающего источника нет (поиски 07.11.2026 по EN/RU, Yale CELI — Celonis в выдаче не фигурирует). SAP в марте 2022 приостановил продажи в РФ — [TechCentral, 03.03.2022](https://techcentral.co.za/tech-companies-turn-the-screws-on-russia/208418/), т.е. канал «SAP Process Mining by Celonis» в РФ точно закрыт (вывод).
- Российский рынок process mining: 0,9 млрд ₽ (2024), прогноз ~70% роста в год до 2028 (в статье 7,3 и 7,8 млрд ₽ — расхождение); J'son & Partners — 1,1 млрд ₽ за 2023 — [ComNews, 24.01.2025](https://www.comnews.ru/content/237350/2025-01-24/2025-w04/1008/rynok-process-mining-vyrastet-09-do-78-mlrd-rub-k-2028-g) [независимый]
- Обзор рынка: после ухода иностранных вендоров компании переходят на Proceset, Sber Process Mining, VK Process Mining — [vc.ru](https://vc.ru/future/1705079-resheniya-process-mining-v-rossii-obzor-i-trendy) [блог, средняя надёжность]; лидеры среди российских — Proceset, Промайн, VK Tech — [AXENIX, исследование, март 2026 (PDF)](https://axenix.pro/wp-content/uploads/2026/03/Process_Task_Mining_Research.pdf) [консалтинг; по выдаче]
- **Proceset** (ГК «Инфомаксимум», с 2017): Process Mining, Task Mining, мультипроцессная аналитика, CJM; в обзоре назван «нашим Celonis» — [vc.ru: Process Mining в России](https://vc.ru/1590061-process-mining-v-rossii-chto-proishodit), [infomaximum.com](https://www.infomaximum.com/product) [маркетинг/блог]
- **Sber Process Mining**: внутри Сбера с 2018, на внешнем рынке с 2023, в Реестре российского ПО; эффект для Сбера >20 млрд ₽ (позже — >21 млрд ₽); >40 внешних компаний; сам Сбер: решение «наиболее актуально для крупных компаний со сложными процессами» — [ComNews, 04.09.2024](https://www.comnews.ru/digital-economy/content/235037/2024-09-04/2024-w36/1012/finansovyy-effekt-dlya-sbera-primeneniya-process-mining-prevysil-20-mlrd-rubley), [ComNews, 24.01.2025](https://www.comnews.ru/content/237350/2025-01-24/2025-w04/1008/rynok-process-mining-vyrastet-09-do-78-mlrd-rub-k-2028-g), [Сбер Developers, 03.03.2023](https://developers.sber.ru/portal/news/sber-process-mining-dlya-vneshnih-kompanii-03-03-2023)

### СНГ-кейсы (не производство)
- **Россельхозбанк + Proceset**: оцифровано >700 бизнес-операций и 14 процессов (кредитование, розница, операционный и корпоративный блоки); финансовых результатов в выдаче нет — [vc.ru](https://vc.ru/1590061-process-mining-v-rossii-chto-proishodit) [блог/маркетинг]
- **Чувашия + Sber Process Mining**: технология применена в МФЦ, региональном центре закупок и централизованных бухгалтериях муниципалитетов — [ComNews, 23.01.2025](https://www.comnews.ru/content/237355/2025-01-23/2025-w04/1011/pri-sodeystvii-sbera-chuvashii-vnedrili-process-mining-gosupravlenie) [независимый; цифры эффекта не проверялись]

### Пробелы
- ABBYY Timeline, Polymedia — статус и кейсы в СНГ не проверялись (лимит поиска).
- Кейсы process mining на данных 1С у производителя/оптовика СНГ — не найдены.
- Наличие у Proceset/Sber готовых коннекторов к 1С — не подтверждено источником.

## Подходит ли Amina / что взять в КП

**Celonis как продукт — не подходит:** enterprise-цены ($12k медиана по Vendr, реально $60–100k+/год + внедрение), нет коннекторов к 1С/МойСклад/Битрикс24, free plan закрыт, статус в РФ/РБ после 2022 неясен (риск санкций/оплаты). Российские аналоги (Sber PM, Proceset) по позиционированию тоже для крупных компаний; кейсов на масштабе Amina нет.

**Что взять в КП (как аргументы и приёмы, а не как продукт):**
1. **Легитимизация концепции.** Лидер рынка ($ млрд-компания) в 2025 сделал центром продукта «объектно-центричную модель бизнеса поверх систем» (PI Graph) и выдаёт её ИИ-агентам через MCP — тот же тренд, что Palantir Ontology. Наш слой = «то же самое, в масштабе и бюджете Amina, на 1С».
2. **Журнал событий в модели.** Хранить не только объекты (клиент, заказ, отгрузка, оплата, партия), но и события по ним → метрики O2C «из коробки»: время цикла заказа, % отгрузок в срок, DSO/просрочка дебиторки по клиентам/странам.
3. **Сценарии с доказанной ценностью (кейсы — маркетинг Celonis, подавать как «ориентир», не как обещание):**
   - дебиторка оптовиков: приоритизация должников + шаблонные напоминания (Malvern: DSO −50%);
   - проактивное уведомление клиента о статусе/задержке заказа (Stora Enso: OTIF +20%, обновление за 1 день);
   - поиск лишних ручных правок/блокировок заказов (DSM: >60% блокировок лишние; RATIONAL: −40% цикл заблокированных заказов).
4. **Честные риски в КП** (повышают доверие): основная работа — данные (оценка Gartner ~80% усилий); ценность появляется только если по инсайтам меняют процесс и есть владелец; на старте выбрать 1–2 процесса (O2C/дебиторка), а не «оцифровать всё».
5. **Позиционирование:** «не process mining ради картинок процесса, а операционный слой: единая карточка + действия + автоматизации; аналитика процесса — бонус от журнала событий».
