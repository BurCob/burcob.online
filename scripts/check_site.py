#!/usr/bin/env python3
"""Перевірка статичного сайту BurCob перед деплоєм."""

from pathlib import Path
import json
import html as html_lib
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://www.burcob.online"
errors = []


def need(condition, message):
    if not condition:
        errors.append(message)


def read(path):
    file = ROOT / path
    need(file.is_file(), f"немає файлу {path}")
    if not file.is_file():
        return ""
    return file.read_text(encoding="utf-8")


def jpeg_size(path):
    data = (ROOT / path).read_bytes()
    index = 2
    while index < len(data) - 8:
        if data[index] != 0xFF:
            index += 1
            continue
        marker = data[index + 1]
        if marker in (0xC0, 0xC1, 0xC2):
            height = int.from_bytes(data[index + 5:index + 7], "big")
            width = int.from_bytes(data[index + 7:index + 9], "big")
            return width, height
        if marker in (0xD8, 0xD9):
            index += 2
            continue
        length = int.from_bytes(data[index + 2:index + 4], "big")
        index += 2 + length
    return None


def h1_count(html):
    return len(re.findall(r"<h1[\s>]", html))


index = read("index.html")
english = read("en/index.html")
config = read("js/config.js")
script = read("google-apps-script/Code.gs")
workflow = read(".github/workflows/ci.yml")
readme = read("README.md")
robots = read("robots.txt")
sitemap = read("sitemap.xml")
styles = read("css/styles.css")
main_js = read("js/main.js")
manifest_text = read("site.webmanifest")
vercel_text = read("vercel.json")
page_404 = read("404.html")

need(not (ROOT / "CNAME").exists(), "CNAME лишився: на Vercel він конфліктує з доменом")
need(not (ROOT / ".github/workflows/pages.yml").exists(), "воркфлоу GitHub Pages лишився")
need("actions/deploy-pages" not in workflow, "CI не має деплоїти GitHub Pages")
need("pull_request" in workflow and "check_site.py" in workflow, "воркфлоу не перевіряє pull request")

for html, lang, canonical, title_part in (
    (index, "uk", f"{ORIGIN}/", "сайти, боти й автоматизація"),
    (english, "en", f"{ORIGIN}/en/", "sites, bots and automation"),
):
    need(f'lang="{lang}"' in html, f"немає lang={lang}")
    need(h1_count(html) == 1, f"на сторінці {lang} має бути рівно один h1")
    need(f"<title>burcob — {title_part}</title>" in html, f"немає title {lang}")
    need('name="description"' in html, f"немає meta description {lang}")
    need('property="og:title"' in html and 'property="og:image"' in html, f"немає Open Graph {lang}")
    need('name="twitter:card"' in html and "summary_large_image" in html, f"немає Twitter card {lang}")
    need(f'rel="canonical" href="{canonical}"' in html, f"немає canonical {canonical}")
    need(f'property="og:url" content="{canonical}"' in html, f"немає og:url {canonical}")
    need('hreflang="uk"' in html and 'hreflang="en"' in html and 'hreflang="x-default"' in html, f"немає hreflang {lang}")
    need(f'{ORIGIN}/"' in html and f'{ORIGIN}/en/"' in html, f"hreflang без обох URL {lang}")
    need(f'hreflang="x-default" href="{ORIGIN}/"' in html, f"x-default має вести на українську {lang}")
    need(f'hreflang="x-default" href="{ORIGIN}/en/"' not in html, f"x-default лишився англійським {lang}")
    # v14.1: сторінка — hero → послуги → «пиши нам» → фінал → форма; старі блоки (умови, переваги, «окремі послуги»,
    # чому так, процес, роботи, стек, FAQ) прибрані разом із якорями й JSON-LD FAQPage
    order = [html.find(m) for m in ('id="hero"', 'id="poslugy"', 'id="fin"', 'id="pyshy"', 'id="zayavka"', "</main>")]
    need(all(o >= 0 for o in order) and order == sorted(order), f"порядок секцій порушено {lang}")
    need(html.count('class="svc-item') == 6 and html.count('class="btn btn-ghost svc-btn"') == 6, f"має бути 6 екранів послуг із кнопкою {lang}")
    need("kestrel-poster.webp" in html and "fin-bird" in html, f"немає постера кобчика у фіналі {lang}")
    need(len(re.findall(r"<section[\s>]", html)) == 5, f"зайві секції на сторінці {lang}")
    for gone in ('id="produkt"', 'id="faq"', 'id="proces"', 'id="chomu"', 'id="stek"', 'id="zvyazka"', 'id="umovy"', 'class="pledges"', 'class="strip"', "FAQPage", 'class="faq-item"', "kanban"):
        need(gone not in html, f"прибраний блок лишився ({gone}) {lang}")
    for anchor in re.findall(r'href="#([^"]+)"', html):
        need(f'id="{anchor}"' in html, f"якір #{anchor} веде в нікуди {lang}")
    need("noindex" not in html.lower(), f"noindex на сторінці {lang}")
    need("https://t.me/tony_kobs" in html and "Groteskzp" not in html, f"має бути один Telegram (tony_kobs) {lang}")
    need("mailto:admin@burcob.online" in html and "Telegram · " not in html, f"немає пошти або лишилась підпис Telegram · ім’я {lang}")
    need("data-contact-form" in html and 'action="/api/contact"' in html and "company_website" in html, f"немає форми заявки або honeypot {lang}")
    need("https://github.com/BurCob" in html, f"немає GitHub організації {lang}")
    need("https://brief.burcob.online" in html, f"немає брифу {lang}")
    # v24: передоплата «ріже клієнтів» — умов оплати на сайті немає (кроки = етапи проєкту)
    need(not re.search(r"передоплат|prepay|upfront|50%", html, re.I), f"лишилась згадка про передоплату {lang}")
    need("відкрите API" not in html and "open API" not in html, f"лишилась умова про відкрите API {lang}")
    need(html.count('class="svc-int"') == 1 and 'class="svc-int-more"' in html, f"немає груп інтеграцій {lang}")
    need('rel="manifest"' in html, f"немає manifest {lang}")
    need("/favicon.ico" in html, f"немає favicon {lang}")
    need("data-lang=\"uk\"" in html and "data-lang=\"en\"" in html, f"немає перемикача мови {lang}")
    need("burcob-lang" in html, f"немає вибору мови {lang}")
    need("navigator.webdriver" in html, f"немає захисту від редіректу ботів {lang}")
    for person in ("mykhailo", "valeriy"):
        need(f"/assets/team/{person}.webp" not in html, f"зайве фото {person} на сторінці {lang}")
        need(person not in html, f"{person} лишився на сторінці {lang}")
    need("komanda" not in html and "team-track" not in html and "data-team-carousel" not in html, f"розділ команди лишився {lang}")

need(not (ROOT / "assets/team/mykhailo.webp").exists(), "фото mykhailo має бути видалене")
need(not (ROOT / "assets/team/valeriy.webp").exists(), "фото valeriy має бути видалене")
need("Хто робить" not in index and "Наталія" not in index and "Романна" not in index and "Михайло" not in index and "Валерій" not in index, "український блок команди лишився")
need("Who does the work" not in english and "Natalia" not in english and "Romanna" not in english and "Mykhailo" not in english and "Valeriy" not in english, "англійський блок команди лишився")
need("team-track" not in styles and "prefers-reduced-motion" in styles, "стилі команди або без reduced-motion")
need("initTeamCarousel" not in main_js and "prefers-reduced-motion" in main_js, "скрипт каруселі лишився")
need("IntersectionObserver" in main_js and "initReveal" in main_js, "немає scroll-reveal")
need(":focus-visible" in styles and "scroll-behavior: smooth" in styles, "немає фокуса або плавного скролу")
need(index.count("<h1") == 1 and english.count("<h1") == 1, "зайвий h1")
need("noindex" not in page_404.lower(), "noindex на 404")
need("https://t.me/tony_kobs" in page_404 and "Groteskzp" not in page_404 and "mailto:admin@burcob.online" in page_404, "404: один Telegram і пошта")
need("SMTP_PASS" in (ROOT / "api/contact.js").read_text(encoding="utf-8") and not re.search(r"SMTP_PASS\s*[:=]\s*[\"'][^\"']+[\"']", (ROOT / "api/contact.js").read_text(encoding="utf-8")), "api/contact.js: пароль має бути лише зі змінних середовища")

for banned in (
    "₴",
    "$",
    "грн",
    "AggregateOffer",
    "lowPrice",
    "highPrice",
    "priceCurrency",
    "priceRange",
    "techkarta",
    "6&nbsp;300",
    "11&nbsp;100",
    "10&nbsp;500",
    "18&nbsp;600",
    "29&nbsp;100",
    "51&nbsp;300",
    "90&nbsp;300",
    "156&nbsp;300",
    "3&nbsp;900",
    "7&nbsp;200",
    "13&nbsp;200",
    "23&nbsp;700",
    "18&nbsp;900",
    "15&nbsp;300",
    "27&nbsp;600",
    "52&nbsp;200",
    "95&nbsp;400",
    "20&nbsp;400",
    "38&nbsp;400",
    "300&nbsp;₴",
    "35–62",
    "21–37",
    "97–171",
    "301–521",
    "годин",
    "години",
    "hour",
):
    need(banned not in index and banned not in english, f"лишилась ціна або години: {banned}")
need("пропозицію з етапами та бюджетом" in index, "немає нейтральної фрази про пропозицію")

for stale in ("400&nbsp;₴/год", "400&nbsp;₴/hour", "400 ₴/год", "від 5&nbsp;000", "from 5&nbsp;000", "від 9&nbsp;000", "from 9&nbsp;000", "Студія випускників GoIT", "A studio of GoIT graduates"):
    need(stale not in index and stale not in english, f"застарілий фрагмент лишився: {stale}")

# v11: меню з шапки прибрано на прохання власника (якорі секцій лишились); якщо меню є — пункт «Продукт»
need(all('id="site-nav"' not in page or label in page for page, label in ((index, ">Продукт<"), (english, ">Product<"))), "навігація не перейменована на Продукт")
need('data-anim-toggle' in index and 'data-anim-toggle' in english, "немає тумблера анімації в шапці")
need(">Кейс<" not in index and ">Case<" not in english, "пункт навігації Кейс лишився")
need("GoIT" not in index and "GoIT" not in english, "згадка GoIT лишилась після видалення команди")
need("burcob — орігамі-птах кобчик" in index, "немає alt героя")
need('class="brand-mark" src="/assets/logo-72.webp" srcset="/assets/logo-72.webp 1x, /assets/logo-144.webp 2x" alt=""' in index and 'class="brand-mark" src="/assets/logo-72.webp" srcset="/assets/logo-72.webp 1x, /assets/logo-144.webp 2x" alt=""' in english, "логотип у шапці має бути декоративним і малого розміру (v179: 72/144 px замість 640)")

need(f"Sitemap: {ORIGIN}/sitemap.xml" in robots, "robots.txt без sitemap www")
need("Disallow" not in robots, "robots.txt щось забороняє")
need(f"<loc>{ORIGIN}/</loc>" in sitemap, "sitemap без української головної")
need(f"<loc>{ORIGIN}/en/</loc>" in sitemap, "sitemap без англійської сторінки")
need("xhtml:link" in sitemap and 'hreflang="uk"' in sitemap and 'hreflang="en"' in sitemap and 'hreflang="x-default"' in sitemap, "sitemap без hreflang")
need(f'hreflang="x-default" href="{ORIGIN}/"' in sitemap, "sitemap: x-default має вести на українську")
need(f'hreflang="x-default" href="{ORIGIN}/en/"' not in sitemap, "sitemap: x-default лишився англійським")
need("burcob.online/" in sitemap and "https://burcob.online/" not in sitemap, "sitemap має канонічний www, без голого домену")

need("data-theme" in styles and "lang-switch" in styles, "стилі без теми або мови")
need("GOOGLE_SCRIPT_URL" in config, "немає GOOGLE_SCRIPT_URL")
need("function doPost" in script and "appendRow" in script, "Apps Script не записує рядок")
need("ALLOWALL" in script, "Apps Script не дозволяє iframe")
need("setup" in readme and "Усі" in readme and "config.js" in readme, "README без інструкції до таблиці")
# v183: сторінки послуг (UK/EN) відкриті для індексації: index, follow, у sitemap, коректні canonical/hreflang
for _slug in ("sites", "automation", "admin", "integrations", "erp", "saas"):
    _uk = f"{ORIGIN}/services/{_slug}/"
    _en = f"{ORIGIN}/en/services/{_slug}/"
    for _rel, _self in ((f"services/{_slug}/index.html", _uk), (f"en/services/{_slug}/index.html", _en)):
        _h = read(_rel)
        need('<meta name="robots" content="index, follow">' in _h and "noindex" not in _h.lower(), f"{_rel}: має бути index, follow")
        need(f'rel="canonical" href="{_self}"' in _h, f"{_rel}: canonical має бути {_self}")
        need(f'hreflang="uk" href="{_uk}"' in _h and f'hreflang="en" href="{_en}"' in _h and f'hreflang="x-default" href="{_uk}"' in _h, f"{_rel}: hreflang не на пару сторінок послуги")
    for _loc, _other in ((_uk, _en), (_en, _uk)):
        need(f"<loc>{_loc}</loc>" in sitemap, f"sitemap без {_loc}")
need(sitemap.count("<loc>") == 14, "sitemap має містити 14 URL (2 головні + 12 сторінок послуг)")

need("python3 -m http.server" in readme, "README без локального запуску")
need("www.burcob.online" in readme, "README без канонічного домену")
need("company_url" in script, "немає honeypot у Apps Script")

url_match = re.search(r'GOOGLE_SCRIPT_URL:\s*"([^"]*)"', config)
need(url_match is not None, "у config.js немає GOOGLE_SCRIPT_URL")
if url_match:
    url = url_match.group(1).strip()
    ok_url = url == "" or re.fullmatch(r"https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/exec", url)
    need(ok_url, "GOOGLE_SCRIPT_URL має бути порожнім або URL вебзастосунку /exec")
    need(url != "", "GOOGLE_SCRIPT_URL порожній, форма не дійде в таблицю")

for secret in ("AIza", "ya29.", "private_key", "BEGIN PRIVATE", "Bearer ", "api_key", "client_secret"):
    blob = "\n".join((index, english, config, script, main_js))
    need(secret not in blob, f"схоже на секрет у репозиторії: {secret}")

vercel = json.loads(vercel_text) if vercel_text else {}
need(vercel.get("cleanUrls") is True, "vercel.json без cleanUrls")
need(vercel.get("trailingSlash") is True, "vercel.json без trailingSlash")
manifest = json.loads(manifest_text) if manifest_text else {}
need(manifest.get("name") == "burcob" and manifest.get("icons"), "manifest порожній")

for path in ("assets/og-uk.jpg", "assets/og-en.jpg"):
    size = jpeg_size(path) if (ROOT / path).is_file() else None
    need(size == (1200, 630), f"{path} має бути 1200x630, зараз {size}")

for html, label in ((index, "uk"), (english, "en")):
    for match in re.findall(r'(?:src|href)="([^"]+)"', html):
        if match.startswith(("http://", "https://", "#", "mailto:", "data:")):
            continue
        path = match.split("?")[0].split("#")[0]
        if path in ("/", "/en", "/en/"):
            continue
        if path.startswith("/"):
            path = path[1:]
        if path.endswith("/"):
            path += "index.html"
        need((ROOT / path).is_file(), f"{label}: немає файлу за посиланням {match}")

valentyn = ROOT / "assets/team/valentyn.webp"
if valentyn.is_file():
    need(valentyn.stat().st_size <= 50000, f"портрет Валентина заважкий: {valentyn.stat().st_size} байт")

for asset in (
    "assets/logo.webp",
    "assets/og-uk.jpg",
    "assets/og-en.jpg",
    "assets/favicon-32.png",
    "assets/apple-touch-icon.png",
    "assets/icon-512.png",
    "favicon.ico",
    ".nojekyll",
):
    need((ROOT / asset).is_file(), f"немає {asset}")

# v179: сторінки послуг — рівно один h1 з повною назвою послуги (регресія v176: h1 обрізався на <span class="nw">)
import ast
_build = (ROOT / "tools/service-pages/build.py").read_text(encoding="utf-8")
_titles = ast.literal_eval(re.search(r"^TITLES = (\{.*?\}\})$", _build, re.M | re.S).group(1))
for _lang, _prefix in (("uk", ""), ("en", "en/")):
    for _slug, _title in _titles[_lang].items():
        _path = f"{_prefix}services/{_slug}/index.html"
        _page = read(_path)
        _h1s = re.findall(r"<h1[^>]*>(.*?)</h1>", _page, re.S)
        need(len(_h1s) == 1, f"{_path}: має бути рівно один h1")
        _text = html_lib.unescape(re.sub(r"<[^>]+>", "", _h1s[0] if _h1s else "")).strip()
        need(_text == _title, f"{_path}: h1 «{_text}» замість «{_title}»")

# v179: CSP у vercel.json містить sha256 усіх інлайн-скриптів (інакше браузер їх заблокує)
import subprocess as _sp
_csp = _sp.run([sys.executable, str(ROOT / "tools" / "csp.py"), "--check"], capture_output=True, text=True)
need(_csp.returncode == 0, "CSP у vercel.json не відповідає інлайн-скриптам: python3 tools/csp.py")

# v181: UK і EN мають однакову структуру (теги, класи, id, сцени) — щоб EN не «відставала» від UK.
# Ігноруємо лише мовні відмінності: preload шрифтів (кирилиця) і розбивку фінального заголовка на слова.
from html.parser import HTMLParser as _HP
import difflib as _difflib
class _Struct(_HP):
    KEEP = ("id", "data-svc-scene", "data-svc-svg", "data-svc-art", "hidden", "type", "name", "rel")
    def __init__(self):
        super().__init__(); self.seq = []; self.skip = 0
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ("svg", "script", "style"):
            self.skip += 1; self.seq.append(tag); return
        if self.skip or tag in ("br", "wbr"):
            return
        cls = " ".join(sorted(c for c in (a.get("class") or "").split() if c != "nw"))
        if tag == "span" and cls in ("nw", "sr-only"):
            return
        if tag == "link" and a.get("rel") == "preload" and a.get("as") == "font":
            return
        keep = {k: a[k] for k in (("name", "property") if tag == "meta" else self.KEEP) if k in a}
        self.seq.append(tag + ("." + cls if cls else "") + (str(sorted(keep.items())) if keep else ""))
    def handle_endtag(self, tag):
        if tag in ("svg", "script", "style"):
            self.skip = max(0, self.skip - 1)
def _structure(rel):
    src = (ROOT / rel).read_text(encoding="utf-8")
    src = re.sub(r'<span class="nw">(.*?)</span>', r"\1", src)
    src = re.sub(r'(<p class="fin-h">).*?(</p>)', r"\1\2", src, flags=re.S)
    p = _Struct(); p.feed(src); return p.seq
_pairs = [("index.html", "en/index.html")] + [(f"services/{s}/index.html", f"en/services/{s}/index.html") for s in ("sites", "automation", "admin", "integrations", "erp", "saas")]
for _uk, _en in _pairs:
    _a, _b = _structure(_uk), _structure(_en)
    if _a != _b:
        _d = [l for l in _difflib.unified_diff(_a, _b, lineterm="", n=0) if l[:1] in "+-" and l[:3] not in ("+++", "---")]
        need(False, f"структура {_uk} і {_en} різна: " + "; ".join(_d[:4]))

_sc = _sp.run([sys.executable, str(ROOT / "tools" / "svc-scene-i18n" / "build.py"), "--check"], capture_output=True, text=True)
need(_sc.returncode == 0, "EN-версії живих сцен застаріли: python3 tools/svc-scene-i18n/build.py (" + (_sc.stdout + _sc.stderr).strip()[:200] + ")")

if errors:
    print("Помилки перевірки:")
    for error in errors:
        print(f"- {error}")
    sys.exit(1)

print("Сайт пройшов перевірку.")
