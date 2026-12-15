/* Згенеровано tools/svc-scene-i18n/build.py з ../automation.js — не редагувати вручну. */
/* Автоматизація: запис у студію йоги «асана» → сценарій → таблиця → сповіщення. */
const C = { vio: "#7c5cff", vio2: "#efeaff", mint: "#1fb487", mint2: "#dcf7ee", sun: "#ffc83d", sun2: "#fff4cc", sky: "#3b9bff", sky2: "#e2f0ff", pink: "#ff6fae", pink2: "#ffe6f1" };
const P = (L) => L.id === "land"
  ? { ph: { x: 36, y: 146, s: 1 }, nx: 222, nw: 180, ny: [164, 246, 366, 446], tb: { x: 428, y: 144, w: 276, h: 204 }, ch: { x: 428, y: 358, w: 276, h: 72 }, ml: { x: 428, y: 440, w: 276, h: 64 } }
  : { ph: { x: 12, y: 122, s: 0.78 }, nx: 144, nw: 242, ny: [124, 182, 240, 298], tb: { x: 12, y: 362, w: 376, h: 129 }, ch: { x: 12, y: 496, w: 182, h: 84 }, ml: { x: 204, y: 496, w: 184, h: 84 } };
const paths = (L) => {
  const p = P(L), c = (i) => p.ny[i] + 21, ix = p.nx + 21, R = p.nx + p.nw;
  const bx = p.ph.x + 150 * p.ph.s, by = p.ph.y + 272 * p.ph.s;
  const land = L.id === "land";
  return {
    in: [[bx, by], [bx + (land ? 18 : 7), by], [bx + (land ? 18 : 7), c(0)], [p.nx, c(0)]],
    n12: [[ix, p.ny[0] + 42], [ix, p.ny[1]]], n23: [[ix, p.ny[1] + 42], [ix, p.ny[2]]], n34: [[ix, p.ny[2] + 42], [ix, p.ny[3]]],
    tb: land ? [[R, c(1)], [p.tb.x, c(1)]] : [[R, c(1)], [394, c(1)], [394, 366], [380, 372]],
    ch: land ? [[R, c(2)], [p.ch.x, c(2)]] : [[p.nx, c(2)], [138, c(2)], [138, p.ch.y]],
    ml: land ? [[R, c(3)], [p.ml.x, c(3)]] : [[R, c(3)], [390, c(3)], [390, 490], [296, 490], [296, p.ml.y]],
  };
};
const ROW = (K, n, bg, cls, day, st, stC, stB, extra = "") => '<div class="a-r ' + extra + '"><span class="a-nm">' + K.av(n[0], bg, "a-av") + n + "</span><span>" + K.chip(cls, "#3a3344", "#f1eef5") + '</span><span class="a-day">' + day + "</span><span>" + K.chip(st, stC, stB) + "</span></div>";

export const def = {
  id: "automation",
  stages: ["form", "scenario", "sheet", "notices", "running"],
  lock: "automation",
  aria: "Animation: a request from the form lands in the sheet on its own, and the admin and the client get notified right away.",
  build(L, K) {
    const p = P(L), land = L.id === "land";
    const node = (i, ic, fg, bg, t, s) => K.box("sk-node a-n a-n" + i, p.nx, p.ny[i], p.nw, null, K.ic(ic, fg, bg) + "<div>" + t + "<small>" + s + '</small></div><i class="a-ok">' + K.svg("check", 3) + "</i>");
    return (
      K.box("sk-phone a-ph", p.ph.x, p.ph.y, null, null,
        '<div class="sk-scr a-scr"><div class="a-brand"><i class="a-logo"></i><b class="sk-disp">asana</b><span>yoga studio</span></div>' +
        '<div class="a-t">Book a class</div><span class="a-l">Name</span><div class="a-in"><span class="a-name"></span><i class="a-caret"></i></div>' +
        '<span class="a-l">Class</span><div class="a-chips"><span class="a-c a-c1">morning</span><span class="a-c">evening</span><span class="a-c">stretching</span></div>' +
        '<span class="a-l">Day</span><div class="a-chips"><span class="a-c">Mon</span><span class="a-c a-c2">Tue</span><span class="a-c">Wed</span><span class="a-c">Thu</span><span class="a-c">Fri</span></div>' +
        '<span class="sk-btn a-go"><b>Book</b><b class="a-done">' + K.svg("check", 3) + " saved</b></span></div>") +
      node(0, "form", C.vio, C.vio2, "New request", "form on the site") + node(1, "table", C.mint, C.mint2, "Add to the sheet", "a row in the log") +
      node(2, "send", C.sky, C.sky2, "Notify the admin", "messenger bot") + node(3, "mail", C.pink, C.pink2, "Email the client", "booking confirmation") +
      K.box("sk-win a-tb", p.tb.x, p.tb.y, p.tb.w, p.tb.h,
        '<div class="sk-bar"><i></i><i></i><i></i><b>Bookings log · asana</b></div><div class="a-r a-th"><span>Name</span><span>Class</span><span class="a-day">Day</span><span>Status</span></div><div class="a-rows">' +
        ROW(K, "Lina", C.sun, "stretching", "Fri", "new", "#fff", C.vio, "a-new a-new3") + ROW(K, "Taras", C.sky, "evening", "Wed", "new", "#fff", C.vio, "a-new a-new2") + ROW(K, "Olena", C.pink, "morning", "Tue", "new", "#fff", C.vio, "a-new a-new1") +
        ROW(K, "Iryna", C.mint, "morning", "Mon", "came", "#0e6b4c", C.mint2) + ROW(K, "Marko", C.vio, "evening", "Mon", "came", "#0e6b4c", C.mint2) + ROW(K, "Sofiia", C.sun, "stretching", "Thu", "waiting", "#7a5a00", C.sun2) + "</div>") +
      K.box("sk-card a-ch", p.ch.x, p.ch.y, p.ch.w, p.ch.h, '<div class="a-chh">' + K.ic("bot", "#fff", C.sky, "a-bot") + '<b>Studio bot</b><small>now</small></div><div class="a-bub"><span class="a-bt"></span></div>') +
      K.box("sk-card a-ml", p.ml.x, p.ml.y, p.ml.w, p.ml.h, '<div class="a-mlh">' + K.ic("mail", C.pink, C.pink2) + "<div><b>Email the client</b><small>“See you at class”</small></div></div>" + K.chip(K.svg("check", 3) + "sent", "#0e6b4c", C.mint2, "a-sent")) +
      K.box("a-auto", land ? 470 : 246, land ? 126 : 64, null, null, K.chip(K.svg("bolt", 2) + "no manual work", "#231d2b", C.sun))
    );
  },
  timeline(x) {
    const { tl, g, q, qa, L } = x, p = P(L), pa = paths(L), land = x.land;
    const lines = {};
    Object.entries(pa).forEach(([k, pts]) => (lines[k] = x.path(x.K.pl(pts), "", "rgba(255,255,255,.6)")));
    const ph = q(".a-ph"), nodes = qa(".a-n"), tb = q(".a-tb"), ch = q(".a-ch"), ml = q(".a-ml");
    g.set(ph, { scale: p.ph.s, transformOrigin: "0 0", opacity: 0, y: 30 });
    g.set(nodes, { opacity: 0, scale: 0.85, transformOrigin: "0 50%" });
    g.set([tb, ch, ml], { opacity: 0, y: "+=16" });
    g.set(qa(".a-ok"), { scale: 0 });
    g.set(qa(".a-new"), { height: 0, opacity: 0 });
    g.set([q(".a-done"), q(".a-sent"), q(".a-auto")], { opacity: 0 });
    g.set(q(".a-auto"), { y: "+=6" });
    Object.values(lines).forEach((l) => g.set(l, { opacity: 1 }));
    const ok = (i, t) => tl.to(nodes[i].querySelector(".a-ok"), { scale: 1, duration: 0.35, ease: "back.out(3)" }, t);
    const pulse = (i, t) => tl.fromTo(nodes[i], { scale: 1 }, { scale: 1.04, duration: 0.15, yoyo: true, repeat: 1, immediateRender: false }, t);
    /* 1. форма */
    tl.to(ph, { opacity: 1, y: 0, duration: 0.8, ease: "expo.out" }, 0.2);
    x.curShow(0.6);
    x.cur(x.pt(".a-in", 0.3, 0.5), 0.7, 0.6);
    x.click(1.3);
    x.type(".a-name", "Olena", 1.35, 0.5);
    x.cur(x.pt(".a-c1"), 2.0, 0.45);
    x.click(2.45);
    tl.to(q(".a-c1"), { backgroundColor: C.vio, color: "#fff", duration: 0.2 }, 2.5);
    x.cur(x.pt(".a-c2"), 2.6, 0.4);
    x.click(3.0);
    tl.to(q(".a-c2"), { backgroundColor: C.vio, color: "#fff", duration: 0.2 }, 3.05);
    x.cur(x.pt(".a-go"), 3.1, 0.45);
    x.click(3.55);
    x.press(q(".a-go"), 3.55);
    tl.to(q(".a-go"), { backgroundColor: C.mint, duration: 0.25 }, 3.65);
    tl.to(q(".a-go b"), { opacity: 0, duration: 0.15 }, 3.65);
    tl.to(q(".a-done"), { opacity: 1, duration: 0.2 }, 3.75);
    /* 2. сценарій */
    x.swap(0, 1, 4.0);
    x.curHide(4.1);
    tl.to(nodes, { opacity: 1, scale: 1, duration: 0.6, ease: "back.out(1.6)", stagger: 0.12 }, 4.2);
    x.draw([lines.in, lines.n12, lines.n23, lines.n34], 4.5, 0.6, 0.12);
    x.draw([lines.tb, lines.ch, lines.ml], 5.0, 0.6, 0.1);
    x.packet(pa.in, 5.4, 0.7, C.vio);
    pulse(0, 6.1); ok(0, 6.1);
    /* 3. таблиця */
    x.swap(1, 2, 6.6);
    tl.to(tb, { opacity: 1, y: "-=16", duration: 0.7, ease: "expo.out" }, 6.7);
    x.packet(pa.n12, 7.0, 0.4, C.vio);
    pulse(1, 7.4); ok(1, 7.4);
    x.packet(pa.tb, 7.45, 0.55, C.mint);
    tl.to(q(".a-new1"), { height: land ? 26 : 14, opacity: 1, duration: 0.45, ease: "expo.out" }, 8.0);
    tl.fromTo(q(".a-new1"), { backgroundColor: C.vio2 }, { backgroundColor: "rgba(255,255,255,0)", duration: 1.6, immediateRender: false }, 8.3);
    /* 4. сповіщення */
    x.swap(2, 3, 9.6);
    x.packet(pa.n23, 9.8, 0.4, C.mint);
    pulse(2, 10.2); ok(2, 10.2);
    tl.to(ch, { opacity: 1, y: "-=16", duration: 0.6, ease: "expo.out" }, 10.1);
    x.packet(pa.ch, 10.25, 0.45, C.sky);
    x.type(".a-bt", land ? "New request: Olena · morning · Tue" : "Olena · morning · Tue", 10.7, 0.7);
    x.packet(pa.n34, 11.0, 0.35, C.sky);
    pulse(3, 11.35); ok(3, 11.35);
    tl.to(ml, { opacity: 1, y: "-=16", duration: 0.6, ease: "expo.out" }, 11.3);
    x.packet(pa.ml, 11.4, 0.45, C.pink);
    tl.fromTo(q(".a-sent"), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(3)", immediateRender: false }, 11.9);
    /* 5. працює */
    x.swap(3, 4, 12.6);
    tl.to(q(".a-auto"), { opacity: 1, y: "-=6", duration: 0.5, ease: "expo.out" }, 12.8);
    [[13.0, C.sun, ".a-new2"], [13.7, C.sky, ".a-new3"]].forEach(([t, c, row]) => {
      x.packet(pa.in, t, 0.45, c, 10);
      x.packet(pa.n12, t + 0.45, 0.25, c, 10);
      x.packet(pa.tb, t + 0.7, 0.35, c, 10);
      tl.to(q(row), { height: land ? 26 : 14, opacity: 1, duration: 0.45, ease: "expo.out" }, t + 1.05);
      tl.fromTo(q(row), { backgroundColor: C.vio2 }, { backgroundColor: "rgba(255,255,255,0)", duration: 1.2, immediateRender: false }, t + 1.3);
      x.packet(pa.n23, t + 0.7, 0.25, c, 10);
      x.packet(pa.ch, t + 0.95, 0.3, c, 10);
      x.packet(pa.n34, t + 0.95, 0.25, c, 10);
      x.packet(pa.ml, t + 1.2, 0.3, c, 10);
    });
    /* розбирання */
    const D = 15.8;
    tl.to([...x.layer.children], { opacity: 0, y: "+=10", duration: 0.5, stagger: 0.03, ease: "power2.in" }, D);
    tl.to(Object.values(lines), { opacity: 0, duration: 0.4 }, D);
    x.swap(4, 0, D + 0.2);
    return { frames: [3.3, 6.2, 8.7, 12.3, 15.2], end: D + 1.2, still: 15.2 };
  },
};
