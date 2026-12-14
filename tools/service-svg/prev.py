# швидкий статичний перегляд: python3 prev.py slug [slug...] -> services-review/v23/prev-<slug>-<theme>.png
import sys, subprocess
from playwright.sync_api import sync_playwright
css = open('palette.css').read()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    for slug in sys.argv[1:]:
        svg = subprocess.run([sys.executable, f'{slug}.py'], capture_output=True, text=True, check=True).stdout
        html = f"<html><head><style>body{{margin:0}}{css}</style></head><body><div style='width:800px'>{svg}</div></body></html>"
        for th in ('light', 'dark'):
            pg = b.new_page(viewport={'width': 800, 'height': 600}, device_scale_factor=1)
            pg.set_content(html.replace('<html>', f'<html data-theme="{th}">'))
            pg.screenshot(path=f'/workspace/burcob-landing-qa/services-review/v23/prev-{slug}-{th}.png'); pg.close()
    b.close()
