# Підставляє шарову розмітку ілюстрацій послуг у index.html і en/index.html (за layers.json). Ідемпотентно.
# v20: основа — оригінальна картинка (як до v19); деталі й тіні приховані в спокої, з'являються лише під час руху.
import json, os, re
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
M = json.load(open(ROOT + "/assets/origami/layers/layers.json"))
W, H = 800, 600
def pc(v, d): return round(v / d * 100, 4)
def fig(slug):
    L = "/assets/origami/layers/"; O = "/assets/origami/"
    parts = [f'<figure class="svc-art" data-svc-art data-svc-layers="{slug}"><div class="svc-stack"><div class="svc-cam">',
             f'<img class="svc-base" src="{O}service-{slug}-teal.webp" srcset="{O}service-{slug}-teal-480.webp 480w, {O}service-{slug}-teal.webp 800w" sizes="(max-width: 760px) 100vw, 46vw" width="800" height="600" alt="" loading="lazy" decoding="async">']
    for d in M[slug]:
        x, y, w, h = d["px"]; p = d["pad"]
        parts.append(f'<img class="svc-dsh" data-for="{d["k"]}" style="left:{pc(x - p, W)}%;top:{pc(y - p, H)}%;width:{pc(w + 2 * p, W)}%" src="{L}{slug}-d{d["k"]}-sh.webp" width="{(w + 2 * p) // 2}" height="{(h + 2 * p) // 2}" alt="" loading="lazy" decoding="async">')
        parts.append(f'<img class="svc-d" data-k="{d["kind"]}" data-n="{d["k"]}" style="left:{pc(x, W)}%;top:{pc(y, H)}%;width:{pc(w, W)}%" src="{L}{slug}-d{d["k"]}.webp" width="{w}" height="{h}" alt="" loading="lazy" decoding="async">')
    parts.append('<span class="svc-sheen" aria-hidden="true"></span></div></div></figure>')
    return "".join(parts)
for f in ("index.html", "en/index.html"):
    p = ROOT + "/" + f; s = open(p).read()
    s, n = re.subn(r'<figure class="svc-art" data-svc-art[^>]*>.*?</figure>', lambda m: fig(re.search(r'data-svc-layers="([a-z]+)"', m.group(0)).group(1)), s, flags=re.S)
    open(p, "w").write(s); print(f, n, "figures")
