# -*- coding: utf-8 -*-
# Контент сторінок послуг BurCob (UA/EN). Генератор: tools/service-pages/build.py
# Етапи проєкту (ті самі, що в блоці кроків на головній, index.html / en/index.html .cta-path).
STEPS = {
 "uk": [("Обговорення", "Розбираємо задачу, підбираємо матеріали й складаємо план з етапами та бюджетом"),
        ("Дизайн", "Продумуємо структуру й інтерфейс, погоджуємо макет із тобою"),
        ("Розробка й запуск", "Верстаємо, програмуємо, тестуємо й запускаємо"),
        ("Супровід", "Після запуску допомагаємо з правками й розвиваємо проєкт")],
 "en": [("Discovery", "We go through the task, gather materials and plan the stages and budget"),
        ("Design", "We plan the structure and interface and agree the mockup with you"),
        ("Development and launch", "We build, test and launch"),
        ("Support", "After launch we help with edits and keep the project growing")],
}
# Інтеграції: до чого підключаємо (групи). Той самий список — у блоці послуг на головній (.svc-int).
INT_GROUPS = {
 "uk": [("Оплата", ["mono", "LiqPay", "WayForPay"]), ("Доставка", ["Нова Пошта", "Укрпошта"]),
        ("Чеки", ["Checkbox"]), ("Дані", ["CRM", "Google Таблиці"]), ("Месенджери", ["Telegram-боти"])],
 "en": [("Payments", ["mono", "LiqPay", "WayForPay"]), ("Delivery", ["Nova Poshta", "Ukrposhta"]),
        ("Receipts", ["Checkbox"]), ("Data", ["CRM", "Google Sheets"]), ("Messengers", ["Telegram bots"])],
}
INT_L = {"uk": dict(title="До чого підключаємо", more="та багато іншого"),
         "en": dict(title="What we connect", more="and much more")}
L = {
 "uk": dict(back="← Усі послуги", why="Для чого", who="Кому підходить", tasks="Які задачі вирішує",
            how="Як працюємо", facts="Цікаві факти", source="Джерело", projects="Проєкти",
            cta_t="Не знаєш, з чого почати? Розкажи про задачу — запропонуємо рішення",
            cta_p="Опиши задачу у формі чи брифі або напиши в Telegram. Підкажемо, що дасть твоєму бізнесу найбільше, і підготуємо пропозицію з етапами та бюджетом.",
            req="Залишити заявку", tg="Написати в Telegram", more="Інші послуги", home="/", brief="Заповнити бриф"),
 "en": dict(back="← All services", why="What it is for", who="Who it suits", tasks="What it solves",
            how="How we work", facts="Interesting facts", source="Source", projects="Projects",
            cta_t="Not sure where to start? Tell us about your task and we’ll suggest a solution",
            cta_p="Describe your task in the form or the brief, or message us on Telegram. We’ll suggest what will help your business most and prepare a proposal with stages and a budget.",
            req="Send a request", tg="Message on Telegram", more="Other services", home="/en/", brief="Fill in the brief"),
}
S = {}
S["sites"] = {
 "uk": dict(
  lead="Сайт, який зрозуміло пояснює, що ти продаєш, і приводить заявки — на телефоні так само добре, як на ноутбуці.",
  why=["Сайт — це вітрина, що працює цілодобово. Людина має за кілька секунд зрозуміти, що ти пропонуєш, і без зусиль залишити заявку чи оформити замовлення.",
       "Продумуємо структуру, верстаємо адаптивно, підключаємо форму й базове SEO, щоб сайт знаходили в пошуку і він швидко відкривався. Верстаємо за твоїм макетом або створюємо дизайн з нуля."],
  who=["Малий бізнес і сервіси: ремонт, перевезення, салони", "Експерти: психологи, тренери, консультанти", "Інтернет-магазини й локальні бренди", "Компанії, яким потрібен корпоративний сайт", "Запуск продукту чи акції — лендінг"],
  tasks=[
         "Сайт, який відповідає на типові питання клієнтів",
         "Адаптивна верстка для телефона й комп’ютера",
         "Форма, яка збирає заявки в одному місці",
         "Верстка за твоїм макетом у Figma",
         "Дизайн сайту з нуля",
         "Базове SEO: заголовки, мета-теги й карта сайту",
  ],
  note="",
  facts=[("70,22%", "Приблизно 7 з 10 кошиків в інтернет-магазинах кидають до оплати — це середнє з 50 досліджень. Зрозуміле оформлення замовлення — те, що можна покращити на самому сайті.", "Baymard Institute", "https://baymard.com/lists/cart-abandonment-rate"),
         ("+53%", "Японський магазин Rakuten 24 після роботи над швидкістю й Core Web Vitals отримав на 53% більше виручки на одного відвідувача.", "web.dev (Google)", "https://web.dev/case-studies/rakuten")]),
 "en": dict(
  lead="A site that clearly explains what you sell and brings in requests — as good on a phone as on a laptop.",
  why=["A site is a shop window that works around the clock. A visitor should understand what you offer within seconds and leave a request or place an order without effort.",
       "We plan the structure, build a responsive layout and set up a form and basic SEO, so the site gets found and loads fast. We build from your design or create one from scratch."],
  who=["Small businesses and services: repairs, moving, salons", "Experts: psychologists, coaches, consultants", "Online shops and local brands", "Companies that need a corporate site", "A product or promo launch — a landing page"],
  tasks=[
         "A site that answers clients’ usual questions",
         "Responsive layout for phones and desktops",
         "A form that collects requests in one place",
         "Front-end built from your Figma design",
         "Site design from scratch",
         "Basic SEO: headings, meta tags and a sitemap",
  ],
  note="",
  facts=[("70.22%", "Roughly 7 in 10 online shopping carts are abandoned before payment — the average of 50 studies. A clear checkout is something the site itself can improve.", "Baymard Institute", "https://baymard.com/lists/cart-abandonment-rate"),
         ("+53%", "After working on speed and Core Web Vitals, the Japanese store Rakuten 24 saw 53% more revenue per visitor.", "web.dev (Google)", "https://web.dev/case-studies/rakuten")]),
}
S["automation"] = {
 "uk": dict(
  lead="Хай рутину робить система: заявка сама потрапляє в таблицю, а команда одразу отримує сповіщення.",
  why=["Коли ті самі дані вручну переписують із месенджера в таблицю, а потім ще й нагадують колегам, губляться і час, і заявки.",
       "Зводимо повторювані кроки в один ланцюжок: форма → таблиця → сповіщення. Усе видно в одному місці, а рутина виконується сама. Сервіси працюють на твоїх акаунтах, тож дані лишаються під твоїм контролем."],
  who=["Сервісні компанії з потоком заявок", "Магазини, де замовлення обробляють вручну", "Школи, курси й репетитори", "Невеликі команди, що живуть у Google Таблицях", "Фахівці, які записують клієнтів самі"],
  tasks=[
         "Збір заявок із сайту й месенджерів в одну таблицю",
         "Автоматичний запис даних із форм",
         "Миттєві сповіщення про нові заявки в Telegram або на пошту",
         "Автоматичні нагадування за розкладом",
         "Звіти, які рахуються самі",
  ],
  note="",
  facts=[("60%", "У приблизно 60% професій щонайменше третину дій уже можна автоматизувати наявними технологіями.", "McKinsey Global Institute", "https://www.mckinsey.com/featured-insights/employment-and-growth/technology-jobs-and-the-future-of-work"),
         ("60%", "Працівники витрачають близько 60% робочого дня на «роботу про роботу»: пошук інформації, погодження, перемикання між інструментами, — а не на свої основні задачі.", "Asana, Anatomy of Work Index", "https://asana.com/resources/anatomy-of-work-index")]),
 "en": dict(
  lead="Let the system do the routine: a request lands in the spreadsheet by itself and the team gets notified right away.",
  why=["When the same data is copied by hand from a messenger into a spreadsheet and then colleagues have to be reminded, both time and requests get lost.",
       "We turn repeated steps into one chain: form → spreadsheet → notification. You see everything in one place, and the routine runs on its own. The services run on your own accounts, so your data stays under your control."],
  who=["Service companies with a stream of requests", "Shops that process orders by hand", "Schools, courses and tutors", "Small teams that live in Google Sheets", "Specialists who book clients themselves"],
  tasks=[
         "Site and messenger requests gathered in one spreadsheet",
         "Automatic data entry from forms",
         "Instant notifications about new requests in Telegram or by email",
         "Automatic reminders on a schedule",
         "Reports that calculate themselves",
  ],
  note="",
  facts=[("60%", "In about 60% of occupations, at least a third of the activities can already be automated with existing technology.", "McKinsey Global Institute", "https://www.mckinsey.com/featured-insights/employment-and-growth/technology-jobs-and-the-future-of-work"),
         ("60%", "Workers spend about 60% of their day on “work about work” — searching for information, chasing approvals, switching tools — instead of the job they were hired for.", "Asana, Anatomy of Work Index", "https://asana.com/resources/anatomy-of-work-index")]),
}
S["admin"] = {
 "uk": dict(
  lead="Керуй сайтом сам: товари, заявки й тексти — у зручній панелі, щоб зміни з’являлися одразу.",
  why=["Коли кожна зміна на сайті — окрема задача для розробника, бізнес чекає. Адмін-панель дає кнопки для щоденних дій: додати товар, змінити ціну чи фото, переглянути заявки й поміняти статус.",
       "Робимо панель під твої процеси: товари, заявки й внутрішні дії в одному місці, без зайвих кнопок."],
  who=["Власники сайтів, яким потрібне зручне керування", "Магазини, де асортимент оновлюється часто", "Сервіси, що приймають заявки чи записи", "Команди, де з даними працюють кілька людей"],
  tasks=[
         "Самостійне редагування цін, текстів і товарів",
         "Заявки списком із фільтрами та статусами",
         "Ролі: хто що бачить і може змінювати",
         "Журнал дій користувачів",
         "Завантаження фото й банерів прямо з панелі",
  ],
  note="",
  facts=[("≈ 2/3", "Приблизно дві третини сайтів у світі працюють на системах керування вмістом — тобто з адмінкою, де контент змінюють без коду.", "W3Techs", "https://w3techs.com/technologies/overview/content_management"),
         ("37,7%", "Стільки сайтів працює на WordPress — найпоширенішій системі керування. Готова CMS — добрий старт, а панель під твої процеси додає саме ті дії, які потрібні твоєму бізнесу.", "W3Techs", "https://w3techs.com/technologies/overview/content_management")]),
 "en": dict(
  lead="Run your site yourself: products, requests and copy in a handy panel, so changes go live right away.",
  why=["When every change on the site is a separate task for a developer, the business waits. An admin panel gives you buttons for everyday actions: add a product, change a price or photo, review requests and update their status.",
       "We build the panel around your process: products, requests and internal actions in one place, with nothing extra."],
  who=["Site owners who want handy controls", "Shops whose range changes often", "Services that take requests or bookings", "Teams where several people work with the data"],
  tasks=[
         "Editing prices, copy and products yourself",
         "Requests as a list with filters and statuses",
         "Roles: who sees and changes what",
         "A log of user actions",
         "Photo and banner uploads straight from the panel",
  ],
  note="",
  facts=[("≈ 2/3", "About two thirds of websites run on a content management system — that is, with an admin where content changes without code.", "W3Techs", "https://w3techs.com/technologies/overview/content_management"),
         ("37.7%", "That is the share of websites on WordPress, the most common CMS. An off-the-shelf CMS is a good start, and a panel built for your process adds exactly the actions your business needs.", "W3Techs", "https://w3techs.com/technologies/overview/content_management")]),
}
S["integrations"] = {
 "uk": dict(
  lead="Оплата, доставка, чеки й боти працюють разом із твоїм сайтом — без ручного копіювання.",
  why=["Клієнт оплатив — а ти вручну перевіряєш банк, створюєш накладну й видаєш чек. Інтеграції з’єднують сайт із сервісами, якими ти вже користуєшся, і дані передаються самі."],
  groups=True,
  who=["Інтернет-магазини", "Сервіси з онлайн-оплатою", "Бізнес, що відправляє посилки", "Компанії, які ведуть клієнтів у CRM", "Бізнес, що спілкується з клієнтами в Telegram"],
  tasks=[
         "Автоматичне оновлення статусу замовлення після оплати",
         "Накладні, створені автоматично з даних замовлення",
         "Фіскальні чеки через Checkbox",
         "Синхронізація даних між сайтом, CRM і таблицею",
         "Telegram-бот зі сповіщеннями про статус замовлення",
  ],
  note="",
  facts=[("94,6%", "Саме така частка операцій з платіжними картками в Україні у 2024 році була безготівковою.", "Національний банк України", "https://bank.gov.ua/ua/news/all/bezgotivkovi-rozrahunki-u-2024-rotsi-suttyevo-perevajali-sered-operatsiy-z-platijnimi-kartkami"),
         ("480 млн", "Стільки посилок і вантажів доставила Нова пошта за 2024 рік — це рекорд компанії.", "Нова пошта", "https://novaposhta.ua/480-million-parcels-2024/"),
         ("1 млрд+", "У березні 2025 року Telegram перевищив мільярд активних користувачів на місяць.", "TechCrunch", "https://techcrunch.com/2025/03/19/telegram-founder-pavel-durov-says-app-now-has-1b-users-calls-whatsapp-a-cheap-watered-down-imitation/"),
         ("29%", "Середня велика компанія використовує 897 застосунків, але інтегровано між собою лише 29% із них.", "MuleSoft Connectivity Benchmark 2025", "https://www.salesforce.com/blog/mulesoft-connectivity-benchmark-2025/")]),
 "en": dict(
  lead="Payments, delivery, receipts and bots work together with your site — no manual copying.",
  why=["A client has paid — and you check the bank by hand, create a waybill and issue a receipt. Integrations connect your site with the services you already use, and the data moves on its own."],
  groups=True,
  who=["Online shops", "Services with online payment", "Businesses that ship parcels", "Companies that keep clients in a CRM", "Businesses that talk to clients on Telegram"],
  tasks=[
         "Automatic order status updates after payment",
         "Waybills created automatically from the order data",
         "Fiscal receipts via Checkbox",
         "Data sync between the site, CRM and a spreadsheet",
         "A Telegram bot with order status notifications",
  ],
  note="",
  facts=[("94.6%", "That was the share of cashless payment card transactions in Ukraine in 2024.", "National Bank of Ukraine", "https://bank.gov.ua/ua/news/all/bezgotivkovi-rozrahunki-u-2024-rotsi-suttyevo-perevajali-sered-operatsiy-z-platijnimi-kartkami"),
         ("480 M", "Nova Poshta delivered 480 million parcels and shipments in 2024 — a company record.", "Nova Poshta", "https://novaposhta.ua/480-million-parcels-2024/"),
         ("1 B+", "In March 2025 Telegram passed one billion monthly active users.", "TechCrunch", "https://techcrunch.com/2025/03/19/telegram-founder-pavel-durov-says-app-now-has-1b-users-calls-whatsapp-a-cheap-watered-down-imitation/"),
         ("29%", "The average enterprise uses 897 applications, yet only 29% of them are integrated.", "MuleSoft Connectivity Benchmark 2025", "https://www.salesforce.com/blog/mulesoft-connectivity-benchmark-2025/")]),
}
S["erp"] = {
 "uk": dict(
  lead="Облік, що підлаштовується під твої процеси, а не навпаки: склад, ролі й звіти в одній системі.",
  why=["Коли облік живе в десятку таблиць і зошитів, важко зрозуміти, що є на складі, хто що зробив і скільки заробили.",
       "Робимо внутрішню систему під твої процеси: облік товарів, ролі для команди, звіти й зв’язок із сайтом або таблицею. Лише те, що потрібно твоєму бізнесу, без зайвого."],
  who=["Виробництва й майстерні", "Склади й дистрибуція", "Магазини з кількома каналами продажу", "Сервісні компанії з виїзними бригадами", "Бізнес, який переріс таблиці"],
  tasks=[
         "Облік залишків і руху товарів",
         "Одна база даних замість розрізнених таблиць",
         "Ролі й права доступу для команди",
         "Звіти для власника за кнопкою",
         "Обмін даними між сайтом і обліком",
         "Система під твої процеси",
  ],
  note="",
  facts=[("1990-ті", "Абревіатуру ERP першою почала вживати аналітична компанія Gartner на початку 1990-х.", "Wikipedia: Enterprise resource planning", "https://en.wikipedia.org/wiki/Enterprise_resource_planning"),
         ("1972", "SAP, один із найвідоміших розробників ERP, заснували п’ятеро колишніх працівників IBM — з ідеєю стандартного софту для обліку в реальному часі.", "SAP", "https://www.sap.com/about/company/history.html")]),
 "en": dict(
  lead="Accounting that fits your process, not the other way round: stock, roles and reports in one system.",
  why=["When accounting lives in a dozen spreadsheets and notebooks, it is hard to see what is in stock, who did what and how much you earned.",
       "We build an internal system around your process: stock tracking, team roles, reports and a link to your site or a spreadsheet. Only what your business needs, nothing extra."],
  who=["Manufacturers and workshops", "Warehouses and distribution", "Shops with several sales channels", "Service companies with field crews", "Businesses that have outgrown spreadsheets"],
  tasks=[
         "Stock and goods movement tracking",
         "One database instead of scattered spreadsheets",
         "Roles and access rights for the team",
         "Owner’s reports at a click",
         "Data exchange between the site and the records",
         "A system built around your process",
  ],
  note="",
  facts=[("1990s", "The acronym ERP was first used by the research firm Gartner in the early 1990s.", "Wikipedia: Enterprise resource planning", "https://en.wikipedia.org/wiki/Enterprise_resource_planning"),
         ("1972", "SAP, one of the best-known ERP makers, was founded by five former IBM employees with the idea of standard software for real-time business processing.", "SAP", "https://www.sap.com/about/company/history.html")]),
}
S["saas"] = {
 "uk": dict(
  lead="Твоя ідея у вигляді веб-сервісу: з кабінетом, ролями й логікою продукту.",
  why=["Коли потрібна не сторінка, а продукт, яким люди користуються щодня, — це SaaS: кабінет користувача, ролі, налаштування й логіка, яка робить твій сервіс особливим.",
       "Розбиваємо продукт на етапи: спершу запускаємо версію з головним, далі розвиваємо її разом із тобою. Етапи й бюджет погоджуємо ще до старту."],
  who=["Стартапи й автори ідей", "Освітні проєкти та школи", "Компанії, що роблять продукт зі свого внутрішнього інструмента", "Ніші з платною підпискою", "Бізнес, якому потрібен кабінет клієнта"],
  tasks=[
         "Розбиття ідеї на зрозумілі етапи",
         "Ролі з окремими правами: адміністратор, менеджер, клієнт",
         "Реєстрація та кабінет користувача з налаштуваннями",
         "Структура, готова до розвитку сервісу",
         "Перша версія лише з головними функціями",
  ],
  note="",
  facts=[("$299 млрд", "Саме стільки, за прогнозом Gartner, мали становити світові витрати на SaaS у 2025 році.", "Gartner", "https://www.gartner.com/en/newsroom/press-releases/2024-11-19-gartner-forecasts-worldwide-public-cloud-end-user-spending-to-total-723-billion-dollars-in-2025"),
         ("1999", "Того року заснували Salesforce — одну з перших компаній, що показала: бізнес-софт можна продавати як онлайн-сервіс.", "Wikipedia: Software as a service", "https://en.wikipedia.org/wiki/Software_as_a_service")]),
 "en": dict(
  lead="Your idea as a web service, with user accounts, roles and the product’s own logic.",
  why=["When you need a product people use every day rather than a page, that is SaaS: user accounts, roles, settings and the logic that makes your service special.",
       "We split the product into stages: first we launch a version with the essentials, then grow it together with you. Stages and budget are agreed before we start."],
  who=["Startups and idea owners", "Education projects and schools", "Companies turning an internal tool into a product", "Niches with a paid subscription", "Businesses that need a client portal"],
  tasks=[
         "Breaking the idea down into clear stages",
         "Roles with separate rights: admin, manager, client",
         "Sign-up and a user account with settings",
         "A structure ready for the service to grow",
         "A first version with only the core features",
  ],
  note="",
  facts=[("$299 B", "Gartner forecast worldwide end-user spending on SaaS at about $299 billion in 2025.", "Gartner", "https://www.gartner.com/en/newsroom/press-releases/2024-11-19-gartner-forecasts-worldwide-public-cloud-end-user-spending-to-total-723-billion-dollars-in-2025"),
         ("1999", "Salesforce was founded that year — one of the first companies to show business software could be sold as an online service.", "Wikipedia: Software as a service", "https://en.wikipedia.org/wiki/Software_as_a_service")]),
}

# ---- Проєкти (v2). Автор у всіх — команда burcob; зовнішніх учасників вказуємо чесно. ----
P = {
 "marybra": dict(host="marybra.com.ua", url="https://marybra.com.ua", img="marybra", name="MaryBra", stack=["Next.js", "TypeScript", "MySQL"],
   uk=dict(d="Інтернет-магазин жіночої білизни: каталог із фільтрами та підбором за розміром, кошик і замовлення.", credit="Проєкт команди burcob", alt="Головна сторінка магазину MaryBra: фільтри та картки товарів"),
   en=dict(d="An online shop for women’s lingerie: a catalogue with filters and size-based picking, a cart and ordering.", credit="A burcob team project", alt="MaryBra shop home page: filters and product cards"),
   d_integrations=dict(uk="Оплата карткою через mono, накладні Нової пошти й Укрпошти, фіскальні чеки Checkbox і Telegram — усе підключено до одного магазину.", en="Card payment via mono, Nova Poshta and Ukrposhta waybills, Checkbox fiscal receipts and Telegram — all connected to one shop.")),
 "beremo": dict(host="beremo-vezemo.vercel.app", url="https://beremo-vezemo.vercel.app", img="beremo", name="Беремо й веземо", stack=["Next.js", "React"],
   uk=dict(d="Лендінг компанії вантажних перевезень у Зеленодольську: послуги та швидкий зв’язок із диспетчером.", credit="Проєкт команди burcob", alt="Лендінг «Беремо й веземо»: фургон і кнопка замовлення"),
   en=dict(d="A landing page for a freight company in Zelenodolsk: services and quick contact with the dispatcher.", credit="A burcob team project", alt="Beremo i Vezemo landing page: a van and an order button")),
 "hexa": dict(host="Hexa Diamonds", url="https://tony-kobs.github.io/STPP-395/", img="hexa", name="Hexa Diamonds", stack=["Vite", "GSAP", "HTML/CSS/JS"],
   uk=dict(d="Лендінг мобільної гри-головоломки з гексагональним полем: опис, як грати й посилання на Google Play.", credit="Команда burcob у співпраці з ще одним розробником", alt="Лендінг гри Hexa Diamonds із персонажем-котом у джунглях"),
   en=dict(d="A landing page for a hexagon-grid puzzle game: the pitch, how to play and a Google Play link.", credit="The burcob team, together with one more developer", alt="Hexa Diamonds game landing with a cat character in a jungle")),
 "portfolio": dict(host="personal-designer-portfolio.vercel.app", url="https://personal-designer-portfolio.vercel.app", img="portfolio", name="Tetiana Yashchyshyna — portfolio", stack=["Next.js", "TypeScript", "next-intl", "GSAP"],
   uk=dict(name="Тетяна Ящишина — портфоліо", d="Двомовний (UA/EN) сайт-портфоліо незалежної вебдизайнерки Тетяни Ящишиної з формою запиту на проєкт.", credit="Розробка — команда burcob, у співпраці з дизайнеркою", alt="Сайт-портфоліо вебдизайнерки: великий заголовок «Make your business stand out»"),
   en=dict(d="A bilingual (UA/EN) portfolio site for independent web designer Tetiana Yashchyshyna, with a project inquiry form.", credit="Development — the burcob team, in collaboration with the designer", alt="A web designer’s portfolio site with the headline “Make your business stand out”")),
 "vyishla": dict(host="vyishla.burcob.online", url="https://vyishla.burcob.online", img="vyishla", name="Вийшла! (Book Parse)", stack=["Next.js", "TypeScript", "MySQL"],
   uk=dict(d="Стрічка нових книжок з українських книгарень. Дані збираються за розкладом, а сторінка показує «Вийшла!», передзамовлення й анонси.", credit="Проєкт команди burcob", alt="Стрічка нових книжок «Вийшла!» з обкладинками й цінами"),
   en=dict(d="A feed of new books from Ukrainian bookshops. Data is collected on a schedule, and the page shows fresh releases, pre-orders and announcements.", credit="A burcob team project", alt="The “Vyishla!” new-books feed with covers and prices")),
 "nmt": dict(host="nmt.in.ua", url="https://nmt.in.ua", img="nmt", name="nmt.in.ua", stack=["Next.js", "TypeScript", "MySQL", "next-intl"],
   uk=dict(d="Тренажер підготовки до НМТ з математики: тести за темами, симулятор НМТ, підручник і результати.", credit="Командний проєкт: burcob і команда проєкту", alt="Головна сторінка nmt.in.ua: «Підготовка до НМТ з математики»"),
   en=dict(d="A trainer for preparing for the NMT maths exam: topic tests, an NMT simulator, a textbook and results.", credit="A team project: burcob and the project team", alt="nmt.in.ua home page: preparing for the NMT maths exam"),
   d_automation=dict(uk="Як доповнення до автоматизації: Telegram-сповіщення про завдання та денний марафон, що працює за розкладом.", en="As an automation extra: Telegram task notifications and a daily marathon that runs on a schedule.")),
 "kanban": dict(host="kanban.burcob.online", url="https://kanban.burcob.online", img="kanban", name="burcob Kanban", stack=["Next.js", "TypeScript", "Prisma", "MySQL", "Auth.js"],
   uk=dict(d="Канбан-дошки українською для невеликих команд: робочі простори, ролі, запрошення, календар і список.", credit="Власний продукт команди burcob", alt="Головна сторінка burcob Kanban з дошкою завдань"),
   en=dict(d="Kanban boards in Ukrainian for small teams: workspaces, roles, invites, a calendar and a list view.", credit="burcob’s own product", alt="burcob Kanban home page with a task board"),
   d_integrations=dict(uk="Платні підписки через Monobank: вебхуки, повернення коштів і фонові задачі за розкладом.", en="Paid subscriptions via Monobank: webhooks, refunds and scheduled background jobs.")),
 "relaxmap": dict(host="relaxmap-front-final.vercel.app", url="https://relaxmap-front-final.vercel.app", img="relaxmap", name="Relax Map", stack=["Next.js", "TypeScript", "Zustand", "TanStack Query"],
   uk=dict(d="Платформа місць відпочинку в Україні: каталог із фільтрами, сторінки місць, профілі мандрівників і відгуки.", credit="Командний проєкт, 12 учасників", alt="Relax Map: каталог місць відпочинку з фото"),
   en=dict(d="A platform of places to relax in Ukraine: a catalogue with filters, place pages, traveller profiles and reviews.", credit="A team project, 12 participants", alt="Relax Map: a catalogue of places to relax, with photos")),
 "khub": dict(host="knowledge-hub-sandy.vercel.app", url="https://knowledge-hub-sandy.vercel.app", img="khub", name="Knowledge Hub", stack=["Next.js", "TypeScript", "Tailwind", "Framer Motion"],
   uk=dict(d="Менеджер закладок: колекції, теги, пошук, архів, імпорт та експорт для Chrome.", credit="Демонстраційний проєкт burcob", alt="Knowledge Hub: темна панель з закладками й колекціями"),
   en=dict(d="A bookmark manager: collections, tags, search, an archive, and import and export for Chrome.", credit="A burcob demo project", alt="Knowledge Hub: a dark dashboard with bookmarks and collections")),
 "nova": dict(host="modern-saas-dashboard-eosin.vercel.app", url="https://modern-saas-dashboard-eosin.vercel.app", img="nova", name="Nova", stack=["Next.js", "TypeScript", "Tailwind", "Recharts"],
   uk=dict(d="Демонстраційний дашборд для SaaS: аналітика, користувачі, білінг і налаштування.", credit="Демонстраційний проєкт burcob", alt="Nova: дашборд з графіками та показниками"),
   en=dict(d="A demo SaaS dashboard: analytics, users, billing and settings.", credit="A burcob demo project", alt="Nova: a dashboard with charts and metrics")),
}
# Які проєкти на яких сторінках. admin/erp — порожньо: слот лишається прихованим.
PROJECTS = {
 "sites": ["marybra", "beremo", "hexa", "portfolio"],
 "automation": ["vyishla", "nmt"],
 "admin": [],
 "integrations": ["marybra", "kanban"],
 "erp": [],
 "saas": ["kanban", "nmt", "relaxmap", "khub", "nova"],
}
PL = {"uk": dict(open="Відкрити сайт", intro="Живі сайти, які зробила команда burcob. Там, де працювали разом з іншими, це вказано."),
      "en": dict(open="Open site", intro="Live sites built by the burcob team. Where others took part, we say so.")}


# v182: роботи дизайнерів команди burcob (макети й концепти з Behance; не живі сайти).
# Автори — точно як на Behance (oEmbed / embed проєкту), українською транслітерацією на UK.
DESIGN = [
 dict(img="vona", url="https://www.behance.net/gallery/231494205/VONA-Website-design-for-cosmetologist", name="VONA",
   uk=dict(tag="Дизайн сайту", d="Дизайн сайту для косметолога VONA.", credit="Дизайн: Тетяна Шудря", alt="Макет сайту VONA на екрані ноутбука"),
   en=dict(tag="Website design", d="Website design for VONA, a cosmetologist.", credit="Design: Tetiana Shudria", alt="The VONA website mock-up on a laptop screen")),
 dict(img="homeshine", url="https://www.behance.net/gallery/225675203/Painting-Company-Website-Design", name="HomeShine Painting",
   uk=dict(tag="Дизайн сайту", d="Дизайн сайту компанії, що фарбує будинки.", credit="Дизайн: Тетяна Шудря, Юлія Ковальова (Alpaca Design)", alt="Макет сайту HomeShine Painting на екрані ноутбука"),
   en=dict(tag="Website design", d="Website design for a house painting company.", credit="Design: Tetiana Shudria, Yuliia Kovalova (Alpaca Design)", alt="The HomeShine Painting website mock-up on a laptop screen")),
 dict(img="pyryatyn", url="https://www.behance.net/gallery/256096045/Hotel-Pyryatyn-Landing-Page", name={"uk": "Готель «Пирятин»", "en": "Hotel “Pyryatyn”"},
   uk=dict(tag="Лендінг · навчальний кейс", d="Лендінг готелю — навчальний кейс.", credit="Дизайн: Тетяна Шудря · на Behance разом із GoIT Awards", alt="Макет лендінгу готелю «Пирятин» на екрані ноутбука"),
   en=dict(tag="Landing page · study case", d="A hotel landing page, made as a study case.", credit="Design: Tetiana Shudria · on Behance together with GoIT Awards", alt="The Hotel “Pyryatyn” landing page mock-up on a laptop screen")),
 dict(img="krucha", url="https://www.behance.net/gallery/217497139/Velyka-Krucha", name={"uk": "Велика Круча", "en": "Velyka Krucha"},
   uk=dict(tag="Редизайн · концепт", d="Концепт редизайну сайту пивоварні-ресторану.", credit="Дизайн: Тетяна Шудря", alt="Концепт сайту «Велика Круча» на екрані ноутбука"),
   en=dict(tag="Redesign · concept", d="A redesign concept for a brewery-restaurant website.", credit="Design: Tetiana Shudria", alt="The Velyka Krucha website concept on a laptop screen")),
 dict(img="molchanova", url="https://www.behance.net/gallery/260005991/MOLCHANOVA-Personal-Website-for-a-UIUX-Designer", name="MOLCHANOVA",
   uk=dict(tag="Дизайн сайту", d="Дизайн сайту-портфоліо UI/UX-дизайнерки.", credit="Дизайн: Тетяна Молчанова", alt="Макет сайту-портфоліо MOLCHANOVA"),
   en=dict(tag="Website design", d="Portfolio website design for a UI/UX designer.", credit="Design: Tetiana Molchanova", alt="The MOLCHANOVA portfolio website mock-up")),
]
DESIGN_ON = {"sites"}
DL = {"uk": dict(title="Дизайн сайтів", intro="Макети й концепти дизайнерів команди burcob. Це не живі сайти: повні кейси — на Behance.", open="Дивитися на Behance", prev="Попередні роботи", next="Наступні роботи"),
      "en": dict(title="Website design", intro="Mock-ups and concepts by burcob designers. These are not live sites: the full cases are on Behance.", open="View on Behance", prev="Previous works", next="Next works")}
