/* Згенеровано tools/svc-scene-i18n/build.py з ../integrations.js — не редагувати вручну. */
/* Інтеграції: магазин кераміки «глина» — сайт, оплата, доставка, чек і бот зв’язані між собою. */
const C = { plum: "#7b3fe4", plum2: "#efe7ff", sea: "#0fa3b1", sea2: "#d9f4f6", lemon: "#f7c948", lemon2: "#fff5d4", rose: "#f2668b", rose2: "#ffe5ec", mint: "#1fb487", mint2: "#dcf7ee", ink: "#22202b" };
const P = (L) => {
  if (L.id === "land") {
    const ty = [150, 236, 322, 408], hub = { x: 262, y: 252, s: 96 };
    return { ph: { x: 36, y: 150, s: 1 }, hub, tile: (i) => ({ x: 430, y: ty[i], w: 254, h: 70 }), rc: { x: 226, y: 382, w: 176, h: 104 },
      inp: [[186, 300], [hub.x, 300]], out: ty.map((y) => [[hub.x + hub.s, 300], [395, 300], [395, y + 35], [430, y + 35]]) };
  }
  const hub = { x: 252, y: 186, s: 88 }, hc = [296, 230];
  return { ph: { x: 12, y: 124, s: 0.74 }, hub, tile: (i) => ({ x: i % 2 ? 204 : 12, y: i < 2 ? 384 : 472, w: 184, h: 76 }), rc: { x: 140, y: 292, w: 248, h: 62 },
    inp: [[123, 230], [hub.x, 230]],
    out: [[[hc[0], 274], [hc[0], 368], [104, 368], [104, 384]], [[hc[0], 274], [hc[0], 384]], [[hc[0], 274], [hc[0], 368], [6, 368], [6, 510], [12, 510]], [[hc[0], 274], [hc[0], 368], [394, 368], [394, 510], [388, 510]]] };
};
const TILES = [["card", "Bank", "card payments", C.plum, C.plum2, "payment received"], ["truck", "Delivery service", "waybills", C.sea, C.sea2, "waybill created"], ["receipt", "Till", "fiscal receipts", "#9a7400", C.lemon2, "receipt issued"], ["bot", "Bot", "messenger", C.rose, C.rose2, "client notified"]];

export const def = {
  id: "integrations",
  stages: ["site", "payment", "delivery", "receipt", "bot"],
  lock: "integrations",
  aria: "Animation: an order from the site goes through payment on its own and creates a waybill, a receipt and a message to the client.",
  build(L, K) {
    const p = P(L), land = L.id === "land";
    const tile = (i) => { const [ic, n, s, fg, bg, ok] = TILES[i], b = p.tile(i);
      return K.box("i-tile i-t" + i, b.x, b.y, b.w, b.h, '<div class="i-th">' + K.ic(ic, fg, bg) + "<div><b>" + n + "</b><small>" + s + "</small></div></div>" +
        '<div class="i-ts"><span class="i-wait">waiting</span>' + K.chip(K.svg("check", 3) + ok, "#0e6b4c", C.mint2, "i-ok") + (i === 1 ? '<i class="i-bc"></i>' : "") + "</div>"); };
    return (
      K.box("sk-phone i-ph", p.ph.x, p.ph.y, null, null, '<div class="sk-scr i-scr">' +
        '<div class="i-s i-s0"><div class="i-pn"><i class="i-lg"></i><b class="sk-disp">clay</b>' + K.svg("cart") + '</div><div class="i-img"><i class="i-cup"></i><i class="i-cup b"></i></div>' +
        '<b class="i-pt">“Wave” mug</b>' + K.chip("manual work", C.plum, C.plum2) + '<span class="sk-btn i-buy" style="background:' + C.ink + '">Checkout</span></div>' +
        '<div class="i-s i-s1"><b class="i-pt sk-disp">Checkout</b><span class="i-l">Name</span><div class="i-in">Iryna</div><span class="i-l">Delivery</span><div class="i-in">' + K.svg("truck") + "to the branch</div>" +
        '<span class="i-l">Card</span><div class="i-in i-card">' + K.svg("card") + '<span class="i-cn"></span></div><span class="sk-btn i-pay"><b>Pay</b><b class="i-paid">' + K.svg("check", 3) + " paid</b></span></div>" +
        '<div class="i-s i-s2"><div class="i-chh">' + K.ic("bot", "#fff", C.rose, "i-bot") + "<b>clay · bot</b></div>" +
        '<div class="i-msg m0">Payment received, thank you!</div><div class="i-msg m1">Your parcel is on its way — the tracking number is in the email.</div><div class="i-msg m2">The receipt is in your inbox.</div></div></div>') +
      K.box("i-hub", p.hub.x, p.hub.y, p.hub.s, p.hub.s, '<i class="i-lg"></i><b class="sk-disp">clay</b><small>order</small>') +
      tile(0) + tile(1) + tile(2) + tile(3) +
      K.box("sk-card i-rc", p.rc.x, p.rc.y, p.rc.w, p.rc.h, '<div class="i-rcl"><b>Fiscal receipt</b><i class="sk-ln" style="width:90%"></i><i class="sk-ln" style="width:70%"></i><i class="sk-ln" style="width:80%"></i>' + K.chip("sent by email", "#0e6b4c", C.mint2, "i-rs") + '</div><span class="i-qr">' + K.svg("qr", 2) + "</span>")
    );
  },
  timeline(x) {
    const { tl, g, q, qa, L } = x, p = P(L);
    const lines = { in: x.path(x.K.pl(p.inp), "", "rgba(255,255,255,.6)"), out: p.out.map((pts) => x.path(x.K.pl(pts), "", "rgba(255,255,255,.6)")) };
    const ph = q(".i-ph"), hub = q(".i-hub"), tiles = qa(".i-tile"), sc = qa(".i-s");
    g.set(ph, { opacity: 0, y: 30, scale: p.ph.s, transformOrigin: "0 0" });
    g.set(hub, { opacity: 0, scale: 0.6 });
    g.set(tiles, { opacity: 0, x: 16 });
    g.set(sc.slice(1), { autoAlpha: 0 });
    g.set(qa(".i-ok, .i-paid"), { opacity: 0, scale: 0.7 });
    g.set(q(".i-bc"), { scaleX: 0, transformOrigin: "0 50%" });
    g.set(q(".i-rc"), { opacity: 0, y: 14, scale: 0.92 });
    g.set(qa(".i-rcl .sk-ln"), { scaleX: 0, transformOrigin: "0 50%" });
    g.set(qa(".i-qr, .i-rs"), { opacity: 0, scale: 0.6 });
    g.set(qa(".i-msg"), { opacity: 0, y: 10, scale: 0.9, transformOrigin: "0 100%" });
    const screen = (a, b, t) => { tl.to(sc[a], { autoAlpha: 0, duration: 0.2 }, t); tl.fromTo(sc[b], { autoAlpha: 0, x: 14 }, { autoAlpha: 1, x: 0, duration: 0.4, ease: "expo.out", immediateRender: false }, t + 0.15); };
    const done = (i, t) => { tl.to(tiles[i].querySelector(".i-wait"), { opacity: 0, duration: 0.15 }, t); tl.to(tiles[i].querySelector(".i-ok"), { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(3)" }, t + 0.05); tl.fromTo(tiles[i], { scale: 1 }, { scale: 1.04, duration: 0.15, yoyo: true, repeat: 1, immediateRender: false }, t); };
    const hubPulse = (t) => tl.fromTo(hub, { scale: 1 }, { scale: 1.08, duration: 0.15, yoyo: true, repeat: 1, immediateRender: false }, t);
    const rev = (pts) => pts.slice().reverse();
    /* 1. сайт */
    tl.to(ph, { opacity: 1, y: 0, duration: 0.8, ease: "expo.out" }, 0.2);
    x.curShow(0.7, x.W * 0.5, x.H * 0.85);
    x.cur(x.pt(".i-buy"), 0.9, 0.6);
    x.click(1.55);
    x.press(q(".i-buy"), 1.55);
    screen(0, 1, 1.75);
    tl.to(hub, { opacity: 1, scale: 1, duration: 0.6, ease: "back.out(1.8)" }, 1.9);
    tl.to(tiles, { opacity: 1, x: 0, duration: 0.5, stagger: 0.1, ease: "expo.out" }, 2.1);
    x.draw([lines.in, ...lines.out], 2.1, 0.6, 0.08);
    /* 2. оплата */
    x.swap(0, 1, 3.0);
    x.cur(x.pt(".i-card", 0.6), 3.0, 0.5);
    x.click(3.5);
    x.type(".i-cn", "•••• •••• ••••", 3.55, 0.6);
    x.cur(x.pt(".i-pay"), 4.2, 0.4);
    x.click(4.6);
    x.press(q(".i-pay"), 4.6);
    x.packet(p.inp, 4.7, 0.4, C.plum);
    hubPulse(5.1);
    x.packet(p.out[0], 5.1, 0.4, C.plum);
    done(0, 5.5);
    x.packet(rev(p.out[0]).concat(rev(p.inp).slice(1)), 5.6, 0.5, C.mint, 10);
    tl.to(q(".i-pay"), { backgroundColor: C.mint, duration: 0.2 }, 6.0);
    tl.to(q(".i-pay > b"), { opacity: 0, duration: 0.15 }, 6.0);
    tl.to(q(".i-paid"), { opacity: 1, scale: 1, duration: 0.3 }, 6.05);
    /* 3. доставка */
    x.swap(1, 2, 6.4);
    x.curHide(6.4);
    hubPulse(6.6);
    x.packet(p.out[1], 6.7, 0.45, C.sea);
    done(1, 7.15);
    tl.to(q(".i-bc"), { scaleX: 1, duration: 0.6, ease: "expo.out" }, 7.3);
    /* 4. чек */
    x.swap(2, 3, 9.4);
    hubPulse(9.6);
    x.packet(p.out[2], 9.7, 0.45, C.lemon);
    done(2, 10.15);
    tl.to(q(".i-rc"), { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "back.out(1.6)" }, 10.3);
    tl.to(qa(".i-rcl .sk-ln"), { scaleX: 1, duration: 0.4, stagger: 0.12, ease: "expo.out" }, 10.6);
    tl.to(q(".i-qr"), { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(2)" }, 11.0);
    tl.to(q(".i-rs"), { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(2)" }, 11.4);
    /* 5. бот */
    x.swap(3, 4, 12.4);
    hubPulse(12.6);
    x.packet(p.out[3], 12.7, 0.45, C.rose);
    done(3, 13.15);
    x.packet(rev(p.out[3]).concat(rev(p.inp).slice(1)), 13.25, 0.6, C.rose, 10);
    screen(1, 2, 13.85);
    tl.to(qa(".i-msg"), { opacity: 1, y: 0, scale: 1, duration: 0.4, stagger: 0.4, ease: "back.out(1.8)" }, 14.05);
    if (x.land) x.lock(13.4, 15.7);
    const D = 15.9;
    tl.to([...x.layer.children], { opacity: 0, y: "+=10", duration: 0.5, stagger: 0.03, ease: "power2.in" }, D);
    tl.to([lines.in, ...lines.out], { opacity: 0, duration: 0.4 }, D);
    x.swap(4, 0, D + 0.2);
    return { frames: [2.8, 6.3, 8.6, 12.0, 15.3], end: D + 1.1, still: 15.3 };
  },
};
