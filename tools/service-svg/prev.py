import sys, io
from playwright.sync_api import sync_playwright
svg=open('automation.svg').read(); css=open('palette.css').read()
html=f"<html><head><style>body{{margin:0;background:#fbf5ec}}{css}</style></head><body><div style='width:800px'>{svg}</div></body></html>"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome")
    for th in ('light','dark'):
        pg=b.new_page(viewport={'width':800,'height':600},device_scale_factor=1.5)
        pg.set_content(html.replace('<html>',f'<html data-theme="{th}">'))
        pg.screenshot(path=f'/workspace/burcob-landing-qa/services-review/v21/prev-{th}-{sys.argv[1]}.png')
    b.close()
