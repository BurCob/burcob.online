# Підставляє шарову розмітку ілюстрацій послуг у index.html і en/index.html (за layers.json). Ідемпотентно.
import json, os, re
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
M = json.load(open(ROOT + "/assets/origami/layers/layers.json"))
def fig(slug):
    L = "/assets/origami/layers/"
    parts = [f'<figure class="svc-art" data-svc-art data-svc-layers="{slug}"><div class="svc-stack"><div class="svc-cam">',
             f'<img class="svc-plate" src="{L}{slug}-plate.webp" srcset="{L}{slug}-plate-480.webp 480w, {L}{slug}-plate.webp 800w" sizes="(max-width: 760px) 100vw, 46vw" width="800" height="600" alt="" loading="lazy" decoding="async">']
    for d in M[slug]:
        w = d["w"]; pw, ph = d["px"][2], d["px"][3]
        parts.append(f'<img class="svc-d" data-k="{d["kind"]}" style="left:{d["l"]}%;top:{d["t"]}%;width:{w}%" src="{L}{slug}-d{d["k"]}.webp" srcset="{L}{slug}-d{d["k"]}-480.webp {round(pw*0.6)}w, {L}{slug}-d{d["k"]}.webp {pw}w" sizes="(max-width: 760px) {round(w, 1)}vw, {round(w*0.46, 1)}vw" width="{pw}" height="{ph}" alt="" loading="lazy" decoding="async">')
    parts.append("</div></div></figure>")
    return "".join(parts)
for f in ("index.html", "en/index.html"):
    p = ROOT + "/" + f; s = open(p).read(); n0 = s
    s, n = re.subn(r'<figure class="svc-art" data-svc-art[^>]*>.*?</figure>', lambda m: fig(re.search(r'service-([a-z]+)-teal|data-svc-layers="([a-z]+)"', m.group(0)).group(1) or re.search(r'data-svc-layers="([a-z]+)"', m.group(0)).group(1)), s, flags=re.S)
    open(p, "w").write(s); print(f, n, "figures")
