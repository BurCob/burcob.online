/* burcob · рушій живих сцен послуг (HTML + CSS + GSAP сайту).
   Сцена = опис { stages, aria, build(L) → HTML, timeline(ctx) → { frames, end } }.
   Кожен прохід петлі будується з нуля (DOM + таймлайн), тож кінець = початок без ручних resetів. */
export const LAY = {
  land: { id: "land", W: 720, H: 560, kick: { x: 38, y: 12 }, label: { x: 30, y: 14, size: 124 } },
  port: { id: "port", W: 400, H: 600, kick: { x: 28, y: 24 }, label: { x: 22, y: 30, size: 74 } },
};

const IC = {
  form: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M9 4v16"/>',
  send: '<path d="M21 3 3 10.5l7 2.5 2.5 7z"/><path d="M10 13l5-5"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
  truck: '<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  bot: '<rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4M9 12v1M15 12v1"/>',
  box: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  cart: '<path d="M3 4h2l2 11h11l2-8H6"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  db: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>',
  cup: '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h2a2 2 0 0 1 0 4h-2"/><path d="M8 3v2M12 3v2"/>',
  home: '<path d="M3 11 12 4l9 7v9H3z"/><path d="M9 20v-6h6v6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  pin: '<path d="M12 21s7-6.3 7-12a7 7 0 0 0-14 0c0 5.7 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/>',
  img: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 17-5-5-9 8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  qr: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM18 18h3v3h-3zM14 20h2M20 14v2"/>',
};
export const K = {
  svg: (n, w = 2) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[n] || "") + "</svg>",
  ic: (n, fg, bg, cls = "") => '<span class="sk-ic ' + cls + '" style="color:' + fg + ";background:" + bg + '">' + K.svg(n) + "</span>",
  av: (t, bg, cls = "") => '<span class="sk-av ' + cls + '" style="background:' + bg + '">' + t + "</span>",
  chip: (t, fg, bg, cls = "") => '<span class="sk-chip ' + cls + '" style="color:' + fg + ";background:" + bg + '">' + t + "</span>",
  box: (cls, x, y, w, h, inner = "", style = "") => '<div class="' + cls + '" style="left:' + x + "px;top:" + y + "px;" + (w != null ? "width:" + w + "px;" : "") + (h != null ? "height:" + h + "px;" : "") + style + '">' + inner + "</div>",
  pl: (pts) => "M" + pts.map((p) => p.join(" ")).join(" L"),
};

const CUR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 2l17 8.2-7.4 2.1L9.6 20z" fill="#fbf5ec" stroke="#0f3b39" stroke-width="1.6" stroke-linejoin="round"/></svg><span>' + (document.documentElement.lang === "en" ? "you" : "ти") + '</span>';

export function mountEngine(host, def, gsap) {
  const html = document.documentElement;
  const reduce = () => (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) || html.classList.contains("anim-off");
  let L = null, root = null, stg = null, k = 1, tl = null, ro = null, io = null, killed = false, visible = true, locked = false, extra = [];
  const api = { tl: null, frames: [], end: 0, destroy, seek, layout: () => L && L.id };
  const pick = () => (host.clientWidth < 520 ? LAY.port : LAY.land);

  function kill() { if (tl) tl.kill(); extra.forEach((t) => t.kill()); extra = []; }

  // v176: великий курсивний підпис етапу має влазити цілим словом (без обрізання): якщо найдовше слово
  // ширше за сцену — зменшуємо кегль підписів (міряємо в одиницях сцени, тобто незалежно від масштабу)
  function fitLabs() {
    const lw = root && root.querySelector(".svcs-labw");
    if (!lw) return;
    const size = L.label.size, avail = L.W - L.label.x * 2 - size * 0.08;
    lw.style.fontSize = size + "px";
    let m = 0;
    lw.querySelectorAll(".svcs-lab").forEach((el) => { m = Math.max(m, el.offsetWidth); });
    const fs = m > avail ? Math.floor((size * avail) / m) : size;
    lw.style.fontSize = fs + "px";
    lw.style.height = Math.round(fs * 1.3) + "px";
  }

  function build(play) {
    kill();
    L = pick();
    const { W, H } = L;
    host.innerHTML = "";
    root = document.createElement("div");
    root.className = "svcs is-" + L.id + " sk-" + def.id;
    root.setAttribute("role", "img");
    root.setAttribute("aria-label", def.aria);
    const labH = Math.round(L.label.size * 1.3);
    root.innerHTML =
      '<div class="svcs-stg" style="width:' + W + "px;height:" + H + 'px">' +
      '<div class="svcs-kickw" style="left:' + L.kick.x + "px;top:" + L.kick.y + "px;width:" + (W - L.kick.x * 2) + 'px">' + def.stages.map((s, i) => '<div class="svcs-kick">— ' + s + " / 0" + (i + 1) + "</div>").join("") + "</div>" +
      '<div class="svcs-labw" style="left:' + L.label.x + "px;top:" + L.label.y + "px;width:" + (W - L.label.x) + "px;height:" + labH + "px;font-size:" + L.label.size + 'px">' + def.stages.map((s) => '<div class="svcs-lab">' + s + ".</div>").join("") + "</div>" +
      '<svg class="sk-svg" viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '" aria-hidden="true"></svg>' +
      '<div class="sk-c">' + def.build(L, K) + "</div>" +
      '<div class="svcs-lock"><span>burcob</span><small>' + def.lock + "</small></div>" +
      '<div class="svcs-ring"></div><div class="svcs-cur">' + CUR + "</div></div>";
    host.appendChild(root);
    stg = root.querySelector(".svcs-stg");
    fit();
    fitLabs();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (root && root.isConnected) fitLabs(); });
    const q = (s) => root.querySelector(s), qa = (s) => [...root.querySelectorAll(s)];
    const labs = qa(".svcs-lab"), kicks = qa(".svcs-kick"), cur = q(".svcs-cur"), ring = q(".svcs-ring"), lock = q(".svcs-lock"), svg = q(".sk-svg"), layer = q(".sk-c");
    gsap.set(labs, { yPercent: 118 }); gsap.set(labs[0], { yPercent: 0 });
    gsap.set(kicks, { yPercent: 140 }); gsap.set(kicks[0], { yPercent: 0 });
    gsap.set(cur, { x: W - 30, y: H * 0.6, opacity: 0 });
    gsap.set(ring, { opacity: 0 });
    const lk = L.id === "land" ? { x: 40, y: 516 } : { x: 26, y: 556 };
    gsap.set(lock, { x: lk.x, y: lk.y, opacity: 0 });
    tl = gsap.timeline({ paused: true, onComplete: () => { if (!killed) build(true); } });
    const pos = (el, fx = 0.5, fy = 0.5) => {
      if (typeof el === "string") el = q(el);
      const r = el.getBoundingClientRect(), s = stg.getBoundingClientRect();
      return { x: (r.left + r.width * fx - s.left) / k, y: (r.top + r.height * fy - s.top) / k };
    };
    const ctx = {
      K, L, W, H, land: L.id === "land", g: gsap, tl, q, qa, svg, layer,
      swap(a, b, t) {
        tl.to(labs[a], { yPercent: -118, duration: 0.5, ease: "expo.in" }, t);
        tl.fromTo(labs[b], { yPercent: 118 }, { yPercent: 0, duration: 0.8, ease: "expo.out", immediateRender: false }, t + 0.28);
        tl.to(kicks[a], { yPercent: -140, duration: 0.4, ease: "expo.in" }, t);
        tl.fromTo(kicks[b], { yPercent: 140 }, { yPercent: 0, duration: 0.6, ease: "expo.out", immediateRender: false }, t + 0.3);
      },
      pt: (el, fx, fy) => () => pos(el, fx, fy),
      curShow(t, x, y) { if (x != null) tl.set(cur, { x, y }, t); tl.to(cur, { opacity: 1, duration: 0.25 }, t); },
      curHide(t) { tl.to(cur, { opacity: 0, duration: 0.25 }, t); },
      cur(target, t, d = 0.6, ease = "expo.inOut") {
        const f = typeof target === "function" ? target : () => target;
        tl.to(cur, { x: () => f().x, y: () => f().y, duration: d, ease }, t);
      },
      click(t, target) {
        const f = typeof target === "function" ? target : target ? () => target : () => ({ x: gsap.getProperty(cur, "x"), y: gsap.getProperty(cur, "y") });
        tl.call(() => { const p = f(); gsap.set(ring, { x: p.x, y: p.y }); }, null, t);
        tl.fromTo(cur, { scale: 1 }, { scale: 0.86, duration: 0.09, yoyo: true, repeat: 1, transformOrigin: "0 0", immediateRender: false }, t);
        tl.fromTo(ring, { scale: 0.3, opacity: 0.9 }, { scale: 1.3, opacity: 0, duration: 0.5, ease: "expo.out", immediateRender: false }, t);
      },
      press(el, t) { tl.to(el, { scale: 0.93, duration: 0.09, yoyo: true, repeat: 1, transformOrigin: "50% 50%" }, t); },
      type(el, text, t, d) {
        if (typeof el === "string") el = q(el);
        const o = { n: 0 };
        el.textContent = "";
        tl.to(o, { n: text.length, duration: d, ease: "none", onUpdate: () => { el.textContent = text.slice(0, Math.round(o.n)); } }, t);
      },
      draw(paths, t, d = 0.8, stagger = 0.1) {
        paths = typeof paths === "string" ? qa(paths) : [].concat(paths);
        paths.forEach((p) => { const len = p.getTotalLength(); gsap.set(p, { strokeDasharray: len + " " + len, strokeDashoffset: len }); });
        tl.to(paths, { strokeDashoffset: 0, duration: d, stagger, ease: "power2.inOut" }, t);
      },
      path(d, cls = "", stroke = "#ffffff") {
        const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
        p.setAttribute("d", d); p.setAttribute("class", "sk-line " + cls); p.setAttribute("stroke", stroke);
        svg.appendChild(p); return p;
      },
      packet(pts, t, d, color = "#ffc83d", size = 12) {
        const dot = document.createElement("i");
        dot.className = "sk-dot";
        dot.style.cssText = "width:" + size + "px;height:" + size + "px;margin:" + -size / 2 + "px 0 0 " + -size / 2 + "px;background:" + color;
        layer.appendChild(dot);
        gsap.set(dot, { x: pts[0][0], y: pts[0][1], opacity: 0, scale: 0.4 });
        tl.to(dot, { opacity: 1, scale: 1, duration: 0.15 }, t);
        tl.to(dot, { keyframes: pts.slice(1).map(([x, y]) => ({ x, y, duration: d / (pts.length - 1), ease: "none" })) }, t);
        tl.to(dot, { opacity: 0, scale: 0.4, duration: 0.15 }, t + d - 0.05);
        return dot;
      },
      lock(t, out) { tl.to(lock, { opacity: 1, duration: 0.6 }, t); if (out) tl.to(lock, { opacity: 0, duration: 0.3 }, out); },
      float(el, amp = 4, dur = 3) { if (typeof el === "string") el = q(el); extra.push(gsap.to(el, { y: "-=" + amp, duration: dur, ease: "sine.inOut", yoyo: true, repeat: -1 })); },
    };
    const res = def.timeline(ctx);
    tl.to({}, { duration: 0.05 }, res.end);
    api.tl = tl; api.frames = res.frames; api.end = res.end;
    if (reduce()) {
      root.classList.add("is-static");
      extra.forEach((t) => t.kill()); extra = [];
      tl.time(res.still != null ? res.still : res.frames[4], true).pause();
    } else if (play && visible && !locked) tl.play(0);
  }

  function fit() {
    k = host.clientWidth / L.W;
    stg.style.transform = "scale(" + k + ")";
    root.style.height = L.H * k + "px";
  }
  function seek(t) { locked = true; build(false); extra.forEach((x) => x.pause()); tl.time(t, false); }
  function destroy() { killed = true; kill(); ro && ro.disconnect(); io && io.disconnect(); host.innerHTML = ""; }

  build(true);
  let cw = host.clientWidth;
  ro = new ResizeObserver(() => {
    if (killed || !host.clientWidth) return;
    if (pick() !== L) { build(true); return; }
    if (host.clientWidth !== cw) { cw = host.clientWidth; fit(); }
  });
  ro.observe(host);
  io = new IntersectionObserver((es) => {
    es.forEach((e) => {
      visible = e.isIntersecting;
      if (reduce() || !tl || locked) return;
      visible ? tl.resume() : tl.pause();
      extra.forEach((x) => (visible ? x.resume() : x.pause()));
    });
  }, { threshold: 0.1 });
  io.observe(host);
  return api;
}
