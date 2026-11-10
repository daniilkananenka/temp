# Amina: технический разбор сайтов снаружи

Дата: 05.11.2026. Сайты: amina.by, aminaplast.ru, aminaplast.kz.

**Как собирали.** Только то, что видит любой посетитель: публичные страницы, HTTP-заголовки, robots.txt, sitemap.xml, публичные JS/CSS, DNS, whois, TLS-сертификаты, публичные контейнеры Google Tag Manager. Пароли не подбирали, сканеры уязвимостей не запускали, защиту хостинга не обходили. Все сырые ответы лежат в [recon/](recon/), ссылки ниже ведут на конкретные строки.

**Как смотреть самому.** У находок, которые видно в браузере, есть блок «👀 Посмотреть самому». Там, где нужно заглянуть в код страницы, нажми Ctrl+U (просмотр исходного кода) и найди нужное по Ctrl+F.

## Открыть прямо сейчас: самое показательное

| Что | Ссылка | Что увидишь |
|---|---|---|
| Внутренний раздел снабжения на .ru открыт как обычная категория | [03 Этикетки](https://aminaplast.ru/materialy-snabzhenie-omts/04-rashodnye-materialy/03-etiketki/) · [02 Пакеты - под ВБ](https://aminaplast.ru/materialy-snabzhenie-omts/04-rashodnye-materialy/02-pakety-pod-vb/) | Внутренняя нумерация «03», «02», стикеры со штрихкодом «на коробку», упаковка под Wildberries, заголовки «купить в Москве» |
| Карта сайта .ru отдаёт поисковикам служебные разделы | [aminaplast.ru/sitemap.xml](https://aminaplast.ru/sitemap.xml) | Ctrl+F: `materialy-snabzhenie-omts`, `transport/kitaj`, `tovary-v-razrabotke`, `podolsk` |
| Сайт amina.by открывается без HTTPS | [http://amina.by/](http://amina.by/) | В адресной строке «Не защищено», редиректа на https нет |
| Админки открыты всем и подписаны разработчиком | [amina.by/admin/](https://amina.by/admin/) · [aminaplast.kz/admin/](https://aminaplast.kz/admin/) | Логотип ocStore, в подвале «Разработка сайта Webnet.by» |
| Калькулятор шлёт данные клиентов на сторонний сервис | [aminaplast.ru/kalkulyator/pitomnik.html](https://aminaplast.ru/kalkulyator/pitomnik.html) | Ctrl+U → Ctrl+F `formsubmit.co` |
| GTM .by и .ru — один контейнер, одно GA4 | [gtm.js?id=GTM-TPHKL8WB](https://www.googletagmanager.com/gtm.js?id=GTM-TPHKL8WB) | Ctrl+F `G-QSPY2JWHKQ`. Тот же ID стоит в коде обоих сайтов |
| Нет DMARC у .by и .ru | [DMARC amina.by](https://mxtoolbox.com/SuperTool.aspx?action=dmarc%3aamina.by&run=toolpage) · [DMARC aminaplast.ru](https://mxtoolbox.com/SuperTool.aspx?action=dmarc%3aaminaplast.ru&run=toolpage) | «No DMARC Record found» |
| Цена в BYN для поисковиков на .ru | [Google Rich Results Test](https://search.google.com/test/rich-results?url=https%3A%2F%2Faminaplast.ru%2Fgorshki-litye-tverdye%2Flitye-litye-kruglye-standartnye%2Fkontejner-d44sm-h32sm-obem-35l-tverdyj-litoj%2F) | В блоке Product → Offer: `priceCurrency: BYN` |

---

## 1. Как это устроено под капотом

### Стек одной строкой
nginx на общем хостинге → PHP 7.4 → **ocStore 3.0** (русская сборка OpenCart) → MySQL. Сверху коммерческая тема **Revolution** и модуль оформления заказа **Simple**. В браузере jQuery 2.1.1 и Bootstrap 3, плюс сторонние скрипты: Яндекс Метрика, Google Tag Manager → GA4, онлайн-чаты, коллтрекинг.

### OpenCart и ocStore
OpenCart — бесплатный движок интернет-магазина на PHP. ocStore — его русская сборка: та же кодовая база плюс русский язык, рубли и SEO-доработки. Признаки, по которым определили:
- логотип ocStore на странице входа в админку ([amina.by/admin.html:26](recon/amina.by/admin.html#L26));
- сессионная кука `OCSESSID` ([aminaplast.ru/headers.txt:9](recon/aminaplast.ru/headers.txt#L9));
- каталог `storage/` в robots.txt ([robots.txt:15](recon/aminaplast.ru/robots.txt#L15)).

Кука `OCSESSID` и `storage/` характерны для ветки **3.0**. Точный номер версии снаружи не виден, его назовёт Артём.

Движок состоит из двух приложений в одной папке:
- `catalog/` — витрина, которую видит покупатель;
- `admin/` — админка, через которую работает Юлия.

Обе части устроены по схеме MVC:
- **controller** принимает запрос;
- **model** ходит в базу MySQL;
- **view** — шаблон, который превращается в HTML.

### Как обрабатывается один запрос
```
Браузер: https://aminaplast.ru/gorshki-litye-tverdye/.../kontejner-d44sm.../
   │
   ▼
nginx (хостинг) ──► index.php
   │   ЧПУ-адрес переводится в route=product/product&product_id=95
   │   (по таблице seo_url в базе)
   ▼
controller/product/product.php
   ├─► model: SELECT из oc_product, oc_product_description, oc_product_special …
   ├─► цена × курс валюты из таблицы oc_currency
   └─► шаблон темы Revolution (.twig) → HTML ~120–190 КБ
   │
   ▼
Браузер дорисовывает страницу и сам загружает:
   ├─ jQuery, Bootstrap, JS темы (с того же хостинга)
   ├─ Яндекс Метрика (вебвизор пишет действия посетителя)
   ├─ GTM → GA4
   ├─ чат Verbox и/или Jivo
   └─ на .by ещё скрипт коллтрекинга call-tracking.by (подменяет номера)
```

Всё интерактивное (корзина, быстрый заказ, «перезвоните мне», подписка) работает через AJAX-запросы к тому же `index.php?route=…`:

| Действие на сайте | Куда уходит запрос | Чей код |
|---|---|---|
| Добавить в корзину | `checkout/cart/add` | ядро OpenCart |
| Мини-корзина | `common/cart/info` | ядро |
| Пересчёт цены при смене количества или опции | `product/product/update_prices` | доработка темы |
| Быстрый заказ, «Заказать звонок», предзаказ | `revolution/revpopuporder`, `revpopupphone`, `revpopuppredzakaz` | модули темы Revolution |
| Подписка на новости | `revolution/revsubscribe/subscribecustomer` | Revolution |
| Оформление заказа и регистрация | `checkout/checkout`, `account/simpleregister` | модуль Simple |

Маршруты собраны из HTML и JS ([amina.by/index.html](recon/amina.by/index.html), [revolution/common.js](recon/aminaplast.ru/catalog/view/javascript/revolution/common.js)).

**После оформления заказа:** заказ записывается в базу сайта, менеджеру уходит письмо, и, со слов Юлии, заказ попадает в МойСклад.

**Обмен с МойСклад** снаружи не виден: он идёт между серверами, а не через браузер. Обычно это модуль, который по cron забирает товары и цены через API МойСклад и отправляет туда заказы. По наблюдению Юлии, изменения доходят примерно за 30 минут, это похоже на расписание cron.

### Почему сайты трудно развивать
- **Модули меняют ядро «на лету».** Модули OpenCart (OCMOD/vQmod) не подключаются как плагины, а вносят правки прямо в код ядра. Чем больше модулей и ручных доработок, тем страшнее что-либо обновлять. Без git и тестовой копии каждое изменение делается сразу на живом сайте.
- **Одна правка — три сайта.** Все три сайта — копии одной установки, которые со временем разошлись (см. [п. 2.3](#23-три-сайта--один-клон-который-разошёлся)). Любую правку нужно повторять трижды.

---

## 2. Сводная таблица стека

| | amina.by | aminaplast.ru | aminaplast.kz |
|---|---|---|---|
| Движок | ocStore 3.0, PHP 7.4.33 [↗](recon/amina.by/headers.txt#L7) | ocStore 3.0, PHP 7.4.33 [↗](recon/aminaplast.ru/headers.txt#L8) | ocStore 3.0, PHP 7.4.33 [↗](recon/aminaplast.kz/headers.txt#L7) |
| Тема / оформление заказа | Revolution / Simple | Revolution / Simple | Revolution / Simple |
| Веб-сервер | nginx, domain.by (s5.domain.by) [↗](recon/amina.by/dns.txt#L2) | nginx-reuseport/1.21.1, Beget [↗](recon/aminaplast.ru/headers.txt#L4) | nginx + Plesk, goodhost.kz [↗](recon/aminaplast.kz/headers.txt#L4) |
| IP сайта (по whois IP) | 93.84.119.240 (Белтелеком, BY) | 45.130.41.24 (Beget, RU) | 185.234.114.50 (Goodhost.KZ, KZ) |
| DNS (NS) | domain.by | Beget | goodhost.kz |
| Почта (MX) | mail.amina.by, **тот же IP, что у сайта** [↗](recon/amina.by/dns.txt#L5) | mx1/mx2.beget.com | mail.aminaplast.kz, **тот же IP, что у сайта** [↗](recon/aminaplast.kz/dns.txt#L5) |
| Домен | ООО «ПНД-Групп», до 25.08.2027 [↗](recon/amina.by/whois.txt#L13) | **частное лицо, оплачен до 19.12.2026** [↗](recon/aminaplast.ru/whois.txt#L17) | LLC PND-Grupp, до 19.05.2027 [↗](recon/aminaplast.kz/whois.txt#L40) |
| TLS | Let's Encrypt, до 20.01.2027 | Let's Encrypt, **до 01.12.2026** [↗](recon/aminaplast.ru/tls.txt#L4) | Let's Encrypt, до 31.01.2027 |
| Метрика | 34846415 [↗](recon/amina.by/index.html#L59) | 56279416 [↗](recon/aminaplast.ru/index.html#L59) | 93664681 [↗](recon/aminaplast.kz/index.html#L60) |
| GTM → GA4 | GTM-TPHKL8WB → G-QSPY2JWHKQ | **тот же** GTM-TPHKL8WB → G-QSPY2JWHKQ | GTM-TG27L5RL → G-4DQ6F8DX78 |
| Чат | Verbox [↗](recon/amina.by/index.html#L3790) | Jivo [↗](recon/aminaplast.ru/index.html#L3943), плюс мёртвый код Verbox [↗](recon/aminaplast.ru/index.html#L3935) | нет |
| Коллтрекинг | call-tracking.by [↗](recon/amina.by/index.html#L3798) | нет | нет |
| URL в sitemap | 557 | 1239 | 561 |

### 2.3. Три сайта — один клон, который разошёлся
- **Один и тот же код.** Статические JS-файлы и основной CSS темы на всех трёх сайтах совпадают побайтно (md5). Различаются CSS-переопределения (`stylesheet_change.css`):
  - .by — 1144 строки;
  - .ru — 1161 строка;
  - .kz — 54 строки.

  HTML при этом, конечно, разный. Его не хранят файлом, а каждый раз собирают на сервере из шаблонов темы (.twig) и данных в базе: меню, баннеров, текстов, настроек темы. Например, кнопка калькулятора есть только на .ru: ссылка в шапке и плавающая кнопка внизу ([index.html:610](recon/aminaplast.ru/index.html#L610), [index.html:3532](recon/aminaplast.ru/index.html#L3532)). Сами шаблоны закрыты от скачивания (403). Поэтому снаружи не определить, где появилась эта кнопка: в правленом шаблоне .ru или в HTML-блоке из настроек темы в админке (Revolution позволяет вставлять свой HTML в шапку). Это вопрос к Артёму. От ответа зависит, сколько ручных правок придётся переносить при объединении сайтов.
- **Одна и та же база.** У одного и того же товара на всех трёх сайтах `product_id=95`, а артикул и минимальный заказ одинаковые ([by](recon/amina.by/product.html#L1743), [ru](recon/aminaplast.ru/product.html#L1957), [kz](recon/aminaplast.kz/product.html#L1897)). Значит, базы склонированы из одной.

Отсюда следует, что объединить три сайта в одну установку с тремя витринами технически реально: структура данных у них общая.

---

## 3. Находки

Отсортированы по силе аргумента для разговора с Павлом.

### 🔴 Н1. На .ru в поиск отдаются внутренние разделы: снабжение, логистика, товары в разработке
В [sitemap.xml](recon/aminaplast.ru/sitemap.xml) российского сайта, то есть в списке, который сайт сам отдаёт Яндексу и Google, есть такие разделы:
- `materialy-snabzhenie-omts`, 255 URL: красители, термоэтикетки, картриджи смазки для литья, штангенциркули;
- `transport`, 22 URL: «Китай», «запчасти для ТПА», «формы», маршрут «Подольск → Кончинка»;
- `10-tovary-v-razrabotke`, 8 URL: новинки до выпуска (Аврора 16 л, Стелла-куб, балконный ящик);
- 59 товаров без ЧПУ (`index.php?route=product/product&product_id=…`).

Проверили все 345 URL по одному ([status.tsv](recon/aminaplast.ru/leaked/status.tsv)):
- **302 отдают 404.** Товары отключены, но sitemap продолжает отдавать их поисковикам вместе с внутренними названиями: «запчасти из Китая», «Хайтянь станок ТПА», «Аврора 16 л».
- **43 страницы открыты и продаются как товар:**
  - 25 из ОМТС: этикетки и стикеры со штрихкодом «на коробку», пакеты ПВД из раздела «пакеты под ВБ» (упаковка для Wildberries). Заголовок у каждой «…купить в Москве, цена»;
  - 18 товаров без ЧПУ, например удобрение Universol 25 кг.
- **2 внутренние категории открываются целиком**, как обычный раздел каталога: «03 Этикетки» (16 позиций) и «02 Пакеты - под ВБ» (13 позиций). Номера «03» и «02» — внутренняя нумерация папок в МойСклад.

Закупочные цены не утекли: в этих разделах стоит «Цену уточняйте». Утекает структура снабжения, ассортимент в разработке и логистика.

На .by и .kz таких разделов в sitemap нет.

> **👀 Посмотреть самому**
> - Открытые категории: [03 Этикетки](https://aminaplast.ru/materialy-snabzhenie-omts/04-rashodnye-materialy/03-etiketki/), [02 Пакеты - под ВБ](https://aminaplast.ru/materialy-snabzhenie-omts/04-rashodnye-materialy/02-pakety-pod-vb/).
> - Открытые карточки:
>   - [термоэтикетки 70×100](https://aminaplast.ru/materialy-snabzhenie-omts/04-rashodnye-materialy/03-etiketki/termoetiketki-70h100-500-sht/);
>   - [стикеры со штрихкодом](https://aminaplast.ru/materialy-snabzhenie-omts/04-rashodnye-materialy/03-etiketki/stikery-58h40-evrostandart-d105-nabor-5-sht-so-shtrihkodom/);
>   - [пакет ПВД под ВБ](https://aminaplast.ru/materialy-snabzhenie-omts/04-rashodnye-materialy/02-pakety-pod-vb/paket-pvd-550mm700mm35mkm-1000-sht/);
>   - [товар без ЧПУ](https://aminaplast.ru/index.php?route=product/product&product_id=1602).
> - Карта сайта: [aminaplast.ru/sitemap.xml](https://aminaplast.ru/sitemap.xml). Поищи Ctrl+F `transport/kitaj-1`: там будут «zapchasti-iz-kitaya» и «hajtyan-stanok-tpa». Потом `rf-podolsk` и `10-tovary-v-razrabotke`. Сами страницы отдают «Товар не найден», но названия видны прямо в карте.
> - Попали ли эти страницы в поиск (снаружи мы это не проверяли):
>   - Яндекс: [site: термоэтикетки](https://yandex.ru/search/?text=site%3Aaminaplast.ru%20%D1%82%D0%B5%D1%80%D0%BC%D0%BE%D1%8D%D1%82%D0%B8%D0%BA%D0%B5%D1%82%D0%BA%D0%B8), [site: «Пакеты - под ВБ»](https://yandex.ru/search/?text=site%3Aaminaplast.ru%20%22%D0%9F%D0%B0%D0%BA%D0%B5%D1%82%D1%8B%20-%20%D0%BF%D0%BE%D0%B4%20%D0%92%D0%91%22), [site: стикеры евростандарт](https://yandex.ru/search/?text=site%3Aaminaplast.ru%20%D1%81%D1%82%D0%B8%D0%BA%D0%B5%D1%80%D1%8B%20%D0%B5%D0%B2%D1%80%D0%BE%D1%81%D1%82%D0%B0%D0%BD%D0%B4%D0%B0%D1%80%D1%82);
>   - Google: [site: materialy-snabzhenie-omts](https://www.google.com/search?q=site%3Aaminaplast.ru%20materialy-snabzhenie-omts).
>
>   Если найдутся, это лучший скриншот для Павла.

**Почему это важно:**
- Конкуренты видят ассортимент в разработке, поставщиков и маршруты.
- Покупатели и поисковики находят снабженческие позиции, а Google и Яндекс получают сотни URL, которые отдают 404.

**Что сказали на встрече** (итоги встречи, стр. 2, «МойСклад и каталог»): фильтр, который решал, какие товары попадают на сайт, сломался, и на сайт выгрузились сырьё и логистика. «Почему фильтр перестал работать, неизвестно». Обходной путь: внутренние категории закрывают вручную на каждом сайте, и программист доработал админку, чтобы «при отключении категории отключались и её товары». То есть баг не исправлен, есть только ручной обходной путь.

**Где этот обходной путь не сработал.** Родительские разделы на .ru закрыты:
- [materialy-snabzhenie-omts/](https://aminaplast.ru/materialy-snabzhenie-omts/) отдаёт 404;
- [04-rashodnye-materialy/](https://aminaplast.ru/materialy-snabzhenie-omts/04-rashodnye-materialy/) отдаёт 404.

А их подкатегории «03 Этикетки» и «02 Пакеты - под ВБ» открыты вместе с товарами. Значит, закрытие родительской категории не распространяется на вложенные, или эти две при ручном закрытии пропустили. Кроме того, генератор sitemap продолжает отдавать поисковикам и закрытые товары. Проверить, какая из двух причин, можно только в админке. Но в обоих случаях нынешний обходной путь не защищает от повторения.

### 🔴 Н2. На .ru для поисковиков цены указаны в белорусских рублях
Товар на aminaplast.ru стоит «268.40 руб.», а в микроразметке для поисковиков записано `priceCurrency=BYN` ([product.html:1944](recon/aminaplast.ru/product.html#L1944)). Кука валюты по умолчанию на .ru тоже `currency=BYN` ([headers.txt:11](recon/aminaplast.ru/headers.txt#L11)).

Получается, что для Яндекса и Google литой контейнер стоит 268 белорусских рублей (около $80), а не 268 российских (около $3). Похоже, при клонировании с .by валюту BYN просто переименовали в «руб.» и поменяли курс. Это бьёт по расширенным сниппетам, товарной выдаче Яндекса, Google Merchant и любым будущим фидам.

> **👀 Посмотреть самому**
> - Нагляднее всего: [Google Rich Results Test для контейнера 35 л](https://search.google.com/test/rich-results?url=https%3A%2F%2Faminaplast.ru%2Fgorshki-litye-tverdye%2Flitye-litye-kruglye-standartnye%2Fkontejner-d44sm-h32sm-obem-35l-tverdyj-litoj%2F). Открой Product → Offer, там `price: 268.4` и `priceCurrency: BYN`.
> - Вручную: [та же страница на .ru](https://aminaplast.ru/gorshki-litye-tverdye/litye-litye-kruglye-standartnye/kontejner-d44sm-h32sm-obem-35l-tverdyj-litoj/) → Ctrl+U → Ctrl+F `priceCurrency`.
> - Для сравнения [на .kz](https://aminaplast.kz/gorshki-litye-tverdye/litye-litye-kruglye-standartnye/kontejner-d44sm-h32sm-obem-35l-tverdyj-litoj/) там стоит правильный `KZT`.
> - Кука валюты: на aminaplast.ru открой DevTools (F12) → Application → Cookies, там `currency = BYN`.

### 🔴 Н3. Заявки из калькуляторов уходят через американский сервис в обход систем
Калькуляторы на .ru — это отдельные статические HTML-файлы, вставленные в страницу через iframe ([pitomnik.html:1362](recon/aminaplast.ru/pitomnik.html#L1362)). Как они устроены:
- Каталог из 234 позиций (без цен) зашит прямо в код ([pitomnik.html:20443](recon/aminaplast.ru/kalkulyator/pitomnik.html#L20443)).
- Word-файл с расчётом собирается в браузере. Для этого либо подгружается библиотека `docx` с unpkg.com ([landshaft.html:284](recon/aminaplast.ru/kalkulyator/landshaft.html#L284)), либо она встроена прямо в файл: pitomnik.html весит 900 КБ.
- **Заявка (имя, телефон, почта, комментарий, расчёт) отправляется на formsubmit.co.** Это бесплатный американский сервис, он пересылает письмо на info@aminaplast.ru ([pitomnik.html:21005](recon/aminaplast.ru/kalkulyator/pitomnik.html#L21005), [landshaft.html:727](recon/aminaplast.ru/kalkulyator/landshaft.html#L727)).

**Что из этого следует:**
- Заявка из калькулятора не попадает ни в заказы сайта, ни в МойСклад. В GTM для неё нет события, поэтому в аналитике её тоже нет.
- Персональные данные российских клиентов при сборе сначала попадают на сервер в США. По 152-ФЗ первичный сбор должен идти в базу на территории РФ. Руслан на встрече подтвердил принцип «данные каждой страны храним в своей стране», а калькулятор его нарушает.
- Адрес info@aminaplast.ru лежит в открытом коде и будет получать спам.
- Каталог в калькуляторе живёт отдельно от сайта. Если товар переименуют или снимут, калькулятор продолжит его предлагать.

Подавать это нужно аккуратно: калькулятор сделал Сергей, клиентам он нравится. Позиция не «сделано плохо», а «хороший прототип, теперь его нужно встроить в систему».

> **👀 Посмотреть самому**
> - Сами калькуляторы: [aminaplast.ru/pitomnik/](https://aminaplast.ru/pitomnik/) и [aminaplast.ru/landshaft/](https://aminaplast.ru/landshaft/). Внутри iframe.
> - Файлы без обёртки сайта: [kalkulyator/pitomnik.html](https://aminaplast.ru/kalkulyator/pitomnik.html), [kalkulyator/landshaft.html](https://aminaplast.ru/kalkulyator/landshaft.html). В исходнике (Ctrl+U) найди Ctrl+F:
>   - `formsubmit.co` — куда уходит заявка;
>   - `pochtaZayavok` — адрес получателя;
>   - `const KATALOG` — зашитый каталог.
> - Сам сервис: [formsubmit.co](https://formsubmit.co/). Бесплатный, без договора и без гарантий хранения.
> - Отправку не проверяли, чтобы не слать менеджерам тестовые заявки. Если нужно доказательство в работе, открой DevTools → Network, заполни форму тестовыми данными с пометкой «тест, не обрабатывать» и посмотри запрос на formsubmit.co.

### 🟠 Н4. Почтовые DNS-записи: DMARC нет у .by и .ru, у .kz SPF может резать рассылки

> **Исправление.** В первой версии отчёта здесь было написано «SPF нет ни у одного домена». Это ошибка: локальный DNS-резолвер в среде, где шла проверка, терял TXT-ответы. Перепроверено через DNS-over-HTTPS (Cloudflare и Google), а соседняя сессия независимо получила тот же результат. Актуальные данные: [by](recon/amina.by/dns-doh.txt), [ru](recon/aminaplast.ru/dns-doh.txt), [kz](recon/aminaplast.kz/dns-doh.txt). TXT-строки в старых `dns.txt` не использовать.

| | SPF | DMARC | DKIM (найденные селекторы) |
|---|---|---|---|
| amina.by | `include:spf.unisender.com ip4:93.84.119.240 ip6:… (дважды) a mx ~all` | **нет** | `dkim`, `us` (Unisender) |
| aminaplast.ru | `include:beget.com include:_spf.dashasender.ru ~all` | **нет** | на стандартных селекторах **не нашли** |
| aminaplast.kz | `+a +mx +a:pkz50.goodhost.kz -all` | `p=quarantine; adkim=s; aspf=s` (строгий) | `default` |

**Что из этого следует:**
- **.by и .ru без DMARC.** Адрес «От кого» в письме протокол не проверяет. SPF проверяет только технический адрес на конверте, а связать его с видимым отправителем и сказать получателю «не подтверждено — отклоняй» может только DMARC. Без DMARC письмо с поддельным «От кого: …@aminaplast.ru» владелец домена никак не запрещает, и его судьбу решает почтовик получателя. Gmail и Яндекс часто кладут такое в спам, корпоративные серверы клиентов нередко принимают.
  - **Риск для бизнеса:** мошенничество от имени Amina. Клиенту приходит «счёт с новыми реквизитами» якобы от менеджера. Для B2B со счетами и прайсами по почте это типичная схема.
  - **Риск для рассылок:** Gmail и Yahoo с 2024 года требуют DMARC от массовых отправителей.
  - **Что делать:** одна DNS-запись. Сначала `p=none` с отчётами: она ничего не блокирует, но покажет всех, кто шлёт письма от имени домена. Потом ужесточить до `quarantine` или `reject`. Реальную подделку письма мы не проверяли и не должны.
- **В SPF aminaplast.ru стоит DashaMail** (`_spf.dashasender.ru`) — другой сервис рассылок. На встрече говорили только про Unisender. Либо по России шлют через DashaMail, либо это остаток от старого сервиса. Спросить Юлию.
- **У aminaplast.kz SPF жёсткий** (`-all`, отправлять можно только с сервера goodhost), **и DMARC строгий** (`quarantine` со строгим выравниванием). Unisender в SPF не разрешён, его DKIM на .kz нет. Если квартальная рассылка Юлии по Казахстану уходит от адреса @aminaplast.kz, она почти наверняка попадает в спам. Это не проверено, нужно узнать, с какого адреса шлют.
- **DKIM у .ru**: Руслан говорил, что DKIM настраивал Beget, но на стандартных селекторах ключа нет. Нужно узнать селектор в панели Beget.
- **Мелочь**: в SPF .by одна и та же ip6-запись повторяется дважды.

**Почему это важно.** Через эту почту идут заказы, письма с форм, письма из МойСклад и рассылки, а продажники ведут всю переписку с клиентами. Это быстрая победа без переезда: DMARC на .by и .ru, чистка SPF, сверка .kz с реальными отправителями.

> **👀 Посмотреть самому**
> - DMARC: [amina.by](https://mxtoolbox.com/SuperTool.aspx?action=dmarc%3aamina.by&run=toolpage) и [aminaplast.ru](https://mxtoolbox.com/SuperTool.aspx?action=dmarc%3aaminaplast.ru&run=toolpage) — записи нет; [aminaplast.kz](https://mxtoolbox.com/SuperTool.aspx?action=dmarc%3aaminaplast.kz&run=toolpage) — строгий quarantine.
> - SPF: [amina.by](https://mxtoolbox.com/SuperTool.aspx?action=spf%3aamina.by&run=toolpage) (softfail и дубль ip6), [aminaplast.ru](https://mxtoolbox.com/SuperTool.aspx?action=spf%3aaminaplast.ru&run=toolpage) (DashaMail), [aminaplast.kz](https://mxtoolbox.com/SuperTool.aspx?action=spf%3aaminaplast.kz&run=toolpage) (только свой сервер, `-all`).
> - Самая убедительная проверка: попросить кого-нибудь из Amina отправить письмо со своего ящика на [mail-tester.com](https://www.mail-tester.com/). Сервис выставит оценку из 10 и прямо напишет, чего не хватает.

### 🟠 Н5. amina.by полностью работает по HTTP, включая оформление заказа
`http://amina.by/` отдаёт полноценный сайт с кодом 200, без редиректа на HTTPS ([http-plain.headers](recon/amina.by/http-plain.headers#L1)). Страница оформления заказа по HTTP тоже открывается. Сессионная кука `OCSESSID` ставится без флагов `Secure`, `HttpOnly` и `SameSite`. .ru и .kz редиректят на HTTPS правильно ([ru http.txt](recon/aminaplast.ru/http.txt#L2)).

**Реальный вес находки меньше, чем кажется по описанию.** Современные Chrome и Firefox сами переводят посетителя на HTTPS. На HTTP попадут:
- старые браузеры и встроенные браузеры мессенджеров (Viber, Telegram, WhatsApp);
- переходы по явным `http://`-ссылкам из каталогов, PDF и QR-кодов;
- поисковые роботы, которые видят две версии сайта.

А без заголовка HSTS злоумышленник в публичном Wi-Fi может помешать автоматическому переходу браузера на HTTPS. Исправление — редирект и HSTS в настройке nginx.

Ещё на всех трёх сайтах нет ни одного защитного заголовка: HSTS, X-Frame-Options, X-Content-Type-Options, CSP ([by](recon/amina.by/http.txt#L6), [ru](recon/aminaplast.ru/http.txt#L6), [kz](recon/aminaplast.kz/http.txt#L6)).

> **👀 Посмотреть самому**
> - **В браузере это может не воспроизвестись.** Свежие Chrome и Firefox сами пробуют HTTPS даже для `http://`-ссылок (HTTPS-Upgrades / HTTPS-First). Проверять нужно так:
>   - в терминале: `curl -I http://amina.by/` покажет `HTTP/1.1 200 OK` без `Location`, а `curl -I http://aminaplast.ru/` — `301` на https;
>   - в DevTools: F12 → Network → «Preserve log» → открыть `http://amina.by/`. Строка **307 Internal Redirect** значит, что переход сделал браузер, а не сервер.
>
>   Перепроверено 06.11.2026: сервер по-прежнему отдаёт 200 по HTTP.
> - Оценка заголовков: [securityheaders.com — amina.by](https://securityheaders.com/?q=https%3A%2F%2Famina.by%2F&followRedirects=on), [aminaplast.ru](https://securityheaders.com/?q=https%3A%2F%2Faminaplast.ru%2F&followRedirects=on), [aminaplast.kz](https://securityheaders.com/?q=https%3A%2F%2Faminaplast.kz%2F&followRedirects=on). Ожидаемая оценка — F.

### 🟠 Н6. Устаревший стек
- **PHP 7.4.33** на всех трёх сайтах. Поддержка PHP 7.4, включая исправления безопасности, закончилась в ноябре 2022 года, три года назад. Хостинги рано или поздно его отключат, а Beget уже сейчас выглядит ненадёжно.
- **jQuery 2.1.1** (2014 год) ([index.html:35](recon/aminaplast.ru/index.html#L35)). У этой версии есть публичные XSS-уязвимости (CVE-2015-9251, CVE-2019-11358, CVE-2020-11022/11023).
- **ocStore 3.0 с OCMOD-модулями, без git и тестовой копии.** Обновление превращается в отдельный проект, поэтому его годами никто не делает.
- **Админки открыты всему интернету** по стандартному адресу `/admin/` на всех трёх сайтах, и весь маркетинг входит под одним логином (со встречи). Значит, нет журнала, кто что менял, и нет возможности отозвать доступ у одного человека.

> **👀 Посмотреть самому**
> - Версия PHP: открой любой сайт → F12 → Network → обнови страницу → кликни первый запрос → Response Headers. Там `x-powered-by: PHP/7.4.33`. Сервер сам сообщает свою версию всем желающим, и это тоже минус.
> - jQuery 2014 года: [amina.by/…/jquery-2.1.1.min.js](https://amina.by/catalog/view/javascript/jquery/jquery-2.1.1.min.js), версия видна в первой строке. Публичные уязвимости этой версии: [Snyk — jquery 2.1.1](https://security.snyk.io/package/npm/jquery/2.1.1).
> - Админки: [amina.by/admin/](https://amina.by/admin/), [aminaplast.kz/admin/](https://aminaplast.kz/admin/), [aminaplast.ru/admin/](https://aminaplast.ru/admin/). На .ru Beget сначала показывает JS-проверку, после неё та же форма.
> - Сроки поддержки PHP: [php.net — неподдерживаемые версии](https://www.php.net/eol.php). Там 7.4 с датой 28.11.2022.

Для позиции: переезд на VPS — естественный момент обновить PHP до 8.x. Но это потребует проверить совместимость ocStore 3.0 и всех модулей, так что это работа, а не галочка.

### 🟠 Н7. Аналитика есть, но собрана криво и смешивает страны
**Это расходится с двумя ответами со встречи:**
- На вопрос «GTM или код» ответ «оба»: Метрика вставлена кодом с вебвизором, а GA4 подключён через GTM.
- Утверждение «цели специально не прорабатывали» верно лишь отчасти: какие-то события настроены, но с ошибками.

**.by и .ru используют один и тот же GTM-контейнер и одно GA4-свойство G-QSPY2JWHKQ** ([by](recon/amina.by/index.html#L74), [ru](recon/aminaplast.ru/index.html#L73)). Отдельного параметра «страна» или «сайт» в контейнере нет: базовый тег отправляет только ID свойства, у событий нет своих параметров. Встроенная переменная Page Hostname включена, но не используется ни в одном теге ([GTM-TPHKL8WB.summary.txt](recon/gtm/GTM-TPHKL8WB.summary.txt)).

При этом данные не потеряны: GA4 сам прикладывает к каждому событию адрес страницы, поэтому в отчётах .by и .ru можно разделить по измерению **Hostname**. Но:
- **По умолчанию цифры смешаны.** Без фильтра каждый стандартный отчёт показывает сумму двух стран.
- **Ключевые события общие.** `phone`, `form_send` и `checkout_success` с обоих сайтов считаются одной конверсией, в том числе при импорте в Google Ads.
- **Настройки свойства общие.** Валюта, часовой пояс и аудитории одни на оба рынка.

**Что сделать:** минимум — передавать с каждым событием параметр `site` или `country` и завести по нему пользовательское измерение. Правильнее — завести отдельный поток данных или отдельное GA4-свойство на каждый сайт.

Что настроено в контейнере .by и .ru ([GTM-TPHKL8WB.summary.txt](recon/gtm/GTM-TPHKL8WB.summary.txt)):
- **Отслеживается:** клик по `tel:`, кнопка «Заказать» в попапе, страница `checkout/success`, контакты, оставленные в Verbox.
- **Не настроено отдельными событиями ни в GTM, ни в коде** (вызовов `reachGoal` Метрики нет ни на одном сайте):
  - Viber — основной канал Беларуси по словам Юлии;
  - WhatsApp на .ru ([index.html:610](recon/aminaplast.ru/index.html#L610));
  - Telegram, Wildberries;
  - калькулятор;
  - Jivo.

Что настроено в контейнере .kz ([GTM-TG27L5RL.summary.txt](recon/gtm/GTM-TG27L5RL.summary.txt)): девять событий, но:
- событие `whatsapp` срабатывает на ссылки `chat.whatsapp.com`, а таких ссылок на сайте нет, поэтому оно не срабатывает никогда;
- события `phone1` и `phone2` настроены по тексту номера, поэтому на деле считают клики по WhatsApp, ведь других ссылок на этих номерах нет (см. Н9);
- в названии `ckeckout_success` опечатка, а один тег стоит на паузе;
- переход в Kaspi, главный канал продаж Казахстана по словам Юлии, не отслеживается ([index.html:3534](recon/aminaplast.kz/index.html#L3534)).

> **👀 Посмотреть самому**
> - Контейнеры GTM публичны: [GTM-TPHKL8WB (.by и .ru)](https://www.googletagmanager.com/gtm.js?id=GTM-TPHKL8WB), [GTM-TG27L5RL (.kz)](https://www.googletagmanager.com/gtm.js?id=GTM-TG27L5RL). В первом найди Ctrl+F:
>   - `G-QSPY2JWHKQ` — общее GA4-свойство;
>   - `checkout_success`, `form_send`, `Verbox_User_gave` — настроенные события.
>
>   Во втором найди `chat.whatsapp.com` (такой ссылки на сайте нет) и опечатку `ckeckout_success`.
> - Что ID один и тот же: [amina.by](https://amina.by/) и [aminaplast.ru](https://aminaplast.ru/) → Ctrl+U → Ctrl+F `GTM-TPHKL8WB` даёт совпадение на обоих.
> - В реальном времени: расширение [Google Tag Assistant](https://tagassistant.google.com/) покажет, какие теги срабатывают при кликах по Viber, WhatsApp и Kaspi. По ним не сработает ничего.

**Оговорка: сырые данные, возможно, частично есть.** На всех трёх сайтах в Метрике включён `trackLinks:true`. Значит, переходы по обычным внешним ссылкам (`wa.me`, `api.whatsapp.com`, `wildberries.ru`, `kaspi.kz`, `t.me`), скорее всего, записываются как «внешние переходы». Кроме того, в кабинетах могут быть включены автоматические цели Метрики и расширенная статистика GA4. Снаружи их не видно. Ссылки вида `viber://` и `whatsapp://` (Viber на .by, все номера на .kz) обычными веб-адресами не являются и, скорее всего, никуда не попадают. Проверить можно по доступу к Метрике: отчёт «Внешние переходы» и список целей.

**Вывод для позиции.** Компания не просто «не ведёт статистику». Инструменты стоят, но:
- цифры перемешаны между странами;
- триггеры местами настроены с ошибками;
- переходы в основные каналы продаж (Viber, WhatsApp, Kaspi, WB) и заявки из калькулятора не превращены в цели, а частично вообще нигде не фиксируются.

Посчитать «сколько заявок даёт сайт по каждому каналу» сейчас нельзя.

### 🟠 Н8. Коллтрекинг на .by, хотя говорили, что звонки нигде не фиксируются
На amina.by подключён `call-tracking.by` ([index.html:3798](recon/amina.by/index.html#L3798)): это сервис подменных номеров и записи звонков. Скрипт для этого аккаунта сервер сейчас отдаёт (200, 26 КБ) с флагом `SCRIPT_DISABLED=false` ([ct.js](recon/verify/ct.js)). Это признак, что аккаунт включён. Подменяются ли номера на самом деле, без браузера не проверить: номера скрипт получает отдельным запросом под конкретного посетителя. Это проверка «Посмотреть самому» ниже. На встрече прозвучало «звонки нет: IP-телефонии и записи разговоров нет». Значит, одно из двух: либо за сервис платят и данными никто не пользуется, либо он давно отключён, а скрипт остался. В обоих случаях стоит спросить, у кого кабинет.

> **👀 Посмотреть самому**
> - [amina.by](https://amina.by/) → Ctrl+U → Ctrl+F `call-tracking`, скрипт стоит в самом низу страницы.
> - Что это за сервис: [call-tracking.by](https://call-tracking.by/).
> - Работает ли подмена: открой amina.by в режиме инкогнито через рекламную ссылку или с меткой `?utm_source=test`. Если номер в шапке отличается от `+375 (29) 286-80-60`, сервис живой.

### 🟠 Н9. На .kz с телефона нельзя позвонить
На казахстанском сайте нет ни одной ссылки `tel:`. Проверили главную, карточку товара и [страницу контактов](https://aminaplast.kz/contact/): на контактах 0 `tel:` и 6 `whatsapp://`. Все номера оформлены как `whatsapp://send?phone=+7 (777) 747-36-36`, с пробелами и скобками ([index.html:574-575](recon/aminaplast.kz/index.html#L574-L575)). На телефоне нажатие на номер открывает WhatsApp, а не звонок. На компьютере без установленного WhatsApp ссылка не делает ничего.

Похожие мелочи на других сайтах:
- на .ru ссылка `tel:7 (995) 888-0870` без «+» ([index.html:596](recon/aminaplast.ru/index.html#L596));
- на .by номер в `tel:` записан со скобками.

> **👀 Посмотреть самому**
> - Открой [aminaplast.kz](https://aminaplast.kz/) с телефона и нажми на номер в шапке: откроется WhatsApp вместо звонка.
> - С компьютера: Ctrl+U → Ctrl+F `tel:` даёт 0 совпадений, а `whatsapp://send` — 4.

### 🟡 Н10. В описании .ru для поиска стоит казахстанский номер
В meta description aminaplast.ru, то есть в тексте, который Яндекс показывает под ссылкой в выдаче, написано «Звоните +7 (777) 747-36-36» ([index.html:15](recon/aminaplast.ru/index.html#L15)). Это номер Казахстана. В шапке самого .ru стоят российские номера.

> **👀 Посмотреть самому**
> - [Яндекс: «aminaplast.ru горшки»](https://yandex.ru/search/?text=aminaplast.ru%20%D0%B3%D0%BE%D1%80%D1%88%D0%BA%D0%B8): в сниппете главной будет «Звоните +7 (777) 747-36-36», если Яндекс берёт описание из meta.
> - Или [aminaplast.ru](https://aminaplast.ru/) → Ctrl+U → строка 15.

### 🟡 Н11. Мобильная скорость — корень главной жалобы бизнеса
Главное пожелание Юлии — мобильная версия. По весу страниц видно, почему ([perf-headers.txt](recon/perf-headers.txt)):
- **Главная весит ~4,1–4,3 МБ одних картинок** (35–40 изображений). Баннеры 1920×540 по 580–690 КБ отдаются и на телефон.
- **Картинки только в PNG и JPG, WebP нет нигде.** В именах файлов встречается `--min`: Юлия сжимает их вручную.
- **Сжатие и кэширование настроены по-разному:**
  - на amina.by нет ни сжатия, ни кэширования (CSS 168 КБ отдаётся как есть);
  - на .kz есть сжатие brotli, но нет кэширования;
  - нормально настроен только .ru.
- **Сайты медленно отвечают даже до картинок:** HTML страницы весит 120–190 КБ, сервер начинает отвечать (TTFB) через 0,65 с (.by и .ru) и 1,1 с (.kz), медиана из трёх замеров.
- **На .ru лишний код чата.** Видимый чат на .ru — Jivo. Код Verbox в странице тоже есть ([index.html:3935](recon/aminaplast.ru/index.html#L3935)), но он мёртвый. Аккаунт Verbox (ключ у .by и .ru одинаковый) настроен только на домен amina.by: для него сервер Verbox отдаёт настройки ([verbox-amina.by…json](recon/verbox-amina.by-admin.verbox.ru.json)), а для aminaplast.ru возвращает пустой ответ и 404 ([verbox-aminaplast.ru…json](recon/verbox-aminaplast.ru-admin.verbox.ru.json)). Это остаток от клонирования с .by: скрипт грузится зря, а виджет не появляется. Значит, Юлия права: Verbox работает только на .by.

PageSpeed автоматически снять не удалось (закончилась квота API). Цифры для презентации стоит снять вручную на pagespeed.web.dev.

> **👀 Посмотреть самому**
> - PageSpeed для мобильных: [amina.by](https://pagespeed.web.dev/report?url=https%3A%2F%2Famina.by%2F&form_factor=mobile), [aminaplast.ru](https://pagespeed.web.dev/report?url=https%3A%2F%2Faminaplast.ru%2F&form_factor=mobile), [aminaplast.kz](https://pagespeed.web.dev/report?url=https%3A%2F%2Faminaplast.kz%2F&form_factor=mobile). Скриншот оценки — готовый слайд для Павла.
> - Самый тяжёлый баннер (689 КБ, отдаётся и на телефон): [открыть картинку](https://amina.by/image/cache/catalog/%D0%91%D0%B0%D0%BD%D0%BD%D0%B5%D1%80%D1%8B%20%D0%BD%D0%B0%20%D0%B3%D0%BB%D0%B0%D0%B2%D0%BD%D0%BE%D0%B9/kasseta-dlya-klubniki-12-yacheek-eksklyuziv-na-nashem-rynke-1920x540.jpg).
> - Мёртвый Verbox на .ru: на [aminaplast.ru](https://aminaplast.ru/) виден только Jivo («Напишите нам, мы онлайн!»), хотя по Ctrl+U → Ctrl+F `verbox` код находится. Настройки Verbox для доменов: [amina.by](https://admin.verbox.ru/API/DOCS/onlineChatAssets/json/1/9/192f02c2bbe9d5bff8423eca193c2510/amina.by.json) (есть) и [aminaplast.ru](https://admin.verbox.ru/API/DOCS/onlineChatAssets/json/1/9/192f02c2bbe9d5bff8423eca193c2510/aminaplast.ru.json) (пусто).
> - Вес страницы: F12 → Network → обнови страницу с отключённым кэшем и посмотри внизу итог «transferred».

### 🟡 Н12. SEO-гигиена
- **Нет hreflang между тремя сайтами**, хотя тексты на них во многом одинаковые. Поисковики видят дубли на трёх доменах.
- **Микроразметка везде пишет `InStock`** ([by product.html:1729](recon/amina.by/product.html#L1729)), хотя остатки на сайт не выгружаются.
- **Sitemap .ru без картинок**, а у .by и .kz картинки в нём есть. В нём же лежит мусор из Н1.
- **В сертификате .ru указан забытый поддомен** `com.aminaplast.ru`, он отдаёт 403 ([tls.txt:6](recon/aminaplast.ru/tls.txt#L6)).

> **👀 Посмотреть самому**
> - Все сертификаты и поддомены, которые когда-либо выпускались: [crt.sh — aminaplast.ru](https://crt.sh/?q=aminaplast.ru), [amina.by](https://crt.sh/?q=amina.by), [aminaplast.kz](https://crt.sh/?q=aminaplast.kz). Это публичный журнал, там видна история поддоменов.
> - Забытый поддомен: [com.aminaplast.ru](https://com.aminaplast.ru/).

### ⚪ Н13. Что важно для плана переезда
- **На .by и .kz сайт и почта живут на одном сервере хостинга** (mail.amina.by и mail.aminaplast.kz смотрят на тот же IP, что и сайт; на .kz там же webmail). Сейчас это значит, что падение хостинга кладёт сайт и почту одновременно, как было с Beget на .ru 2 ноября. Для переезда это значит три вещи:
  1. **Старый хостинг нельзя отключать** после переноса сайта: на нём остаются ~10 почтовых ящиков. Его придётся оплачивать, пока почту не перенесут отдельным проектом.
  2. **Менять только A-запись самого домена.** `mail.amina.by` заведён отдельной A-записью (проверено), поэтому переезд сайта её не затронет. Её и MX трогать нельзя.
  3. **Сертификат.** Сейчас один сертификат Let's Encrypt выпущен сразу на `amina.by`, `www.amina.by` и `mail.amina.by` ([tls.txt:6](recon/amina.by/tls.txt#L6)), на .kz так же с `webmail`. После переезда старый хостинг не сможет его продлить: проверка домена `amina.by` пойдёт уже на новый сервер. Сертификат истечёт 20.01.2027, и у продажников в Thunderbird начнутся ошибки «небезопасное соединение» с почтой. Нужно заранее перевыпустить на старом хостинге сертификат только на `mail.*`.

  На .ru проще: почта на отдельных MX-серверах Beget.
- **Письма сайта после переезда могут уйти в спам, особенно на .kz.** Сейчас сайт отправляет уведомления о заказах и письма с форм с того же сервера хостинга, и SPF это разрешает. После переезда письма пойдут с VPS или через выбранный сервис отправки. У .kz SPF жёсткий (`-all`), а DMARC строгий (`quarantine`, точное совпадение домена). Если новый путь отправки не будет прописан в SPF или не будет подписывать письма DKIM домена, письма о заказах попадут в спам, в том числе у самих менеджеров. До переключения на каждом домене нужно решить, через что сайт шлёт почту, и под это заранее поправить SPF и DKIM. На .by и .ru настройки мягкие (`~all`, без DMARC): они прощают больше, но и защищают меньше (Н4).
- **Сертификат .ru истекает 01.12.2026.** Let's Encrypt обычно продлевает его заранее. По публичному журналу [crt.sh](https://crt.sh/?q=aminaplast.ru) на 05.11 нового сертификата для aminaplast.ru ещё не выпускали. Если до середины ноября не продлится, значит, автопродление на Beget сломалось.
- **Калькуляторы лежат на хостинге отдельными файлами** (`/kalkulyator/*.html`), в базе их нет. При переносе их легко потерять.
- **Хранение данных по странам сейчас соблюдается**: Беларусь на хостинге в Беларуси, Россия в России, Казахстан в Казахстане. При переезде на три VPS это нужно сохранить.

### ⚪ Н14. Ответы на открытые вопросы со встречи
| Вопрос со встречи | Что видно снаружи |
|---|---|
| OpenCart или ocStore? | **ocStore**, ветка 3.0 ([admin.html:26](recon/amina.by/admin.html#L26)) |
| Кто делал сайты: Webnet или Артём? | В подвале админки .by и .kz написано «Разработка сайта **Webnet.by**» ([admin.html:63](recon/amina.by/admin.html#L63)). Значит, основу делала Webnet, а Артём, видимо, дорабатывал. |
| На каком сайте Verbox? | Работает на **.by**. На .ru от клонирования остался его код, но аккаунт на этот домен не настроен, так что там виден только Jivo (Н11). |
| GTM или код? | **Оба**: Метрика кодом, GA4 через GTM. У .by и .ru один контейнер. |
| Какой модуль оформления заказа? | **Simple** (`simpleregister` в robots.txt и в ссылках) |
| Домен aminaplast.ru | Пока «Private Person», paid-till 2026-12-19, free-date 2027-01-19 ([whois.txt:13-17](recon/aminaplast.ru/whois.txt#L13-L17)). Проверить: [whois aminaplast.ru](https://www.nic.ru/whois/?searchWord=aminaplast.ru) |
| Кто разработчик (своими глазами) | [amina.by/admin/](https://amina.by/admin/): подвал страницы входа |

---

## 4. Где факты расходятся с тем, что сказали

| Сказали на встрече | Что видно на самом деле |
|---|---|
| Фильтр сломан, причина неизвестна; внутренние категории закрываем вручную, вместе с категорией скрываются и её товары | Родительский раздел ОМТС закрыт, но две подкатегории внутри открыты с товарами. В sitemap .ru 345 служебных URL: 25 снабженческих позиций открыты, ещё 302 висят как 404 (Н1) |
| Цели специально не прорабатывали | Цели есть, но с ошибками, а .by и .ru смешаны в одном GA4 (Н7) |
| Звонки не оставляют следа, записи нет | На .by стоит коллтрекинг (Н8) |
| Данные по странам храним в своей стране | Заявки калькулятора идут через сервер в США (Н3) |
| DKIM настроил Beget | На .ru DKIM на стандартных селекторах не найден, DMARC нет у .by и .ru (Н4) |
| Рассылки ведём через Unisender | В SPF .ru стоит DashaMail, а SPF .kz Unisender не пускает (Н4) |
| Сайты делал Артём (Юлия) / Webnet (Павел) | В админке «Разработка Webnet.by» (Н14) |
| Российский сайт самый доходный | На нём поисковикам отдаются цены в BYN и казахстанский телефон (Н2, Н10) |

---

## 5. Как это использовать в позиции

1. **Быстрые победы до переезда, чтобы показать результат за дни:**
   - DMARC на .by и .ru, чистка SPF, сверка SPF .kz с реальными отправителями рассылок;
   - HTTPS-редирект на .by;
   - валюта RUB в микроразметке .ru;
   - убрать из sitemap .ru служебные разделы и закрыть открытые снабженческие страницы;
   - российский телефон в meta .ru;
   - `tel:`-ссылки на .kz.

   Каждый пункт — часы работы, и каждый видно глазами.
2. **Аргумент за переезд и обновление.** PHP без поддержки три года, jQuery 2014 года, нет git и тестовой копии, бэкапы ни разу не проверяли, мониторинга нет. Переезд на VPS — момент разом закрыть техдолг, а не просто сменить хостинг.
3. **Аргумент за аналитику как этап 0.** Нынешние цифры недостоверны (Н7), поэтому эффект любых доработок сейчас не доказать. Сначала разделить .by и .ru, настроить цели под каналы каждой страны и снять базовые цифры.
4. **Аргумент за единую платформу.** Три клона одной базы (Н2.3) можно свести в одну установку с тремя витринами. Это закрывает главную боль Юлии «всё трижды», но решать стоит после ответов Артёма.
5. **Калькулятор Сергея — точка входа, а не недостаток.** Предложить встроить его в сайт: заявки идут в заказы и МойСклад, данные остаются в РФ, каталог берётся из базы, а не из зашитого списка. Отсюда естественный мост к ИИ-ассистенту, который хочет Павел.

---

## 6. Что снаружи не видно, вопросы к Артёму и Руслану
- Точная версия ocStore и список модулей OCMOD.
- Как устроен обмен с МойСклад: модуль, расписание, с какого IP идёт, где лежат ключи.
- Почему sitemap .ru включает отключённые товары и какой модуль его генерирует.
- Куда уходят быстрые заказы и «Заказать звонок» из попапов Revolution: только на почту или ещё в МойСклад.
- Кто владеет кабинетами call-tracking.by, Verbox, Jivo и formsubmit.co.
- Селектор DKIM у Beget для aminaplast.ru.
- Через какой сервис и с какого адреса идут рассылки по каждой стране: Unisender или DashaMail, @aminaplast.kz или другой адрес.

## 7. Как проверяли сами находки

После того как всплыла ошибка с SPF, все утверждения отчёта перепроверили заново.

**Как перепроверяли:**
- **Свежие запросы.** Каждое утверждение проверено новыми запросами, а не по ранее скачанным файлам.
- **DNS только через DNS-over-HTTPS**, двумя независимыми провайдерами (Cloudflare и Google). Локальному резолверу больше не доверяли.
- **Где можно, вторым способом:**
  - микроразметку проверили на втором товаре из другого раздела;
  - сертификат .ru — и на сервере, и по публичному журналу crt.sh;
  - страну хостинга — по whois IP-адресов;
  - отсутствие `tel:` на .kz — на трёх типах страниц.

**Итог:**
- **89 из 91 проверки подтвердились.** Две не прошли, но обе оказались ошибками самой проверки, а не находок:
  - строка `t.me` без экранирования точки совпадала с любым `time`;
  - `formsubmit` в GTM — это встроенная функция `enableAutoEventOnFormSubmit`, к formsubmit.co она отношения не имеет.
- **Исправлено по итогам:**
  - Н4 (SPF есть у всех, нет DMARC у .by и .ru);
  - цифры TTFB;
  - добавлены страница контактов .kz и проверка по crt.sh;
  - «два чата на .ru» оказалось неверным (заметил по скриншоту): код Verbox на .ru есть, но аккаунт на этот домен не настроен, виден только Jivo. Урок: наличие кода в странице ещё не значит, что виджет работает.

Лог проверки: [recon/verify/report.txt](recon/verify/report.txt). Строки с отступом — вспомогательные данные: DoH-ответы, замеры, whois IP.

**Что по-прежнему не проверено и помечено в тексте как допущение:**
- проиндексированы ли служебные страницы .ru;
- куда реально доходит заявка калькулятора (тестовую заявку не отправляли);
- что рассылки по .kz попадают в спам (зависит от адреса отправителя);
- работает ли аккаунт коллтрекинга;
- точная версия ocStore.

## Сырые данные
[recon/](recon/): по папке на каждый сайт (заголовки, HTML главной и товара, robots, sitemap, DNS, whois, TLS, публичные JS/CSS), [recon/gtm/](recon/gtm/) (контейнеры GTM и их разбор), [recon/aminaplast.ru/kalkulyator/](recon/aminaplast.ru/kalkulyator/) (исходники калькуляторов), [recon/aminaplast.ru/leaked/status.tsv](recon/aminaplast.ru/leaked/status.tsv) (проверка служебных URL).
