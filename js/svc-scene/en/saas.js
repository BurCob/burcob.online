/* Згенеровано tools/svc-scene-i18n/build.py з ../saas.js — не редагувати вручну. */
/* SaaS: сервіс онлайн-запису «слот» — ідея, кабінет, ролі, логіка запису, запуск для багатьох бізнесів. */
const C = { coral: "#ff5d73", coral2: "#ffe5e9", blue: "#3d6bff", blue2: "#e5ecff", lime: "#9fd23a", lime2: "#eef8d9", sun: "#ffd23f", sun2: "#fff6d1", vio: "#9b5cff", vio2: "#f1e8ff", ink: "#1c1b29" };
const P = (L) => L.id === "land"
  ? { w: { x: 36, y: 146, w: 470, h: 340 }, team: { x: 522, y: 160, w: 164 }, ph: { x: 530, y: 160, s: 1 }, toast: { x: 300, y: 500 }, pk: [[530, 320], [420, 320]],
      st: [[64, 196, -6], [262, 186, 4], [470, 204, -3], [150, 344, 3], [380, 352, -5]], sw: 150,
      tn: [[36, 196, 204, 270], [258, 196, 204, 270], [480, 196, 204, 270]] }
  : { w: { x: 12, y: 122, w: 376, h: 296 }, team: { x: 12, y: 432, w: 376 }, ph: { x: 262, y: 416, s: 0.6 }, toast: { x: 12, y: 440 }, pk: [[262, 470], [200, 470], [200, 380]],
      st: [[22, 150, -5], [206, 140, 4], [30, 286, 3], [210, 296, -4], [112, 430, 2]], sw: 164,
      tn: [[12, 132, 376, 130], [12, 276, 376, 130], [12, 420, 376, 130]] };
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const BL = [[0, 1, 2, "blue"], [1, 3, 1, "coral"], [2, 2, 2, "lime"], [4, 1, 1, "vio"], [4, 4, 2, "sun"], [0, 5, 1, "coral"], [2, 5, 1, "blue"]];

export const def = {
  id: "saas",
  stages: ["idea", "account", "roles", "logic", "launch"],
  lock: "saas products",
  aria: "Animation: from an idea we build a SaaS for online booking, with an account, roles, client booking and a launch for different businesses.",
  build(L, K) {
    const p = P(L), land = L.id === "land";
    const notes = [["online booking", C.sun], ["specialist account", C.coral2], ["client reminders", C.blue2], ["roles: owner and specialists", C.lime2], ["business subscription", C.vio2]];
    const blk = (d, r, h, c, cls = "") => '<i class="s-b ' + cls + '" style="grid-column:' + (d + 1) + ";grid-row:" + r + " / span " + h + ";background:" + C[c + "2"] + ";border-color:" + C[c] + '"></i>';
    const cal = (bl, extra = "") => '<div class="s-cal">' + DAYS.map((d) => '<span class="s-d">' + d + "</span>").join("") + '<div class="s-g">' + bl.map((b) => blk(...b)).join("") + extra + "</div></div>";
    const mate = (a, bg, n, r, rc, rb, cls = "") => '<div class="s-mt ' + cls + '">' + K.av(a, bg) + "<b>" + n + "</b>" + K.chip(r, rc, rb) + "</div>";
    const tenant = (i, n, kind, c, logo) => { const b = p.tn[i]; return K.box("sk-win s-tn s-tn" + i, b[0], b[1], b[2], b[3], '<div class="s-tnh"><i class="s-tl" style="background:' + C[c] + '">' + logo + "</i><div><b>" + n + "</b><small>" + kind + "</small></div>" + K.chip("active", "#3d6b0f", C.lime2) + "</div>" + cal(BL.slice(i, i + 4).map((x, j) => [x[0], x[1], x[2], [c, "blue", "lime", "vio"][j]]))); };
    return (
      notes.map(([t, c], i) => K.box("s-st s-st" + i, p.st[i][0], p.st[i][1], p.sw, null, "<span>" + t + "</span>", "background:" + c)).join("") +
      K.box("sk-win s-w", p.w.x, p.w.y, p.w.w, p.w.h, '<div class="sk-bar"><i></i><i></i><i></i><b>slot · account</b></div><div class="s-body">' +
        '<div class="s-sb"><div class="s-lg"><i></i>' + (land ? "<b>slot</b>" : "") + "</div>" + [["cal", "Schedule"], ["user", "Team"], ["bell", "Reminders"], ["gear", "Settings"]].map(([ic, t], n) => '<div class="s-mi' + (n ? "" : " on") + '">' + K.svg(ic) + (land ? "<span>" + t + "</span>" : "") + "</div>").join("") + "</div>" +
        '<div class="s-main"><div class="s-mh"><b class="sk-disp">“stache” barbershop</b>' + K.chip("week", C.blue, C.blue2) + "</div>" + cal(BL, blk(3, 4, 1, "coral", "s-newb")) + "</div>" +
        '<div class="s-su"><div class="s-suc"><i class="s-lg2"></i><b class="sk-disp">Create your space</b><span class="s-l">Business name</span><div class="s-in"><span class="s-ty"></span><i class="s-caret"></i></div><span class="sk-btn s-go" style="background:' + C.ink + '">Create</span></div></div></div>') +
      K.box("sk-card s-team", p.team.x, p.team.y, p.team.w, null, '<div class="s-tmh"><b>Team</b><span class="sk-btn s-inv" style="background:' + C.coral + '">+ Invite</span></div>' +
        mate("V", C.ink, "Vlad", "owner", "#fff", C.ink) + mate("N", C.vio, "Nika", "specialist", "#6a2fc9", C.vio2) + mate("A", C.blue, "Andrii", "specialist", "#2448c9", C.blue2, "s-mnew")) +
      K.box("sk-phone s-ph", p.ph.x, p.ph.y, null, null, '<div class="sk-scr s-scr"><div class="s-pn"><i class="s-tl" style="background:' + C.coral + '">s</i><b>stache</b></div><b class="s-pt sk-disp">Book online</b>' +
        '<span class="s-l">Service</span><div class="s-chips">' + K.chip("haircut", "#fff", C.ink) + K.chip("beard", C.ink, "#f1eff5") + '</div><span class="s-l">Thursday</span><div class="s-slots">' +
        ["10:00", "11:00", "13:00", "14:00", "15:00", "17:00"].map((t, i) => '<span class="s-sl' + (i === 3 ? " s-pick" : "") + (i === 1 ? " s-busy" : "") + '">' + t + "</span>").join("") + "</div>" +
        '<span class="sk-btn s-book"><b>Book</b><b class="s-done">' + K.svg("check", 3) + " saved</b></span></div>") +
      K.box("sk-toast s-toast s-t1", land ? p.toast.x : 40, land ? p.toast.y : 372, null, null, K.ic("send", "#fff", C.coral) + "<div>Invite sent<small>Andrii will get an email</small></div>") +
      K.box("sk-toast s-toast s-t2", p.toast.x, p.toast.y, null, null, K.ic("bell", C.ink, C.sun) + "<div>New booking<small>we’ll remind the client a day before</small></div>") +
      tenant(0, "stache", "barbershop", "coral", "s") + tenant(1, "gloss", "manicure", "vio", "g") + tenant(2, "hush", "massage", "blue", "h")
    );
  },
  timeline(x) {
    const { tl, g, q, qa, L } = x, p = P(L), land = x.land;
    const st = qa(".s-st"), w = q(".s-w"), team = q(".s-team"), ph = q(".s-ph"), tn = qa(".s-tn");
    g.set(st, { opacity: 0, scale: 0.6, rotation: 0 });
    g.set(w, { opacity: 0, y: 20 });
    g.set(qa(".s-sb > *, .s-mh, .s-cal .s-d"), { opacity: 0 });
    g.set(qa(".s-main .s-b"), { scale: 0, transformOrigin: "50% 0" });
    g.set([team, ...qa(".s-toast")], { opacity: 0, y: 12 });
    g.set(qa(".s-mt"), { opacity: 0, x: 10 });
    g.set(q(".s-mnew"), { height: 0, marginTop: -6, padding: 0 });
    g.set(ph, { opacity: 0, y: 30, scale: p.ph.s, transformOrigin: "0 0" });
    g.set(q(".s-done"), { opacity: 0 });
    g.set(tn, { opacity: 0, y: 24 });
    g.set(qa(".s-tn .s-b"), { scale: 0, transformOrigin: "50% 0" });
    /* 1. ідея */
    st.forEach((s, i) => tl.to(s, { opacity: 1, scale: 1, rotation: p.st[i][2], duration: 0.55, ease: "back.out(2)" }, 0.3 + i * 0.3));
    x.curShow(1.6, x.W * 0.8, x.H * 0.9);
    x.cur(x.pt(".s-st1"), 1.7, 0.6);
    x.click(2.35);
    tl.fromTo(q(".s-st1"), { scale: 1 }, { scale: 1.08, duration: 0.15, yoyo: true, repeat: 1, immediateRender: false }, 2.35);
    /* 2. кабінет */
    x.swap(0, 1, 3.0);
    const cx = p.w.x + p.w.w / 2, cy = p.w.y + p.w.h / 2;
    st.forEach((s, i) => tl.to(s, { x: cx - p.st[i][0] - p.sw / 2, y: cy - p.st[i][1] - 40, scale: 0.2, rotation: 0, opacity: 0, duration: 0.6, ease: "power3.in" }, 3.05 + i * 0.05));
    tl.to(w, { opacity: 1, y: 0, duration: 0.7, ease: "expo.out" }, 3.4);
    x.cur(x.pt(".s-in", 0.5), 3.7, 0.5);
    x.click(4.2);
    x.type(".s-ty", "“stache” barbershop", 4.25, 0.6);
    x.cur(x.pt(".s-go"), 4.9, 0.4);
    x.click(5.3);
    x.press(q(".s-go"), 5.3);
    tl.to(q(".s-su"), { autoAlpha: 0, duration: 0.3 }, 5.45);
    tl.to(qa(".s-sb > *, .s-mh, .s-cal .s-d"), { opacity: 1, duration: 0.3, stagger: 0.03 }, 5.5);
    tl.to(qa(".s-main .s-b:not(.s-newb)"), { scale: 1, duration: 0.4, stagger: 0.06, ease: "back.out(2)" }, 5.7);
    /* 3. ролі */
    x.swap(1, 2, 6.4);
    tl.to(team, { opacity: 1, y: 0, duration: 0.5, ease: "expo.out" }, 6.6);
    tl.to(qa(".s-mt:not(.s-mnew)"), { opacity: 1, x: 0, duration: 0.4, stagger: 0.12 }, 6.8);
    x.cur(x.pt(".s-inv"), 7.2, 0.5);
    x.click(7.75);
    x.press(q(".s-inv"), 7.75);
    tl.to(q(".s-mnew"), { height: 32, marginTop: 0, opacity: 1, x: 0, duration: 0.45, ease: "expo.out", clearProps: "padding" }, 7.95);
    tl.fromTo(q(".s-mnew"), { backgroundColor: C.blue2 }, { backgroundColor: "rgba(255,255,255,0)", duration: 1.2, immediateRender: false }, 8.3);
    tl.to(q(".s-t1"), { opacity: 1, y: 0, duration: 0.4, ease: "back.out(2)" }, 8.1);
    /* 4. логіка */
    x.swap(2, 3, 9.6);
    tl.to([team, q(".s-t1")], { opacity: 0, y: 10, duration: 0.3 }, 9.7);
    tl.to(ph, { opacity: 1, y: 0, duration: 0.7, ease: "expo.out" }, 9.9);
    x.cur(x.pt(".s-pick"), 10.3, 0.5);
    x.click(10.85);
    tl.to(q(".s-pick"), { backgroundColor: C.coral, color: "#fff", borderColor: C.coral, duration: 0.2 }, 10.9);
    x.cur(x.pt(".s-book"), 11.0, 0.4);
    x.click(11.4);
    x.press(q(".s-book"), 11.4);
    tl.to(q(".s-book"), { backgroundColor: C.lime, color: C.ink, duration: 0.2 }, 11.5);
    tl.to(q(".s-book > b"), { opacity: 0, duration: 0.15 }, 11.5);
    tl.to(q(".s-done"), { opacity: 1, duration: 0.2 }, 11.55);
    x.packet(p.pk, 11.6, 0.5, C.coral);
    tl.to(q(".s-newb"), { scale: 1, duration: 0.45, ease: "back.out(3)" }, 12.05);
    tl.to(q(".s-t2"), { opacity: 1, y: 0, duration: 0.4, ease: "back.out(2)" }, 12.2);
    x.curHide(12.3);
    /* 5. запуск */
    x.swap(3, 4, 12.8);
    tl.to([w, ph, q(".s-t2")], { opacity: 0, scale: (i) => (i === 1 ? p.ph.s * 0.9 : 0.92), duration: 0.45, ease: "power2.in" }, 12.9);
    tl.to(tn, { opacity: 1, y: 0, duration: 0.6, stagger: 0.2, ease: "expo.out" }, 13.3);
    tn.forEach((t, i) => tl.to(t.querySelectorAll(".s-b"), { scale: 1, duration: 0.4, stagger: 0.07, ease: "back.out(2)" }, 13.6 + i * 0.2));
    if (land) x.lock(13.8, 15.7);
    const D = 15.9;
    tl.to(tn, { opacity: 0, y: 10, duration: 0.45, stagger: 0.05, ease: "power2.in" }, D);
    x.swap(4, 0, D + 0.2);
    return { frames: [2.6, 6.1, 8.9, 12.6, 15.2], end: D + 1.1, still: 15.2 };
  },
};
