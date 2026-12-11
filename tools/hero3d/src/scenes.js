// v14: поява тексту послуг і екрана «пиши нам» на скролі (GSAP ScrollTrigger + SplitText).
// Без JS, зі зниженим рухом або «анімація вимк.» — модуль не вантажиться / нічого не ховає: усе видно одразу.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);

const root = document.documentElement;
const off = () => root.classList.contains("anim-off");

function boot() {
  if (off()) return;
  const ctx = gsap.context(() => {});
  const splits = [];
  const blocks = [...document.querySelectorAll("[data-svc]")];
  ctx.add(() => {
    blocks.forEach((el) => {
      const head = el.querySelector("h3");
      const text = el.querySelector(".svc-text");
      const rest = [...el.querySelectorAll(".svc-num, .svc-tags, .svc-btn")];
      const art = el.querySelector("[data-svc-art]");
      const sh = SplitText.create(head, { type: "words", wordsClass: "svc-w" });
      const sp = SplitText.create(text, { type: "lines", linesClass: "svc-split-line", autoSplit: true,
        onSplit: (self) => {
          if (el._lt) el._lt.kill();
          gsap.set(self.lines, { opacity: 0, y: 16, filter: "blur(8px)" });
          el._lt = gsap.to(self.lines, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.9, ease: "power3.out", stagger: 0.09, delay: 0.2, paused: true });
          if (el._shown) el._lt.progress(1);
        } });
      splits.push(sh, sp);
      gsap.set(sh.words, { opacity: 0, y: 22, filter: "blur(10px)" });
      gsap.set(rest, { opacity: 0, y: 12 });
      gsap.set(art, { opacity: 0, scale: 0.94, filter: "blur(6px)" });
      ScrollTrigger.create({
        trigger: el, start: "top 62%", once: true,
        onEnter: () => {
          el._shown = true;
          gsap.to(sh.words, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.85, ease: "power3.out", stagger: 0.06 });
          if (el._lt) el._lt.play();
          gsap.to(rest, { opacity: 1, y: 0, duration: 0.7, ease: "power2.out", stagger: 0.08, delay: 0.45 });
          gsap.to(art, { opacity: 1, scale: 1, filter: "blur(0px)", duration: 1.2, ease: "power2.out" });
        }
      });
      // легкий паралакс картинки
      gsap.fromTo(art, { yPercent: 7 }, { yPercent: -7, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
    });
    const ask = document.querySelector("[data-ask-split]");
    if (ask) {
      const sa = SplitText.create(ask, { type: "words", wordsClass: "svc-w" });
      splits.push(sa);
      gsap.set(sa.words, { opacity: 0, y: 20, filter: "blur(10px)" });
      const down = document.querySelector("[data-ask-down]");
      if (down) gsap.set(down, { opacity: 0 });
      ScrollTrigger.create({
        trigger: ask, start: "top 70%", once: true,
        onEnter: () => {
          gsap.to(sa.words, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.9, ease: "power3.out", stagger: 0.05 });
          if (down) gsap.to(down, { opacity: 1, duration: 0.8, delay: 0.9 });
        }
      });
    }
  });
  // якщо анімацію вимкнули на ходу — повертаємо все як було
  document.addEventListener("burcob:anim-off", () => {
    ctx.revert();
    splits.forEach((s) => s.revert());
    ScrollTrigger.getAll().forEach((t) => { if (t.vars && t.vars.trigger && (t.vars.trigger.matches?.("[data-svc], [data-ask-split]"))) t.kill(); });
    blocks.forEach((el) => { if (el._lt) el._lt.kill(); });
  }, { once: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
}

boot();

// ---------- v14.2: hero — «болі»/рішення, місце для них праворуч від заголовка, стрілка, уламки фону ----------
// ---------- v14.3: hero — картки «болів» і рішень, розкидані по вільних зонах; стрілка; паперові орігамі-форми на фоні ----------
function heroExtras() {
  const hero = document.querySelector("[data-k3d]");
  if (!hero) return;
  const notes = hero.querySelector(".k3d-notes");
  const title = hero.querySelector(".k3d-title");
  const copy = hero.querySelector(".k3d-copy");
  const down = hero.querySelector("[data-k3d-down]");
  const shards = hero.querySelector(".k3d-shards");
  const anim = () => !off();

  // стрілка видима, поки hero на екрані
  if (down && "IntersectionObserver" in window) {
    new IntersectionObserver((es) => es.forEach((e) => down.classList.toggle("is-away", e.intersectionRatio < 0.35)), { threshold: [0, 0.35, 1] }).observe(hero);
  }

  // шар карток — прямо в секції hero (не в текстовому блоці)
  let layer = null;
  if (notes) {
    layer = document.createElement("div");
    layer.className = "k3d-cards";
    layer.setAttribute("aria-hidden", "true");
    hero.appendChild(layer);
    notes.hidden = true;
  }

  const rnd = (a, b) => a + Math.random() * (b - a);
  const hit = (a, b, pad) => a.l < b.r + pad && a.r > b.l - pad && a.t < b.b + pad && a.b > b.t - pad;
  const rectOf = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return null; return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
  const lineRects = (el) => {
    if (!el) return [];
    const rg = document.createRange(); rg.selectNodeContents(el);
    return [...rg.getClientRects()].filter((r) => r.width > 2 && r.height > 2).map((r) => ({ l: r.left, t: r.top, r: r.right, b: r.bottom }));
  };

  // wordmark: рамки самих літер (чорнило), а не рядковий бокс — над «urco» є вільне місце під картки
  let mctx = null;
  function wmInk(wm) {
    const cs = getComputedStyle(wm);
    const chars = [];
    const walk = (n) => { for (const c of n.childNodes) { if (c.nodeType === 3) { for (let i = 0; i < c.length; i++) { const r = document.createRange(); r.setStart(c, i); r.setEnd(c, i + 1); chars.push([c.data[i], r.getBoundingClientRect()]); } } else walk(c); } };
    walk(wm);
    if (!chars.length) return [];
    try {
      if (!mctx) mctx = document.createElement("canvas").getContext("2d");
      mctx.font = cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
      const fb = mctx.measureText("b").fontBoundingBoxAscent;
      if (!(fb > 0)) throw new Error("no metrics");
      const blur = 6;
      return chars.map(([ch, cr]) => {
        const q = mctx.measureText(ch);
        const base = cr.top + fb;
        const pen = cr.left;
        return { l: pen - q.actualBoundingBoxLeft - blur, t: base - q.actualBoundingBoxAscent - blur, r: pen + q.actualBoundingBoxRight + blur, b: base + q.actualBoundingBoxDescent + blur };
      });
    } catch (e) {
      const r = wm.getBoundingClientRect();
      return [{ l: r.left, t: r.top, r: r.right + r.height * 0.05, b: r.bottom }];
    }
  }

  function obstacles() {
    const hr = hero.getBoundingClientRect();
    const obs = [];
    // усе переводимо в координати hero (картки позиціонуються відносно нього)
    const add = (r, pad) => { if (r) obs.push({ l: r.l - hr.left, t: r.t - hr.top, r: r.r - hr.left, b: r.b - hr.top, pad }); };
    const addA = (a, pad) => { if (a) add({ l: a[0], t: a[1], r: a[2], b: a[3] }, pad); };
    lineRects(title).forEach((r) => add(r, 18));
    lineRects(hero.querySelector(".k3d-sub")).forEach((r) => add(r, 14));
    const tags = hero.querySelector(".k3d-tags");
    if (tags) lineRects(tags).forEach((r) => add(r, 12));
    add(rectOf(document.querySelector(".site-header, header")), 8);
    const wm = hero.querySelector(".k3d-bigtype");
    if (wm) {
      const ink = wmInk(wm);
      ink.forEach((r) => add(r, 12));
      // птах сидить на останній «b» і може стирчати праворуч від неї
      if (ink.length) { const last = ink[ink.length - 1]; add({ l: last.r, t: last.t, r: last.r + (last.b - last.t) * 0.35, b: last.b }, 8); }
    }
    add(rectOf(down && !down.classList.contains("is-away") ? down : null), 10);
    const hint = hero.querySelector(".k3d-hint, [data-k3d-hint]");
    add(rectOf(hint), 8);
    const live = document.documentElement.classList.contains("k3d-live") && window.__k3d && window.__k3d.heroBoxes;
    if (live) {
      const bx = window.__k3d.heroBoxes();
      addA(bx.bird, 16);
      addA(bx.cord, 8);
    } else {
      add(rectOf(hero.querySelector(".k3d-fallback")), 16);
    }
    return { hr, obs };
  }

  const pains = notes ? [...notes.querySelectorAll(".k3d-notes-q li")].map((l) => l.textContent.trim()) : [];
  const sols = notes ? [...notes.querySelectorAll(".k3d-notes-a li")].map((l) => l.textContent.trim()) : [];
  let cards = [];
  let mode = "";

  function build(kind) {
    layer.textContent = "";
    cards = [];
    const list = kind === "pain" ? pains : sols;
    list.forEach((txt, i) => {
      const c = document.createElement("div");
      c.className = "k3d-card k3d-card-" + kind;
      c.style.setProperty("--v", String(i % 3));
      const face = document.createElement("span");
      face.className = "k3d-card-face";
      if (kind === "sol") {
        const ck = document.createElement("span"); ck.className = "k3d-card-check"; face.appendChild(ck);
      } else {
        const mk = document.createElement("span"); mk.className = "k3d-card-mark"; mk.textContent = "!"; face.appendChild(mk);
      }
      const t = document.createElement("span"); t.className = "k3d-card-text"; t.textContent = txt; face.appendChild(t);
      c.appendChild(face);
      layer.appendChild(c);
      cards.push(c);
    });
  }

  function layout(reshuffle) {
    if (!layer) return;
    const { hr, obs } = obstacles();
    const mobile = hr.width < 981;
    const W = hr.width, H = hr.height;
    const maxN = mobile ? 3 : 5;
    const placed = [];
    const base = mobile ? 0.97 : 1.0;
    const hdr = document.querySelector(".site-header, header");
    const top0 = Math.max(0, hdr ? hdr.getBoundingClientRect().bottom - hr.top : 0) + 10;
    cards.forEach((c, i) => {
      if (i >= maxN) { c.style.display = "none"; return; }
      c.style.display = "";
      if (reshuffle || c._rot == null) {
        c._rot = rnd(mobile ? -6 : -9, mobile ? 6 : 9);
        c._base = mobile ? rnd(0.92, 1.02) : rnd(0.94, 1.1);
        c._p = null;
      }
      const tryScale = (sc, keep) => {
        c.style.setProperty("--rot", c._rot.toFixed(2) + "deg");
        c.style.setProperty("--sc", sc.toFixed(3));
        c.style.left = "0px"; c.style.top = "0px";
        const w = c.offsetWidth * sc, h = c.offsetHeight * sc;
        const an = Math.abs(c._rot) * Math.PI / 180;
        const bw = w * Math.cos(an) + h * Math.sin(an), bh = w * Math.sin(an) + h * Math.cos(an);
        const area = { l: 14, r: W - 14, t: top0, b: H - 12 };
        const ok = (x, y) => {
          const r = { l: x - bw / 2, t: y - bh / 2, r: x + bw / 2, b: y + bh / 2 };
          if (r.l < area.l || r.r > area.r || r.t < area.t || r.b > area.b) return null;
          if (obs.some((o) => hit(r, o, o.pad))) return null;
          if (placed.some((o) => hit(r, o, mobile ? 8 : 16))) return null;
          return r;
        };
        if (keep && c._p && c._psc === sc) {
          const r = ok(c._p.x, c._p.y);
          if (r) return { x: c._p.x, y: c._p.y, r };
        }
        // сітка кандидатів із випадковим зсувом — рівномірно по всьому hero
        const cand = [];
        const step = mobile ? 14 : 22;
        for (let x = area.l + bw / 2; x <= area.r - bw / 2; x += step) for (let y = area.t + bh / 2; y <= area.b - bh / 2; y += step) cand.push([x + rnd(-step / 2, step / 2), y + rnd(-step / 2, step / 2)]);
        for (let k = cand.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [cand[k], cand[j]] = [cand[j], cand[k]]; }
        // щоб картки не збивались купкою: серед підхожих беремо ту, що далі від уже поставлених (з випадковістю)
        let best = null, bestScore = -Infinity;
        let found = 0;
        for (const [x, y] of cand) {
          const r = ok(x, y);
          if (!r) continue;
          let dmin = 1e9;
          for (const o of placed) { const dx = (o.l + o.r) / 2 - x, dy = (o.t + o.b) / 2 - y; dmin = Math.min(dmin, Math.hypot(dx, dy)); }
          const score = (placed.length ? Math.min(dmin, 900) : 0) + rnd(0, 380);
          if (score > bestScore) { bestScore = score; best = { x, y, r }; }
          if (++found >= 40) break;
        }
        return best;
      };
      let chosen = null, sc = c._base;
      for (const f of [1, 0.9, 0.8, 0.72]) {
        chosen = tryScale(c._base * f, !reshuffle);
        if (chosen) { sc = c._base * f; break; }
      }
      if (!chosen) { c.style.display = "none"; return; }
      c._p = { x: chosen.x, y: chosen.y }; c._psc = sc;
      placed.push(chosen.r);
      c.style.left = (chosen.x - c.offsetWidth / 2).toFixed(1) + "px";
      c.style.top = (chosen.y - c.offsetHeight / 2).toFixed(1) + "px";
      if (!c._delay) c._delay = rnd(0.3, 1.9);
      c.style.setProperty("--d", c._delay.toFixed(2) + "s");
      c.style.setProperty("--dx", rnd(-40, 40).toFixed(0) + "px");
    });
    layer.classList.add("is-placed");
  }

  const wantMode = () => {
    if (!anim()) return "static";
    const live = document.documentElement.classList.contains("k3d-live");
    if (!live) return "static";
    return hero.classList.contains("is-solved") || hero.classList.contains("is-pulled") ? "sol" : "pain";
  };

  // v14.4: у живому режимі картки світяться по черзі — одна за раз, щоразу в іншому вільному місці
  const CYC = { first: 700, in: 1500, hold: 3400, out: 1300, gap: 450 };
  let cycT = 0, cycIdx = -1, cycCur = null, recent = [];
  const stopCycle = () => { clearTimeout(cycT); cycT = 0; };
  function hideAll() {
    cards.forEach((c) => { c.classList.remove("is-lit", "is-out"); c.style.display = "none"; });
    cycCur = null;
  }
  // місце для однієї картки: випадкове, подалі від нещодавніх місць
  function placeOne(c) {
    const { hr, obs } = obstacles();
    const mobile = hr.width < 981;
    const W = hr.width, H = hr.height;
    const hdr = document.querySelector(".site-header, header");
    const top0 = Math.max(0, hdr ? hdr.getBoundingClientRect().bottom - hr.top : 0) + 10;
    c.style.display = "";
    c._rot = rnd(mobile ? -6 : -9, mobile ? 6 : 9);
    c._base = mobile ? rnd(0.94, 1.02) : rnd(0.96, 1.1);
    for (const f of [1, 0.92, 0.84, 0.76]) {
      const sc = c._base * f;
      c.style.setProperty("--rot", c._rot.toFixed(2) + "deg");
      c.style.setProperty("--sc", sc.toFixed(3));
      c.style.left = "0px"; c.style.top = "0px";
      const w = c.offsetWidth * sc, h = c.offsetHeight * sc;
      const an = Math.abs(c._rot) * Math.PI / 180;
      const bw = w * Math.cos(an) + h * Math.sin(an), bh = w * Math.sin(an) + h * Math.cos(an);
      const area = { l: 14, r: W - 14, t: top0, b: H - 12 };
      const ok = (x, y) => {
        const r = { l: x - bw / 2, t: y - bh / 2, r: x + bw / 2, b: y + bh / 2 };
        if (r.l < area.l || r.r > area.r || r.t < area.t || r.b > area.b) return null;
        if (obs.some((o) => hit(r, o, o.pad))) return null;
        return r;
      };
      const cand = [];
      const step = mobile ? 12 : 20;
      for (let x = area.l + bw / 2; x <= area.r - bw / 2; x += step) for (let y = area.t + bh / 2; y <= area.b - bh / 2; y += step) cand.push([x + rnd(-step / 2, step / 2), y + rnd(-step / 2, step / 2)]);
      for (let k = cand.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [cand[k], cand[j]] = [cand[j], cand[k]]; }
      const good = [];
      for (const [x, y] of cand) { if (ok(x, y)) good.push([x, y]); if (good.length >= 80) break; }
      if (!good.length) continue;
      // «інше місце»: серед підхожих беремо те, що далі від попередніх (останні 3), з випадковістю
      let best = null, bs = -Infinity;
      for (const [x, y] of good) {
        let dmin = 1e9;
        for (const o of recent) dmin = Math.min(dmin, Math.hypot(o.x - x, o.y - y));
        const score = (recent.length ? Math.min(dmin, 700) : 0) + rnd(0, 260);
        if (score > bs) { bs = score; best = { x, y }; }
      }
      c._p = best; c._psc = sc;
      c.style.left = (best.x - c.offsetWidth / 2).toFixed(1) + "px";
      c.style.top = (best.y - c.offsetHeight / 2).toFixed(1) + "px";
      recent.push(best); if (recent.length > 3) recent.shift();
      return true;
    }
    c.style.display = "none";
    return false;
  }
  // чи поточне місце ще вільне (птах/шнурок рухаються під час вступу)
  function stillFree(c) {
    if (!c || !c._p) return true;
    const { obs } = obstacles();
    const r = c.getBoundingClientRect(); const hr = hero.getBoundingClientRect();
    const rr = { l: r.left - hr.left, t: r.top - hr.top, r: r.right - hr.left, b: r.bottom - hr.top };
    return !obs.some((o) => hit(rr, o, o.pad * 0.5));
  }
  function cycleStep() {
    if (!layer || mode === "static" || !cards.length) return;
    if (cycCur) { cycCur.classList.remove("is-lit"); cycCur.classList.add("is-out"); }
    const prev = cycCur;
    cycT = setTimeout(() => {
      if (prev) { prev.classList.remove("is-out"); prev.style.display = "none"; }
      let shown = false;
      for (let k = 0; k < cards.length && !shown; k++) {
        cycIdx = (cycIdx + 1) % cards.length;
        shown = placeOne(cards[cycIdx]);
      }
      cycCur = shown ? cards[cycIdx] : null;
      if (cycCur) { void cycCur.offsetWidth; cycCur.classList.add("is-lit"); }
      cycT = setTimeout(cycleStep, shown ? CYC.in + CYC.hold : 1200);
    }, prev ? CYC.out : 0);
  }
  function startCycle(delay) {
    stopCycle(); hideAll();
    layer.classList.add("is-placed", "is-cycle");
    cycT = setTimeout(cycleStep, delay);
  }
  // поки картка світиться, стежимо, щоб вона не опинилась на птаху/шнурку
  setInterval(() => {
    if (!cycCur || !cycCur.classList.contains("is-lit")) return;
    if (!stillFree(cycCur)) { if (placeOne(cycCur)) { cycCur.classList.remove("is-lit"); void cycCur.offsetWidth; cycCur.classList.add("is-lit"); } }
  }, 600);

  let tries = 0;
  function sync(reshuffle) {
    if (!layer) return;
    const m = wantMode();
    if (m !== mode) {
      const prev = mode;
      mode = m;
      stopCycle();
      build(m === "pain" ? "pain" : "sol");
      layer.dataset.mode = m;
      layer.classList.remove("is-swap", "is-cycle");
      cycIdx = -1; recent = [];
      if (m === "static") { cards.forEach((c) => c.classList.remove("is-lit", "is-out")); layout(true); }
      else startCycle(prev === "pain" && m === "sol" ? 500 : CYC.first);
    } else if (m === "static") layout(!!reshuffle);
    else if (cycCur && !stillFree(cycCur)) { if (!placeOne(cycCur)) cycCur.style.display = "none"; }
  }
  // птах і шнурок зʼявляються не одразу — кілька повторних перевірок на старті
  const settle = () => { tries = 0; const id = setInterval(() => { if (mode === "static") layout(false); else if (cycCur && cycCur.classList.contains("is-lit") && !stillFree(cycCur)) placeOne(cycCur); if (++tries > 8) clearInterval(id); }, 700); };
  sync(true);
  settle();
  let rt = 0;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { if (mode === "static") { cards.forEach((c) => { c._p = null; }); layout(true); } else if (cycCur) placeOne(cycCur); }, 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (mode === "static") { cards.forEach((c) => { c._p = null; }); layout(true); } else if (cycCur) placeOne(cycCur); });
  window.addEventListener("load", () => setTimeout(() => { if (mode === "static") layout(false); }, 400));
  new MutationObserver(() => sync(false)).observe(hero, { attributes: true, attributeFilter: ["class"] });
  new MutationObserver(() => { mode = ""; sync(true); }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  window.__k3dCards = { sync, layout, obstacles };

  // орігамі-форми: легкий зсув від миші з різною глибиною (лише там, де є курсор)
  if (shards && anim() && matchMedia("(pointer: fine)").matches) {
    let tx = 0, ty = 0, raf = 0;
    window.addEventListener("pointermove", (e) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 2;
      ty = (e.clientY / window.innerHeight - 0.5) * 2;
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; shards.style.setProperty("--mx", tx.toFixed(3)); shards.style.setProperty("--my", ty.toFixed(3)); });
    }, { passive: true });
  }
}
heroExtras();
