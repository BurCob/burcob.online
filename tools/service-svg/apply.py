# Вставляє векторну сцену в index.html і en/index.html замість растрових шарів. python3 tools/service-svg/apply.py automation
import re, sys, subprocess, pathlib
slug = sys.argv[1]
here = pathlib.Path(__file__).parent
svg = subprocess.run([sys.executable, str(here / f"{slug}.py")], capture_output=True, text=True, check=True).stdout
fig = f'<figure class="svc-art" data-svc-art data-svc-svg="{slug}"><div class="svc-stack"><div class="svc-cam">{svg}</div></div></figure>'
for p in ("index.html", "en/index.html"):
    s = open(p).read()
    pat = re.compile(r'<figure class="svc-art" data-svc-art data-svc-(?:layers|svg)="' + slug + r'">.*?</figure>', re.S)
    assert len(pat.findall(s)) == 1, p
    s = pat.sub(lambda m: fig, s)
    open(p, "w").write(s)
    print(p, "ok")
