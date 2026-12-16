#!/usr/bin/env python3
# Генерує services/*/index.html і en/services/*/index.html з content.py.
# Шапку, підвал, мета-теги й тему бере з поточних файлів сторінок (замінює лише <main>).
import os, re, sys, html
sys.path.insert(0, os.path.dirname(__file__))
from content import S, L, STEPS, P, PROJECTS, PL, INT_GROUPS, INT_L, DESIGN, DESIGN_ON, DL
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
ORDER = ["sites", "automation", "admin", "integrations", "erp", "saas"]
TITLES = {"uk": {"sites": "Сайти та верстка", "automation": "Автоматизація процесів", "admin": "Адмін-панелі", "integrations": "Інтеграції", "erp": "ERP та внутрішній облік", "saas": "SaaS і веб-сервіси"},
          "en": {"sites": "Sites and front-end", "automation": "Process automation", "admin": "Admin panels", "integrations": "Integrations", "erp": "ERP and internal accounting", "saas": "SaaS and web services"}}
e = html.escape
def int_html(lang):
    """Групи інтеграцій (той самий список і розмітка — у блоці послуг на головній)."""
    t = INT_L[lang]
    groups = "".join(f'<li class="svc-int-g"><span class="svc-int-k">{e(k)}</span><ul class="svc-int-v">' + "".join(f"<li>{e(x)}</li>" for x in items) + "</ul></li>" for k, items in INT_GROUPS[lang])
    return f'<ul class="svc-int" aria-label="{e(t["title"])}">{groups}<li class="svc-int-more"><span>{e(t["more"])}</span></li></ul>'

def card(slug, lang, k):
    p = P[k]; t = PL[lang]
    desc = p.get("d_" + slug, {}).get(lang) or p[lang]["d"]
    tags = "".join(f"<li>{e(x)}</li>" for x in p["stack"])
    base = f"/assets/work/{p['img']}"
    return (f'<li class="sp-proj"><figure class="sp-shot"><div class="sp-bar" aria-hidden="true"><i></i><i></i><i></i><span>{e(p["host"])}</span></div>'
            f'<img src="{base}.webp" srcset="{base}-480.webp 480w, {base}.webp 1200w" sizes="(max-width: 760px) 92vw, (max-width: 1100px) 46vw, 400px" width="1200" height="750" alt="{e(p[lang]["alt"])}" loading="lazy" decoding="async"></figure>'
            f'<div class="sp-proj-body"><h3>{e(p[lang].get("name", p["name"]))}</h3><p>{e(desc)}</p><ul class="sp-stack">{tags}</ul>'
            f'<p class="sp-credit">{e(p[lang]["credit"])}</p>'
            f'<a class="sp-open" href="{e(p["url"])}" target="_blank" rel="noopener noreferrer">{t["open"]} ↗</a></div></li>')
def proj_html(slug, lang):
    t = L[lang]; ks = PROJECTS[slug]
    if not ks:
        return ('<!-- Проєкти: слот порожній і прихований (немає погоджених матеріалів для цієї послуги). -->\n      '
                f'<section class="sp-block sp-projects" data-projects-slot hidden aria-labelledby="sp-projects"><h2 id="sp-projects">{t["projects"]}</h2><ul class="sp-proj-list"></ul></section>')
    cards = "".join(card(slug, lang, k) for k in ks)
    return (f'<section class="sp-block sp-projects" data-projects-slot aria-labelledby="sp-projects"><h2 id="sp-projects">{t["projects"]}</h2>'
            f'<p class="sp-proj-intro">{PL[lang]["intro"]}</p><ul class="sp-proj-list sp-n{len(ks)}">{cards}</ul></section>')
def design_html(slug, lang):
    """v182: блок «Дизайн сайтів» — макети й концепти дизайнерів команди burcob (Behance), під блоком проєктів."""
    if slug not in DESIGN_ON:
        return ""
    t = DL[lang]
    cards = ""
    for x in DESIGN:
        name = x["name"][lang] if isinstance(x["name"], dict) else x["name"]
        c = x[lang]; base = f"/assets/work/design/{x['img']}"
        cards += (f'<li class="sp-proj sp-dcard"><figure class="sp-shot"><img src="{base}.webp" srcset="{base}-480.webp 480w, {base}.webp 1200w" '
                  f'sizes="(max-width: 760px) 92vw, (max-width: 1100px) 46vw, 400px" width="1200" height="750" alt="{e(c["alt"])}" loading="lazy" decoding="async"></figure>'
                  f'<div class="sp-proj-body"><p class="sp-dtag">{e(c["tag"])}</p><h3>{e(name)}</h3><p>{e(c["d"])}</p>'
                  f'<p class="sp-credit">{e(c["credit"])}</p>'
                  f'<a class="sp-open" href="{e(x["url"])}" target="_blank" rel="noopener noreferrer">{t["open"]}<span class="sr-only">: {e(name)}</span> ↗</a></div></li>')
    return (f'\n      <section class="sp-block sp-projects sp-design" aria-labelledby="sp-design"><h2 id="sp-design">{t["title"]}</h2>'
            f'<p class="sp-proj-intro">{e(t["intro"])}</p>'
            f'<div class="sp-car" data-carousel><ul class="sp-proj-list sp-car-track" tabindex="0" aria-label="{e(t["title"])}">{cards}</ul>'
            f'<div class="sp-car-nav" hidden><button type="button" class="sp-car-btn" data-dir="-1" aria-label="{t["prev"]}">←</button>'
            f'<button type="button" class="sp-car-btn" data-dir="1" aria-label="{t["next"]}">→</button></div></div></section>')
def vector_svg(slug):
    """Векторна сцена послуги з tools/service-svg (та сама, що в блоці послуг на головній)."""
    import subprocess
    svg_dir = os.path.join(ROOT, "tools", "service-svg")
    return subprocess.run([sys.executable, os.path.join(svg_dir, f"{slug}.py")], capture_output=True, text=True, check=True, cwd=svg_dir).stdout.strip()

NW = re.compile(r"(?<![\w.–-])(\w+(?:[-–]\w+)+[.,:;!?]?)(?![\w–-]|\.\w)")
def nowrap_compounds(main):
    """Слова через дефіс («Telegram-сповіщення», «інтернет-магазинах») не рвемо на дефісі: обгортаємо в <span class="nw">.
    Лише текстові вузли (не атрибути, не SVG/URL-рядки); текст не змінюється."""
    out, pos = [], 0
    skip = 0
    for m in re.finditer(r"<[^>]+>", main):
        txt = main[pos:m.start()]
        out.append(txt if skip else NW.sub(lambda w: f'<span class="nw">{w.group(1)}</span>' if len(w.group(1)) <= 22 else w.group(1), txt))
        tag = m.group(0)
        if re.match(r"<(svg|a|script|style)\b", tag) and not tag.endswith("/>"): skip += 1
        elif re.match(r"</(svg|a|script|style)>", tag): skip = max(0, skip - 1)
        out.append(tag); pos = m.end()
    out.append(main[pos:])
    return "".join(out)

def main_html(slug, lang, old):
    c = S[slug][lang]; t = L[lang]; pre = "/en" if lang == "en" else ""
    # тексти з поточної сторінки (v176: першої статичної картинки над текстом більше немає)
    # v179: заголовок — з TITLES (раніше regex [^<]* зі старого HTML обрізав h1 на <span class="nw">)
    title = e(TITLES[lang][slug])
    tags = re.sub(r"<[^>]+>", "", re.search(r'svc-tags">(.*?)</p>', old, re.S).group(1))
    req = f"{pre}/#zayavka"
    tasks = "".join(f'<li class="sp-task">{e(x)}</li>' for x in c["tasks"])
    who = "".join(f"<li>{e(w)}</li>" for w in c["who"])
    steps = "".join(f'<li class="sp-step"><span class="sp-step-n" aria-hidden="true">{i+1:02d}</span><h3>{e(a)}</h3><p>{e(b)}</p></li>' for i, (a, b) in enumerate(STEPS[lang]))
    facts = "".join(f'<li class="sp-fact"><strong class="sp-fact-n">{e(n)}</strong><p>{e(txt)}</p><a class="sp-fact-src" href="{e(u)}" target="_blank" rel="noopener noreferrer">{t["source"]}: {e(src)} ↗</a></li>' for n, txt, src, u in c["facts"])
    why = "".join(f"<p>{e(p)}</p>" for p in c["why"])
    note = f'<p class="sp-note">{e(c["note"])}</p>' if c["note"] else ""
    groups = f'\n          <h3 class="sp-sub">{INT_L[lang]["title"]}</h3>\n          {int_html(lang)}' if c.get("groups") else ""
    others = "".join(f'<li><a href="{pre}/services/{s}/">{e(TITLES[lang][s])} →</a></li>' for s in ORDER if s != slug)
    # v179: замість коричневих растрів svc-*-a/b.webp — векторна ілюстрація послуги з головної (бірюза).
    # UK: жива сцена інша, тож вектор стоїть біля «Для чого»; EN: вектор уже показаний вище — повторно не ставимо.
    # Блок «Які задачі вирішую» — без картинки (одна колонка), щоб не дублювати зображення.
    art = f'<figure class="sp-art sp-vec">{vector_svg(slug)}</figure>'
    why_cls = "sp-block sp-split" if art else "sp-block sp-solo"
    projects_html = proj_html(slug, lang)
    # жива сцена «як це робиться» (лише UK; декоративна — aria-hidden, v179; css/js підключені в <head>/<body> сторінки)
    # EN (без живої сцени): після тексту — та сама векторна ілюстрація послуги, що й на головній (статична)
    # v181: жива сцена і на EN (тексти сцен — js/svc-scene/en/, генерує tools/svc-scene-i18n/build.py)
    scene = f'\n      <section class="sp-scene" aria-hidden="true"><div class="sp-scene-box" data-svc-scene="{slug}"></div></section>'
    return f'''<main id="zmist" class="svc-page sp">
    <div class="wrap">
      <a class="svc-page-back" href="{pre}/#poslugy">{t["back"]}</a>
      <section class="svc-page-grid sp-hero is-text">
        <div class="svc-copy">
          <p class="svc-tags">{tags}</p>
          <h1 class="svc-page-title">{title}</h1>
          <p class="sp-lead">{e(c["lead"])}</p>
          <div class="svc-page-cta">
            <a class="btn btn-primary" href="{req}">{t["req"]}</a>
            <a class="btn btn-ghost" href="https://t.me/tony_kobs" target="_blank" rel="noopener noreferrer">{t["tg"]}</a>
          </div>
        </div>
      </section>{scene}
      <section class="{why_cls}" aria-labelledby="sp-why">
        <div class="sp-panel">
          <h2 id="sp-why">{t["why"]}</h2>
          {why}{groups}
          <h3 class="sp-sub">{t["who"]}</h3>
          <ul class="sp-chips">{who}</ul>
        </div>
        {art}
      </section>
      <section class="sp-block sp-solo" aria-labelledby="sp-tasks">
        <div class="sp-panel">
          <h2 id="sp-tasks">{t["tasks"]}</h2>
          <ul class="sp-tasks">{tasks}</ul>
          {note}
        </div>
      </section>
      <section class="sp-block" aria-labelledby="sp-how">
        <h2 id="sp-how">{t["how"]}</h2>
        <ol class="sp-steps">{steps}</ol>
      </section>
      <section class="sp-block" aria-labelledby="sp-facts">
        <h2 id="sp-facts">{t["facts"]}</h2>
        <ul class="sp-facts">{facts}</ul>
      </section>
      {projects_html}{design_html(slug, lang)}
      <section class="sp-block sp-cta" aria-labelledby="sp-cta">
        <h2 id="sp-cta">{t["cta_t"]}</h2>
        <p>{t["cta_p"]}</p>
        <div class="svc-page-cta">
          <a class="btn btn-primary" href="{req}">{t["req"]}</a>
          <a class="btn btn-ghost" href="mailto:admin@burcob.online">admin@burcob.online</a>
        </div>
      </section>
      <nav class="sp-block sp-others" aria-label="{t["more"]}">
        <h2>{t["more"]}</h2>
        <ul>{others}</ul>
      </nav>
    </div>
  </main>'''
for lang in ("uk", "en"):
    for slug in ORDER:
        p = os.path.join(ROOT, ("en/" if lang == "en" else "") + f"services/{slug}/index.html")
        old = open(p, encoding="utf-8").read()
        new = re.sub(r'<main id="zmist".*?</main>', lambda m: nowrap_compounds(main_html(slug, lang, old)), old, count=1, flags=re.S)
        if 'css/svc-scene.css' not in new:
            new = re.sub(r'(<link rel="stylesheet" href="/css/service-page.css[^"]*">)', r'\1\n  <link rel="stylesheet" href="/css/svc-scene.css?v=183">', new, count=1)
        if 'js/svc-scenes.js' not in new:
            new = re.sub(r'(<script src="/js/main.js[^"]*" defer></script>)', r'\1\n  <script type="module" src="/js/svc-scenes.js?v=183"></script>', new, count=1)
        if 'css/service-page.css' not in new:
            new = re.sub(r'(<link rel="stylesheet" href="/css/styles.css[^"]*">)', r'\1\n  <link rel="stylesheet" href="/css/service-page.css?v=183">', new, count=1)
        # meta description, og:description і twitter:description — з того самого lead
        for attr in ('name="description"', 'property="og:description"', 'name="twitter:description"'):
            new = re.sub(r'(<meta ' + re.escape(attr) + r' content=")[^"]*(">)', lambda m: m.group(1) + e(S[slug][lang]["lead"]) + m.group(2), new, count=1)
        open(p, "w", encoding="utf-8").write(new)
        print("ok", p)
