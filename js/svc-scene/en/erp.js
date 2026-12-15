/* Згенеровано tools/svc-scene-i18n/build.py з ../erp.js — не редагувати вручну. */
/* ERP: мережа кав’ярень «зерно» — процеси, склад, ролі, продажі, звіти в одній системі. */
const C = { ind: "#4f46e5", ind2: "#eceafe", lime: "#7cc43a", lime2: "#ecf8dc", cyan: "#14a9c0", cyan2: "#dcf5f9", sun: "#ffc83d", sun2: "#fff3cf", pink: "#ff5f9e", pink2: "#ffe4ef", navy: "#1d2340" };
const P = (L) => L.id === "land" ? { x: 36, y: 146, w: 648, h: 340 } : { x: 12, y: 122, w: 376, h: 446 };

export const def = {
  id: "erp",
  stages: ["processes", "stock", "roles", "sales", "reports"],
  lock: "erp systems",
  aria: "Animation: an ERP for a chain of coffee shops, with stock, roles, sales and reports linked in one system.",
  build(L, K) {
    const p = P(L), land = L.id === "land";
    const tabs = [["grid", "Processes"], ["box", "Stock"], ["user", "Staff"], ["cart", "Sales"], ["chart", "Reports"]];
    const node = (ic, fg, bg, t, s) => '<div class="e-nd">' + K.ic(ic, fg, bg) + "<b>" + t + "</b><small>" + s + "</small></div>";
    const cn = '<i class="e-cn"></i>';
    const stock = (n, ic, c, w, cls) => '<div class="e-st ' + cls + '">' + K.ic(ic, c, "#f4f2f8") + '<b>' + n + '</b><span class="e-bar"><i style="width:' + w + "%;background:" + c + '"></i></span>' + K.chip("ok", "#356b12", C.lime2, "e-ok") + "</div>";
    const sw = (on, cls = "") => '<span class="e-sw ' + (on ? "on " : "") + cls + '"><i></i></span>';
    const role = (a, bg, n, r, rc, rb, s, i) => '<div class="e-role e-role' + i + '"><div class="e-rh">' + K.av(a, bg) + "<div><b>" + n + "</b>" + K.chip(r, rc, rb) + "</div></div>" +
      ["Stock", "Till", "Reports"].map((t, j) => '<div class="e-pr"><span>' + t + "</span>" + sw(s[j], "e-sw" + i + j) + "</div>").join("") + "</div>";
    const tk = (n, t, cls) => '<div class="e-tk ' + cls + '">' + K.ic("cup", C.pink, C.pink2) + "<div><b>" + n + "</b><small>" + t + "</small></div>" + K.chip("sold", "#356b12", C.lime2) + "</div>";
    return K.box("sk-win e-w", p.x, p.y, p.w, p.h,
      '<div class="sk-bar"><i></i><i></i><i></i><b>bean · management system</b></div><div class="e-body">' +
      '<div class="e-sb"><div class="e-lg"><i></i>' + (land ? "<b>bean</b>" : "") + "</div>" + tabs.map(([i, t], n) => '<div class="e-tab e-tab' + n + '">' + K.svg(i) + (land ? "<span>" + t + "</span>" : "") + "</div>").join("") + "</div>" +
      '<div class="e-main">' +
      '<div class="e-p e-p0"><b class="e-h sk-disp">How it all moves</b><div class="e-flow">' + node("truck", C.ind, C.ind2, "Supplier", "purchase") + cn + node("box", C.cyan, C.cyan2, "Stock", "stock left") + cn + node("home", C.pink, C.pink2, "Coffee shops", "three locations") + cn + node("chart", "#3c7a12", C.lime2, "Reports", "for the owner") + "</div></div>" +
      '<div class="e-p e-p1"><b class="e-h sk-disp">Stock</b>' + stock("Arabica coffee", "cup", C.ind, 68, "e-s0") + stock("Milk", "box", C.cyan, 34, "e-s1") + stock("Cups", "box", C.pink, 76, "e-s2") + stock("Syrups", "box", C.sun, 28, "e-s3") +
      K.chip(K.svg("truck", 2) + "delivery received", "#fff", C.ind, "e-dl") + "</div>" +
      '<div class="e-p e-p2"><b class="e-h sk-disp">Staff and access</b><div class="e-roles">' + role("M", C.pink, "Marta", "barista", "#9b1d55", C.pink2, [0, 1, 0], 0) + role("D", C.ind, "Denys", "manager", "#3730a3", C.ind2, [1, 1, 0], 1) + role("O", C.cyan, "Olia", "accounting", "#0c6575", C.cyan2, [0, 0, 1], 2) + "</div></div>" +
      '<div class="e-p e-p3"><b class="e-h sk-disp">Sales today</b><div class="e-sale"><div class="e-tks">' + tk("Latte", "“Centre” location", "e-t2") + tk("Flat white", "“Podil” location", "e-t1") + tk("Cappuccino", "“Centre” location", "e-t0") + "</div>" +
      '<div class="e-mk"><span class="e-l">Milk in stock</span><span class="e-bar e-mbar"><i style="width:62%;background:' + C.cyan + '"></i></span>' +
      '<div class="e-al">' + K.ic("bell", "#7a5a00", C.sun2) + "<div><b>Running low on milk</b><small>supplier order created</small></div></div></div></div></div>" +
      '<div class="e-p e-p4"><b class="e-h sk-disp">Reports</b><div class="e-ch">' +
      '<div class="e-cc"><span class="e-l">Sales this week</span><div class="sk-bars e-bs">' + [[55, C.ind], [80, C.pink], [66, C.cyan], [92, C.sun], [72, C.lime]].map(([h, c]) => '<i style="height:' + h + "%;background:" + c + '"></i>').join("") + "</div></div>" +
      '<div class="e-cc"><span class="e-l">Visitors</span><svg class="e-ln" viewBox="0 0 160 110" preserveAspectRatio="xMidYMax meet"><path class="e-area" d="M0 98 L27 86 L53 90 L80 70 L107 76 L133 58 L160 62 L160 110 L0 110Z" fill="' + C.ind2 + '"/><path class="e-lp" d="M0 98 L27 86 L53 90 L80 70 L107 76 L133 58 L160 62" fill="none" stroke="' + C.ind + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></div>' +
      '<div class="e-cc"><span class="e-l">What sells</span><svg class="e-dn" viewBox="0 0 42 42"><circle cx="21" cy="21" r="15.9" fill="none" stroke="#f0edf5" stroke-width="7"/>' +
      [[C.pink, 45, 0], [C.ind, 30, 45], [C.sun, 25, 75]].map(([c, a, o]) => '<circle class="e-dc" cx="21" cy="21" r="15.9" fill="none" stroke="' + c + '" stroke-width="7" stroke-dasharray="' + a + " " + (100 - a) + '" stroke-dashoffset="' + (25 - o) + '"/>').join("") + "</svg></div>" +
      "</div></div></div></div>");
  },
  timeline(x) {
    const { tl, g, q, qa } = x;
    const w = q(".e-w"), tabs = qa(".e-tab"), panels = qa(".e-p");
    g.set(w, { opacity: 0, y: 20 });
    g.set(qa(".e-lg, .e-tab"), { opacity: 0, x: -8 });
    g.set(panels.slice(1), { autoAlpha: 0 });
    g.set(qa(".e-nd"), { opacity: 0, scale: 0.8 });
    g.set(qa(".e-cn"), { scaleX: 0, scaleY: 0 });
    g.set(qa(".e-st .e-bar i"), { scaleX: 0, transformOrigin: "0 50%" });
    g.set(qa(".e-ok, .e-dl, .e-al"), { opacity: 0, scale: 0.7 });
    g.set(qa(".e-role"), { opacity: 0, y: 12 });
    g.set(qa(".e-tk"), { height: 0, opacity: 0, marginBottom: -6 });
    g.set(qa(".e-bs i"), { scaleY: 0 });
    g.set(qa(".e-dc"), { opacity: 0, rotation: -30, transformOrigin: "50% 50%" });
    g.set(q(".e-area"), { opacity: 0 });
    g.set(qa(".e-sw.on i"), { x: 10 });
    const sw = (sel, on, t) => { const el = q(sel); tl.to(el, { backgroundColor: on ? C.lime : "#d9d4de", duration: 0.2 }, t); tl.to(el.querySelector("i"), { x: on ? 10 : 0, duration: 0.25, ease: "back.out(2)" }, t); };
    const go = (i, t) => {
      x.cur(x.pt(tabs[i]), t, 0.5);
      x.click(t + 0.5);
      tl.to(tabs[i - 1], { backgroundColor: "rgba(255,255,255,0)", color: "#aeb3cf", duration: 0.2 }, t + 0.55);
      tl.to(tabs[i], { backgroundColor: C.ind, color: "#fff", duration: 0.2 }, t + 0.55);
      tl.to(panels[i - 1], { autoAlpha: 0, duration: 0.2 }, t + 0.55);
      tl.fromTo(panels[i], { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: "expo.out", immediateRender: false }, t + 0.65);
      return t + 0.8;
    };
    /* 1. процеси */
    tl.to(w, { opacity: 1, y: 0, duration: 0.8, ease: "expo.out" }, 0.2);
    tl.to(qa(".e-lg, .e-tab"), { opacity: 1, x: 0, duration: 0.45, stagger: 0.08, ease: "expo.out" }, 0.5);
    tl.to(tabs[0], { backgroundColor: C.ind, color: "#fff", duration: 0.2 }, 0.9);
    const nds = qa(".e-nd"), cns = qa(".e-cn");
    nds.forEach((n, i) => {
      tl.to(n, { opacity: 1, scale: 1, duration: 0.45, ease: "back.out(2)" }, 1.0 + i * 0.4);
      if (cns[i]) tl.to(cns[i], { scaleX: 1, scaleY: 1, duration: 0.3, ease: "power2.out" }, 1.25 + i * 0.4);
    });
    x.curShow(2.4, x.W * 0.7, x.H * 0.85);
    /* 2. склад */
    x.swap(0, 1, 3.0);
    let t = go(1, 3.0);
    tl.to(qa(".e-st .e-bar i"), { scaleX: 1, duration: 0.8, stagger: 0.12, ease: "expo.out" }, t);
    tl.to(qa(".e-ok"), { opacity: 1, scale: 1, duration: 0.3, stagger: 0.12 }, t + 0.4);
    tl.call(() => { [".e-s1", ".e-s3"].forEach((s) => { const c = q(s + " .e-ok"); c.textContent = "low"; c.style.cssText = "color:#7a5a00;background:" + C.sun2; }); }, null, t + 0.5);
    tl.fromTo(q(".e-dl"), { opacity: 0, scale: 0.7, x: 40 }, { opacity: 1, scale: 1, x: 0, duration: 0.5, ease: "back.out(2)", immediateRender: false }, t + 1.3);
    tl.to(q(".e-s1 .e-bar i"), { width: "88%", duration: 0.7, ease: "expo.out" }, t + 1.8);
    tl.to(q(".e-s3 .e-bar i"), { width: "74%", duration: 0.7, ease: "expo.out" }, t + 1.95);
    tl.call(() => { [".e-s1", ".e-s3"].forEach((s) => { const c = q(s + " .e-ok"); c.textContent = "ok"; c.style.cssText = "color:#356b12;background:" + C.lime2; }); }, null, t + 2.2);
    /* 3. ролі */
    x.swap(1, 2, 6.2);
    t = go(2, 6.2);
    tl.to(qa(".e-role"), { opacity: 1, y: 0, duration: 0.5, stagger: 0.12, ease: "expo.out" }, t);
    x.cur(x.pt(".e-sw00"), t + 0.5, 0.45); x.click(t + 0.95); sw(".e-sw00", 1, t + 1.0);
    x.cur(x.pt(".e-sw12"), t + 1.15, 0.45); x.click(t + 1.6); sw(".e-sw12", 1, t + 1.65);
    x.cur(x.pt(".e-sw21"), t + 1.8, 0.45); x.click(t + 2.25); sw(".e-sw21", 1, t + 2.3);
    /* 4. продажі */
    x.swap(2, 3, 9.6);
    t = go(3, 9.6);
    x.curHide(t + 0.3);
    [".e-t0", ".e-t1", ".e-t2"].forEach((s, i) => {
      tl.to(q(s), { height: x.land ? 42 : 40, opacity: 1, marginBottom: 0, duration: 0.45, ease: "expo.out" }, t + 0.2 + i * 0.6);
      tl.fromTo(q(s), { backgroundColor: C.pink2 }, { backgroundColor: "#ffffff", duration: 0.9, immediateRender: false }, t + 0.5 + i * 0.6);
      tl.to(q(".e-mbar i"), { width: 62 - (i + 1) * 15 + "%", duration: 0.4, ease: "power2.out" }, t + 0.45 + i * 0.6);
    });
    tl.to(q(".e-mbar i"), { backgroundColor: C.sun, duration: 0.3 }, t + 1.7);
    tl.to(q(".e-al"), { opacity: 1, scale: 1, duration: 0.45, ease: "back.out(2)" }, t + 1.9);
    /* 5. звіти */
    x.swap(3, 4, 12.6);
    x.curShow(12.6);
    t = go(4, 12.6);
    tl.to(qa(".e-bs i"), { scaleY: 1, duration: 0.7, stagger: 0.08, ease: "expo.out" }, t);
    x.draw(q(".e-lp"), t + 0.3, 0.9);
    tl.to(q(".e-area"), { opacity: 1, duration: 0.6 }, t + 0.9);
    tl.to(qa(".e-dc"), { opacity: 1, rotation: 0, duration: 0.6, stagger: 0.15, ease: "expo.out" }, t + 0.5);
    x.curHide(t + 0.6);
    if (x.land) x.lock(13.6, 15.6);
    const D = 15.8;
    tl.to(w, { opacity: 0, y: 12, duration: 0.5, ease: "power2.in" }, D);
    x.swap(4, 0, D + 0.2);
    return { frames: [2.6, 5.8, 9.1, 12.3, 15.1], end: D + 1.1, still: 15.1 };
  },
};
