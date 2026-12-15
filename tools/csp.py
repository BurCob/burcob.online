#!/usr/bin/env python3
"""Оновлює Content-Security-Policy у vercel.json: sha256 кожного інлайн-<script> на всіх сторінках.
Запуск після будь-якої зміни інлайн-скриптів:  python3 tools/csp.py   (перевірка без запису: --check)
"""
import base64, glob, hashlib, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP = ("tools/", "docs/", "tests/", "google-apps-script/", "node_modules/", "scripts/")
INLINE = re.compile(r"<script(?![^>]*\bsrc=)([^>]*)>(.*?)<\/script>", re.S)


def pages():
    os.chdir(ROOT)
    return sorted(p for p in glob.glob("**/*.html", recursive=True) if not p.startswith(SKIP) and "node_modules" not in p)


def hashes():
    out = set()
    for p in pages():
        for m in INLINE.finditer(open(p, encoding="utf-8").read()):
            if "ld+json" in m.group(1):
                continue  # JSON-LD не виконується
            out.add("'sha256-" + base64.b64encode(hashlib.sha256(m.group(2).encode("utf-8")).digest()).decode() + "'")
    return sorted(out)


def policy():
    # wasm-unsafe-eval: meshopt-декодер kestrel.glb (WebAssembly); blob: — текстури EXT_texture_webp і воркер декодера
    return "; ".join([
        "default-src 'self'",
        "script-src 'self' 'wasm-unsafe-eval' " + " ".join(hashes()),
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "font-src 'self'",
        "connect-src 'self' blob: data:",
        "worker-src 'self' blob:",
        "manifest-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'self'",
        "upgrade-insecure-requests",
    ])


def current(cfg):
    for h in cfg["headers"]:
        if h["source"] == "/(.*)":
            for kv in h["headers"]:
                if kv["key"] == "Content-Security-Policy":
                    return h, kv
            return h, None
    raise SystemExit("немає блоку headers /(.*)")


if __name__ == "__main__":
    path = os.path.join(ROOT, "vercel.json")
    cfg = json.load(open(path, encoding="utf-8"))
    block, kv = current(cfg)
    want = policy()
    if "--check" in sys.argv:
        ok = kv is not None and kv["value"] == want
        print("CSP актуальна" if ok else "CSP застаріла: запусти python3 tools/csp.py")
        sys.exit(0 if ok else 1)
    if kv is None:
        block["headers"].insert(0, {"key": "Content-Security-Policy", "value": want})
    else:
        kv["value"] = want
    open(path, "w", encoding="utf-8").write(json.dumps(cfg, ensure_ascii=False, indent=2) + "\n")
    print("vercel.json: CSP оновлено,", len(hashes()), "хеші")
