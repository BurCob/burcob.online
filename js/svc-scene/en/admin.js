/* Згенеровано tools/svc-scene-i18n/build.py з ../admin.js — не редагувати вручну. */
/* Адмінка: пекарня «булка» — структура, таблиці, редагування, зміна одразу на сайті. */
const C = { berry: "#e8486f", berry2: "#ffe3ea", butter: "#ffc94d", butter2: "#fff3d1", mint: "#22b07f", mint2: "#dbf5ea", ink: "#2a2233", sky: "#4a9dff" };
const P = (L) => L.id === "land"
  ? { w: { x: 36, y: 146, w: 452, h: 336 }, sb: 112, dr: 196, ph: { x: 530, y: 160, s: 1 }, toast: { x: 300, y: 498 }, pk: [[488, 314], [530, 314]] }
  : { w: { x: 12, y: 122, w: 376, h: 262 }, sb: 40, dr: 196, ph: { x: 262, y: 400, s: 0.62 }, toast: { x: 12, y: 412 }, pk: [[200, 384], [200, 470], [262, 470]] };
const TH = { kr: "linear-gradient(135deg,#ffcf6b,#e79a3c)", bg: "linear-gradient(135deg,#f7d9a0,#d9a35b)", sy: "linear-gradient(135deg,#ffd1dc,#e8486f)", ek: "linear-gradient(135deg,#ffe7a6,#8b5cf6)" };

export const def = {
  id: "admin",
  stages: ["structure", "tables", "editing", "on the site", "done"],
  lock: "admin panels",
  aria: "Animation: we build an admin panel for a bakery, edit a product, and it shows up on the site right away.",
  build(L, K) {
    const p = P(L), land = L.id === "land";
    const menu = [["box", "Products"], ["cart", "Orders"], ["user", "Customers"], ["gear", "Settings"]];
    const sw = (on, cls = "") => '<span class="b-sw ' + (on ? "on " : "") + cls + '"><i></i></span>';
    const row = (k, n, cat, on, cls) => '<div class="b-r ' + cls + '"><span class="b-nm"><i class="b-th" style="background:' + TH[k] + '"></i>' + n + "</span>" + (land ? "<span>" + K.chip(cat, "#5a4b2c", C.butter2) + "</span>" : "") + "<span>" + (on ? K.chip("on the site", "#0f6b4b", C.mint2, "b-st") : K.chip("draft", "#7a7287", "#f0edf3", "b-st")) + "</span><span>" + sw(on) + "</span></div>";
    const card = (k, n, cls = "") => '<div class="b-pc ' + cls + '"><i class="b-th" style="background:' + TH[k] + '"></i><b>' + n + "</b>" + K.chip("new", "#fff", C.berry, "b-new") + K.chip("sold out", "#7a7287", "#f0edf3", "b-out") + "</div>";
    return (
      K.box("sk-win b-w", p.w.x, p.w.y, p.w.w, p.w.h,
        '<div class="sk-bar"><i></i><i></i><i></i><b>bun · admin panel</b></div><div class="b-body">' +
        '<div class="b-sb" style="width:' + p.sb + 'px"><div class="b-lg"><i></i>' + (land ? "<b>bun</b>" : "") + "</div>" + menu.map(([i, t], n) => '<div class="b-mi b-mi' + n + '">' + K.svg(i) + (land ? "<span>" + t + "</span>" : "") + "</div>").join("") + "</div>" +
        '<div class="b-main"><div class="b-sk">' + [80, 100, 92, 100, 70, 100, 86].map((w) => '<i class="sk-ln" style="width:' + w + '%"></i>').join("") + "</div>" +
        '<div class="b-h"><b class="sk-disp">Products</b><span class="sk-btn" style="background:' + C.berry + '">+ Add</span></div>' +
        '<div class="b-r b-thd"><span>Name</span>' + (land ? "<span>Category</span>" : "") + "<span>Status</span><span>Site</span></div>" +
        row("kr", "Croissant", "pastry", 1, "b-r1") + row("bg", "Baguette", "bread", 1, "b-r2") + row("sy", "Cinnamon roll", "pastry", 0, "b-r3") + row("ek", "Eclair", "desserts", 1, "b-r4") +
        '<div class="b-dr" style="width:' + p.dr + 'px"><b class="b-drt">Editing</b><span class="b-l">Name</span><div class="b-in">Cinnamon roll<span class="b-ty"></span></div>' +
        '<span class="b-l">Photo</span><div class="b-img"><i class="b-th" style="background:' + TH.sy + '"></i><span>sinabon.jpg</span></div>' +
        '<div class="b-tg"><span>Show on the site</span>' + sw(0, "b-dsw") + '</div><span class="sk-btn b-save" style="background:' + C.ink + '">Save</span></div></div></div>') +
      K.box("sk-phone b-ph", p.ph.x, p.ph.y, null, null,
        '<div class="sk-scr b-scr"><div class="b-pn"><i class="b-lgi"></i><b class="sk-disp">bun</b>' + K.svg("cart") + '</div><div class="b-ht sk-disp">Fresh pastries every morning</div><div class="b-pl">' +
        card("sy", "Cinnamon roll with icing", "b-pnew") + card("kr", "Croissant") + card("bg", "Baguette") + card("ek", "Eclair", "b-pek") + "</div></div>") +
      K.box("sk-toast b-toast", p.toast.x, p.toast.y, null, null, K.ic("check", "#fff", C.mint) + "<div>Saved<small>changes are already live</small></div>")
    );
  },
  timeline(x) {
    const { tl, g, q, qa, L } = x, p = P(L), land = x.land;
    const w = q(".b-w"), ph = q(".b-ph"), dr = q(".b-dr"), rows = qa(".b-r:not(.b-thd)");
    g.set(w, { opacity: 0, y: 20 });
    g.set(qa(".b-mi, .b-lg"), { opacity: 0, x: -10 });
    g.set(qa(".b-sk .sk-ln"), { scaleX: 0, transformOrigin: "0 50%" });
    g.set([q(".b-h"), q(".b-thd"), ...rows], { opacity: 0, y: 8 });
    g.set(ph, { opacity: 0, y: 30, scale: p.ph.s, transformOrigin: "0 0" });
    g.set(dr, { xPercent: 106 });
    g.set(q(".b-toast"), { opacity: 0, y: 10 });
    g.set(q(".b-pnew"), { height: 0, opacity: 0, marginBottom: -5 });
    g.set(qa(".b-out, .b-new"), { opacity: 0, scale: 0.6 });
    const swOn = (el, t, on = true) => {
      tl.to(el, { backgroundColor: on ? C.mint : "#d9d4de", duration: 0.2 }, t);
      tl.to(el.querySelector("i"), { x: on ? 10 : 0, duration: 0.25, ease: "back.out(2)" }, t);
    };
    g.set(qa(".b-sw.on i"), { x: 10 });
    /* 1. структура */
    tl.to(w, { opacity: 1, y: 0, duration: 0.8, ease: "expo.out" }, 0.2);
    tl.to(qa(".b-lg, .b-mi"), { opacity: 1, x: 0, duration: 0.5, stagger: 0.12, ease: "expo.out" }, 0.6);
    tl.to(qa(".b-sk .sk-ln"), { scaleX: 1, duration: 0.7, stagger: 0.07, ease: "expo.out" }, 0.8);
    x.curShow(1.2, x.W * 0.55, x.H * 0.75);
    x.cur(x.pt(".b-mi0"), 1.4, 0.6);
    x.click(2.05);
    tl.to(q(".b-mi0"), { backgroundColor: C.berry, color: "#fff", duration: 0.25 }, 2.1);
    /* 2. таблиці */
    x.swap(0, 1, 3.0);
    tl.to(q(".b-sk"), { opacity: 0, duration: 0.3 }, 3.1);
    tl.to([q(".b-h"), q(".b-thd")], { opacity: 1, y: 0, duration: 0.5, stagger: 0.1, ease: "expo.out" }, 3.3);
    tl.to(rows, { opacity: 1, y: 0, duration: 0.5, stagger: 0.15, ease: "expo.out" }, 3.6);
    tl.to(ph, { opacity: 1, y: 0, duration: 0.8, ease: "expo.out" }, 4.0);
    x.cur(x.pt(".b-r3 .b-nm", 0.4), 4.9, 0.7);
    /* 3. редагування */
    x.swap(1, 2, 6.2);
    x.click(6.25);
    tl.to(q(".b-r3"), { backgroundColor: C.berry2, duration: 0.25 }, 6.3);
    tl.to(dr, { xPercent: 0, duration: 0.6, ease: "expo.out" }, 6.45);
    x.cur(x.pt(".b-in", 0.85), 7.0, 0.5);
    x.click(7.45);
    x.type(".b-ty", "\u00a0with icing", 7.5, 0.6);
    x.cur(x.pt(".b-dsw"), 8.1, 0.4);
    x.click(8.5);
    swOn(q(".b-dsw"), 8.55);
    x.cur(x.pt(".b-save"), 8.65, 0.35);
    x.click(9.0);
    x.press(q(".b-save"), 9.0);
    tl.to(q(".b-toast"), { opacity: 1, y: 0, duration: 0.4, ease: "back.out(2)" }, 9.1);
    tl.to(dr, { xPercent: 106, duration: 0.5, ease: "expo.in" }, 9.3);
    tl.call(() => { const n = q(".b-r3 .b-nm"); n.lastChild.textContent = land ? "Cinnamon roll with icing" : "Cinnamon roll"; const s = q(".b-r3 .b-st"); s.textContent = "on the site"; s.style.cssText = "color:#0f6b4b;background:" + C.mint2; }, null, 9.6);
    swOn(q(".b-r3 .b-sw"), 9.65);
    tl.to(q(".b-r3"), { backgroundColor: "rgba(255,255,255,0)", duration: 0.6 }, 9.8);
    /* 4. на сайті */
    x.swap(2, 3, 9.6);
    x.curHide(9.8);
    tl.fromTo(ph, { scale: p.ph.s }, { scale: p.ph.s * 1.03, duration: 0.2, yoyo: true, repeat: 1, immediateRender: false }, 10.95);
    x.packet(p.pk, 10.4, 0.6, C.berry);
    tl.to(q(".b-pnew"), { height: 40, opacity: 1, marginBottom: 0, duration: 0.5, ease: "expo.out" }, 11.0);
    tl.to(q(".b-pnew .b-new"), { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(3)" }, 11.4);
    tl.to(q(".b-toast"), { opacity: 0, duration: 0.3 }, 12.0);
    /* 5. готово */
    x.swap(3, 4, 12.6);
    x.curShow(12.7);
    x.cur(x.pt(".b-r4 .b-sw"), 12.75, 0.55);
    x.click(13.4);
    swOn(q(".b-r4 .b-sw"), 13.45, false);
    tl.call(() => { const s = q(".b-r4 .b-st"); s.textContent = "none"; s.style.cssText = "color:#7a7287;background:#f0edf3"; }, null, 13.5);
    x.packet(p.pk, 13.6, 0.5, C.butter);
    tl.to(q(".b-pek"), { opacity: 0.55, duration: 0.3 }, 14.1);
    tl.to(q(".b-pek .b-out"), { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(3)" }, 14.1);
    x.curHide(14.6);
    if (land) x.lock(13.0, 15.5);
    const D = 15.7;
    tl.to([...x.layer.children], { opacity: 0, y: "+=10", duration: 0.5, stagger: 0.04, ease: "power2.in" }, D);
    x.swap(4, 0, D + 0.2);
    return { frames: [2.5, 5.6, 8.9, 11.8, 14.9], end: D + 1.2, still: 14.9 };
  },
};
