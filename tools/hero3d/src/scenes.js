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
  const shards = hero.querySelector(".k3d-clouds") || hero.querySelector(".k3d-shards");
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
    if (tags) lineRects(tags).forEach((r) => add(r, 6));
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

  function layout() {
    if (!layer) return;
    const hr = hero.getBoundingClientRect();
    const mobile = hr.width < 981;
    const maxN = mobile ? 3 : 5;
    const placed = [];
    let y = null;
    const g = slotGeom();
    cards.forEach((c, i) => {
      c.classList.remove("is-lit", "is-out");
      if (i >= maxN) { c.style.display = "none"; return; }
      const r = slotStack(c, y == null ? g.top : y, placed);
      if (!r) { c.style.display = "none"; return; }
      placed.push(r);
      y = r.b + (mobile ? 6 : 8);
    });
    layer.classList.add("is-placed");
    layer.classList.remove("is-cycle");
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
  // v14.5: слот під текстом hero (під мітками послуг), вирівняний по лівому краю текстової колонки
  function slotGeom() {
    const hr = hero.getBoundingClientRect();
    const tags = hero.querySelector(".k3d-tags") || hero.querySelector(".k3d-sub") || title;
    const tr = tags.getBoundingClientRect();
    const anchor = title.getBoundingClientRect();
    return { hr, left: anchor.left - hr.left, right: hr.width - Math.max(12, anchor.left - hr.left), top: tr.bottom - hr.top + (hr.width < 981 ? 12 : 7) };
  }
  // шукаємо для картки місце в слоті: спершу біля лівого краю, за потреби — правіше (якщо там шнурок), і менший шрифт, якщо тісно
  function slotPlace(c, y0, placedRects) {
    const { hr, obs } = obstacles();
    const g = slotGeom();
    const W = hr.width, H = hr.height;
    c.style.display = "";
    c.style.setProperty("--rot", "0deg");
    c.style.setProperty("--sc", "1");
    c.style.removeProperty("--fs");
    const top = y0 == null ? g.top : y0;
    for (const fs of [1, 0.92, 0.84, 0.76, 0.68]) {
      c.style.setProperty("--fs", fs.toFixed(2));
      c.style.left = "0px"; c.style.top = "0px";
      const w = c.offsetWidth, h = c.offsetHeight;
      const fits = (x, y) => {
        const r = { l: x, t: y, r: x + w, b: y + h };
        if (r.l < 10 || r.r > W - 10 || r.b > H - 8) return null;
        if (obs.some((o) => hit(r, o, o.pad))) return null;
        if (placedRects && placedRects.some((o) => hit(r, o, 8))) return null;
        return r;
      };
      // варіанти по вертикалі: основний рядок і трохи нижче, якщо там вільніше
      // спершу тримаємось лівого краю колонки й за потреби опускаємось нижче; правіше — лише якщо ліворуч ніяк
      for (let x = g.left; x + w <= Math.min(W - 10, g.left + Math.max(w, g.right - g.left)) && x <= g.left + (hr.width < 981 ? 170 : 260); x += 8) {
        for (const dy of [0, 4, 8, 12, 18, 24, 32, 40, 50, 60]) {
          const y = top + dy;
          const r = fits(x, y);
          if (r) {
            c.style.left = x.toFixed(1) + "px";
            c.style.top = y.toFixed(1) + "px";
            c._p = { x, y };
            return r;
          }
        }
      }
    }
    return null;
  }
  // статичний список: кожна наступна картка під попередньою, біля лівого краю слота
  function slotStack(c, y0, placedRects) {
    const { hr, obs } = obstacles();
    const g = slotGeom();
    const W = hr.width, H = hr.height;
    c.style.display = "";
    c.style.setProperty("--rot", "0deg");
    c.style.setProperty("--sc", "1");
    for (const fs of [1, 0.92, 0.84, 0.76, 0.68, 0.6]) {
      c.style.setProperty("--fs", fs.toFixed(2));
      c.style.left = "0px"; c.style.top = "0px";
      const w = c.offsetWidth, h = c.offsetHeight;
      for (let x = g.left; x + w <= Math.min(W - 10, g.left + Math.max(w, g.right - g.left)) && x <= g.left + (hr.width < 981 ? 170 : 260); x += 8) {
        for (const dy of [0, 6, 12, 20, 30]) {
          const y = y0 + dy;
          const r = { l: x, t: y, r: x + w, b: y + h };
          if (r.b > H - 8) break;
          if (obs.some((o) => hit(r, o, o.pad))) continue;
          if (placedRects.some((o) => hit(r, o, 6))) continue;
          c.style.left = x.toFixed(1) + "px";
          c.style.top = y.toFixed(1) + "px";
          return r;
        }
      }
    }
    return null;
  }
  function placeOne(c) {
    if (slotPlace(c, null, null)) return true;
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
