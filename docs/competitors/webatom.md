# Webatom (webatom.com.ua) — competitor notes

Crawled 2 December 2026. Homepage, `sitemap_index.xml` (pages, cases, posts, news, categories, city pages), and the distinct internal templates linked from the homepage and the main menu. City landings and case studies share one template each: Kyiv and the Dom Kuhni case were opened in full; the other city and case URLs are the same pattern in Ukrainian and Russian.

Webatom is a Kyiv studio (on the site since 2010) selling websites, design, SEO, ads and care. Public prices, day-ranges and “1000+ projects” are their claims, not ours. BurCob does not publish prices, hours or a rate, and this note does not copy those numbers onto the landing.

## Homepage, top to bottom

| # | Block | Purpose |
| --- | --- | --- |
| 1 | Top bar | Phone, Telegram, Viber, email, UA/RU, client cabinet. |
| 2 | Header | Logo, mega-menu (sites, ads/SEO, design, care, portfolio, FAQ, blog, news, SEO tools), “order” button. |
| 3 | Hero | “Turnkey sites” promise: price from a published floor, launch window, design + content + ads + SEO + support. Primary CTA orders a site; secondary opens work. Counters: years, project count, post-launch support. |
| 4 | Benefits | Four reasons: only needed features, agreed timelines, result over a brochure site, range of site types. |
| 5 | Services | Tabs: sites, ads/SEO, design, other. Each item has a one-line scope and a “from” price, plus “discuss a custom project”. |
| 6 | Brief callout | Short online brief (~5 minutes) that leads to a proposal with cost and timing. |
| 7 | How to start | Four steps: contact, clarify the task, free proposal, start. Says the main sum is paid after delivery; prepay is domain/hosting or 10% on large jobs. Promises a reply in 15 minutes during work hours and a status in the client cabinet. |
| 8 | Production stages | Six stages with a stated result: domain and hosting, design (including an AI HTML mock), build, testing, payment, access and instructions. |
| 9 | Trust | “They trust us”: 1000+ projects, ~1000 revisions, clients in Ukraine and the USA, named logos (Japan-cars, Nadzor, LPGTECH, US cleaning companies). |
| 10 | Latest work | Three case cards (Dom Kuhni, Kornutyak, Pentahim) with tags and links into the portfolio. |
| 11 | What the business gets | Sites that take leads, Google/ads in the same team, care after launch. CTA to discuss. |
| 12 | Price prompt | “We will estimate your site” plus phone, messengers, brief and a lead form. Work hours and a 15-minute reply claim. |
| 13 | Technologies | WordPress, OpenCart, Drupal, MODX, Yii2, CodeIgniter, PHP, MySQL, JavaScript, Docker, Git. Argument: a popular stack can be handed to another developer, and the client edits content. |
| 14 | Before you order | Honest notes: listed prices are conditional, a spec can be simple, timelines include a buffer. |
| 15 | FAQ | Seven questions (how to order, cost, duration, rush, which site type, turnkey scope) plus messengers. |
| 16 | News | Three industry notes and a link to the archive. |
| 17 | Blog carousel | Recent articles (SEO, GEO, llms.txt, landing prototypes). |
| 18 | Cities | Kyiv plus 17 towns in the oblast, each a doorway page. |
| 19 | Long SEO text | Repeat of offer, what is included, stages, price factors, why Webatom, promotion after launch, geography. |
| 20 | Footer | Service columns, cabinet, SEO tools, why-us, portfolio, blog, news, FAQ, contacts, privacy, terms, cookies. |
| 21 | Lead modal | Name, phone, call vs Telegram/Viber, interest, domain/hosting status, optional email and comment, honeypot, consent. Success state offers messengers. |
| 22 | Chat widget | Site chat in the corner. |

## Offers

Sites: business card, landing page, corporate site, online store, portal.

Growth (not a BurCob service): SEO, GEO for AI answers, Google Ads, Facebook/Instagram ads.

Design: AI-assisted HTML mock, redesign.

Care: maintenance, extra features on an existing site, content and monthly running.

Also: a multi-step brief, a client cabinet (login by domain + code), and free SEO utilities (keyword ideas from Google suggestions, GEO check, title/description, density, headings, page audit).

## Trust

- Named cases with a portfolio index and per-project pages (sitemap lists 144 case URLs, UA and RU together).
- Round numbers: years on the market, 1000+ launched projects, about 1000 sites revised, two countries.
- Client names and logos on the homepage, not a separate reviews page. No award block was on the homepage.
- Guarantee-style claims: main payment after delivery, free admin consultations after handover, status visible in the cabinet.
- Partners are the client logos, not a technology-partner row.

## CTAs and forms

Order / discuss / calculate / leave a request, all opening the modal or the brief. Phone, Telegram, Viber, email `office@webatom.com.ua`. Brief wizard: site type, package, design, add-ons, copy and logo and promotion, hosting, business notes, a calculated orientation price, where to send the proposal. Cabinet is for existing clients, not a lead form.

## SEO

- Title and meta description lead with “turnkey sites” and a price floor. Open Graph and Twitter cards repeat that. Canonical and `hreflang` uk / ru / x-default. RSS for the blog.
- One H1. Service pages repeat H2s: what it is, how to order, business outcome, examples, price, what is extra, conditions, related services.
- JSON-LD on the homepage is an `Organization` with an `OfferCatalog` of services (no FAQ schema on the homepage itself). Inner service, FAQ, why-us, contacts, tools and many posts add `FAQPage`. Breadcrumbs on inner templates.
- City pages retarget the same offer (“sites in {city}”) with FAQ schema.
- Blog and news exist to rank informational queries (GEO, llms.txt, Search Console, tax on marketplaces).

## Internal pages (purpose)

Service templates (UA, each with an RU twin under `/ru/`): business card, landing, corporate, store, portal, SEO, store SEO, Google Ads, social ads, GEO, AI design, AI redesign, maintenance, revisions, site care. Each explains the format, shows a from-price, examples, stages and a FAQ.

Portfolio `/portfolio/`: index of named sites. A case page (Dom Kuhni) states the task, what changed, similar work, and a lead form.

Why us `/why-us-2/`: help, simpler delivery, services, process, stack, who they work with, after launch, FAQ, logos.

Contacts: messengers, phone, form, what happens after you write, a short FAQ, the city list.

FAQ `/faq-2/`: longer answer list, then blog and latest work.

Blog and news indexes, plus articles such as the llms.txt explainer (definition, comparison with robots.txt and sitemap, whether bots fetch it, how to write one).

Brief `/brif-na-rozrobku-sajtu/`: the package wizard described above.

SEO tools `/seo-instrumenti-webatom/`: free utilities, lead-in to a paid audit.

Cabinet `/kabinet/`: sign-in and “find cabinet by domain”.

Legal: privacy, terms, cookie policy.

Cities linked from the homepage: Kyiv, Bila Tserkva, Bilohorodka, Boryspil, Borodianka, Boiarka, Brovary, Bucha, Vasylkiv, Vyshhorod, Hostomel, Irpin, Kaharlyk, Makariv, Myronivka, Obukhiv, Pereiaslav, Fastiv. Same commercial template with the city name swapped in.

## What they do better than the current BurCob landing

- The offer is split into formats a buyer already knows (landing, company site, store), not only internal labels.
- Work is visible: many named projects, three on the homepage, a portfolio index.
- The process has two layers (how a job starts, and what each build stage returns) instead of a payment-only sequence.
- The stack is named, so a technical buyer can see what they would inherit.
- FAQ, brief and a single modal repeat the same next step from every section.
- Service pages, blog, news and city URLs give them a much larger indexed surface.
- Trust is specific (logos, countries, a cabinet) rather than only policy lines.

What we should not copy: published prices and day-counts, “1000+” style numbers, awards we do not have, reviews we do not have, a team block, ads and SEO as services we do not sell, doorway city pages, and a promise to answer in 15 minutes.

## Gap table

| Block | Webatom | BurCob before this change | Action |
| --- | --- | --- | --- |
| Header and language | Mega-menu, phone, UA/RU, cabinet | Sticky nav, UA/EN by browser language, theme, form CTA | Improve: add links to work and stack. Skip phone, cabinet, RU, city menu. |
| Hero | Turnkey sites, price floor, project count | One line about sites, bots, automation; next step is a conversation | Improve copy so sites, panels, integrations and internal tools are visible. Keep the form CTA. No price, no invented count. |
| Benefits / why us | Four benefits plus payment-after-delivery | A thin strip (proposal, 50/50, 14 days, budget) | Add a why-us block from real rules: proposal before start, 50/50, 14 days of small fixes, stage previews, tests and CI/CD, AI tools with a human review. |
| Services | Priced catalog of site types, ads, design, care | Six cards, several still vague (RAG, “marketing”) | Improve: landings, corporate sites, shops, automation, admin panels, integrations, ERP, SaaS. Skip ads, SMM, SEO retainers, GEO retainers. |
| Brief wizard | Multi-step brief with a calculated price | Lead form into the Google Sheet, Telegram fallback | Skip their brief URL and any price calculator. Keep our form and Telegram (Anton, Valentyn). Do not link `brief.burcob.online`. |
| How a job starts | Contact, clarify, proposal, start | Four steps focused on payment | Improve into the real sequence: brief, technical proposal, design, staged build with previews, testing, launch, support. |
| Build stages | Domain, design, system, test, pay, handover | Folded into “we work, then 14 days” | Covered by the longer process. Skip a separate payment stage as its own theatre. |
| Trust numbers and logos | 1000+, years, USA logos | No numbers (correct) | Skip. We do not have a verified public count, award or logo wall. |
| Cases | Dozens of named client stories | Only BurCob Kanban, and a line that other cases need consent | Add a short set of finished works that passed a live check. Keep the consent line. No invented results. |
| “What you get” | Leads, ads, care as one team | A hypothetical chain (site → table → bot → ERP → RAG), labelled as not a case | Improve the chain so it matches services we actually connect. Keep the “not a client case” wording. |
| Technologies | CMS and PHP stack | Not listed | Add our real stack: React/Next.js, TypeScript, Node.js/Express, Prisma, MySQL/PostgreSQL/MongoDB, Docker, Vercel, tests and CI/CD, Cursor and Claude with human review. |
| FAQ | Seven commercial questions, FAQ schema on inner pages | Six questions and FAQPage schema | Improve answers so they match the new services and process. Keep six items and the schema in sync. No hours. |
| News and blog | Active | None | Skip. There is no BurCob editorial archive to publish honestly. |
| City pages | Kyiv oblast doorway set | One landing, UA and EN | Skip. Doorway pages are not our model. |
| Reviews | No review page; logos instead | None | Skip. No real reviews on file. Do not invent quotes or client praise. |
| Team | Not a homepage block | Removed earlier; contact cards name Anton and Valentyn | Skip any new “who builds this” block. |
| Contacts | Phone, Telegram, Viber, email, modal | Sheet form plus two Telegram contacts | Keep. Do not add a phone number or work-hours claim. |

## Candidate works

Each URL was requested and opened. Copy on the landing uses only what that live page shows. `brief.burcob.online`, «Моя парта» and the Athletico bot are out by an earlier owner decision and are not in this list.

| Candidate | On the landing | Why |
| --- | --- | --- |
| BurCob Kanban — https://kanban.burcob.online | Yes | Marketing page loads. The case uses the owner’s product facts (workspaces, roles, invites, Board/Calendar/List, filters, optional time tracker, API tokens, mobile layout, free and paid Monobank plans, Auth.js, Prisma, MySQL, tests, Docker, deploy on push) plus the live board screenshots. |
| Book Parse — https://viyshla.burcob.online | Yes | Live feed of new books from Ukrainian bookstores, with filters by topic, author and shop. The UI is dense but finished: real titles, not lorem. |
| LevelUP — https://nmt.in.ua | Yes | Loads (a bot check intercepted the first headless pass; a normal browser session reached the page). Cabinet for NMT math: topic tests, marathon, results, exam simulator. The page also calls itself a GoIT practice project; that label is not repeated on our landing. |
| LevelUP fallback — https://nmt-in-ua.vercel.app | No | Same product loads. The primary domain already works, so the fallback is not linked. |
| MaryBra — https://marybra.com.ua | Yes | Shop loads: catalog, filters, size, Acousma, Balaloum, Dominant, plata by mono. Delivery page lists Nova Poshta and Ukrposhta. The owner also confirmed Checkbox receipts and a 150 UAH prepayment on Nova Poshta cash on delivery, so those are on the card. |
| MaryBra catalog — https://mary-catalog.vercel.app | No | Shell loads, then “could not load the catalog”. Broken. |
| Беремо й веземо — https://beremo-vezemo.vercel.app | No | Excluded by owner. The page itself loads and looks finished; it is not on the landing. |
| Психолог Царева — https://psychologist-tsareva.vercel.app | No | Owner decision. The page itself loads; it is excluded anyway. |
| EnerHome — https://ener-home.vercel.app | No | Layout is coherent, but the contact is `info@example.com`. That is a placeholder, so the page is not finished. |
| NAMU — https://namu-museum.vercel.app | No | Excluded by owner. The page itself loads; it is not on the landing. |
| Nova dashboard — https://modern-saas-dashboard-eosin.vercel.app | No | Polished, but it is a template dashboard filled with fictional people and revenue. Not a finished product we can describe honestly. |
| Knowledge Hub — https://knowledge-hub-sandy.vercel.app | No | Bookmark app with a tour and sample links, plus an empty preview card. Demo shell, not a finished public product. |
| RelaxMap — https://relaxmap-front-final.vercel.app | No | Hero is fine; “popular places” stays on spinners and the section is empty. Half-done. |
| Campers — https://campers-beryl.vercel.app | No | Hero only (“Campers of your dreams”, TravelTrucks, Home/Catalog). Reads as a course catalog exercise, not a finished commercial product. |

## What changed on the landing because of this

Added: why-us, a longer real process, four case rows (Kanban, Книжковий навігатор, LevelUP, MaryBra), a stack section. Improved: hero, services, the “how the pieces connect” band, FAQ copy and FAQ schema, nav. Skipped: prices as a BurCob rate, hours, reviews, team, blog, cities, ads/SEO retainers, and the excluded URLs above. Беремо й веземо and NAMU were removed after the owner asked to keep only the four.
