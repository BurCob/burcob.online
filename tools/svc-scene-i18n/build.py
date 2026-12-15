#!/usr/bin/env python3
"""Генерує англійські живі сцени js/svc-scene/en/<slug>.js з українських js/svc-scene/<slug>.js.
Перекладає лише рядкові літерали за словником tools/svc-scene-i18n/en.json (коментарі лишаються).
Запуск: python3 tools/svc-scene-i18n/build.py   (--check — лише перевірка, що en/ актуальні)
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, "js", "svc-scene")
OUT = os.path.join(SRC, "en")
SLUGS = ["sites", "automation", "admin", "integrations", "erp", "saas"]
CY = "А-Яа-яЇїІіЄєҐґ"
D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "en.json"), encoding="utf-8"))
KEYS = sorted(D, key=len, reverse=True)
PAT = re.compile("|".join("(?<![" + CY + "])" + re.escape(k) + "(?![" + CY + "])" for k in KEYS))
LIT = re.compile(r'"(?:[^"\\\n]|\\.)*"|\'(?:[^\'\\\n]|\\.)*\'')
COMMENT = re.compile(r"/\*.*?\*/|//[^\n]*", re.S)


def tr_lit(m):
    s = m.group(0)
    if not re.search("[" + CY + "]", s):
        return s
    out = PAT.sub(lambda k: D[k.group(0)], s)
    left = re.findall("[" + CY + "][" + CY + r"\s’'-]*", out)
    if left:
        raise SystemExit("немає перекладу: " + repr(left[:5]) + " у " + s[:80])
    return out


def translate(src):
    # коментарі не чіпаємо: ріжемо файл на коментарі/код, у коді перекладаємо літерали
    res, pos = [], 0
    for m in re.finditer(r'/\*.*?\*/|//[^\n]*|"(?:[^"\\\n]|\\.)*"|\'(?:[^\'\\\n]|\\.)*\'', src, re.S):
        res.append(src[pos:m.start()])
        tok = m.group(0)
        res.append(tok if tok.startswith("/") else tr_lit(m))
        pos = m.end()
    res.append(src[pos:])
    return "".join(res)


def main():
    check = "--check" in sys.argv
    os.makedirs(OUT, exist_ok=True)
    stale = []
    for slug in SLUGS:
        src = open(os.path.join(SRC, slug + ".js"), encoding="utf-8").read()
        en = "/* Згенеровано tools/svc-scene-i18n/build.py з ../" + slug + ".js — не редагувати вручну. */\n" + translate(src)
        p = os.path.join(OUT, slug + ".js")
        if check:
            if not os.path.exists(p) or open(p, encoding="utf-8").read() != en:
                stale.append(slug)
        else:
            open(p, "w", encoding="utf-8").write(en)
    if check:
        print("EN-сцени актуальні" if not stale else "EN-сцени застаріли: " + ", ".join(stale))
        sys.exit(1 if stale else 0)
    print("ok", len(SLUGS))


if __name__ == "__main__":
    main()
