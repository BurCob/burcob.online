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
  const shards = hero.querySelector(".k3d-photo"); // v14.6: легкий паралакс фонового фото від миші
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

  let cordLane = null;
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
      if (bx.cord && hr.width < 981) cordLane = [bx.cord[0], bx.cord[2]];
      // на мобільному шнурок після скролу зникає — тримаємо його смугу зайнятою, щоб список не стрибав ліворуч
      if (!bx.cord && cordLane && hr.width < 981) addA([cordLane[0], 0, cordLane[1], hr.bottom], 8);
    } else {
      add(rectOf(hero.querySelector(".k3d-fallback")), 16);
    }
    return { hr, obs };
  }

  const pains = notes ? [...notes.querySelectorAll(".k3d-notes-q li")].map((l) => l.textContent.trim()) : [];
  const sols = notes ? [...notes.querySelectorAll(".k3d-notes-a li")].map((l) => l.textContent.trim()) : [];

  // v14.5: слот під текстом hero (під мітками послуг), вирівняний по лівому краю текстової колонки
  function slotGeom() {
    const hr = hero.getBoundingClientRect();
    const tags = hero.querySelector(".k3d-tags") || hero.querySelector(".k3d-sub") || title;
    const tr = tags.getBoundingClientRect();
    const anchor = title.getBoundingClientRect();
    return { hr, left: anchor.left - hr.left, right: hr.width - Math.max(12, anchor.left - hr.left), top: tr.bottom - hr.top + (hr.width < 981 ? 12 : 7) };
  }
  // v14.6: список у слоті під текстом hero — пункти з'являються по черзі й лишаються видимими
  const STEP = 620, FIRST = 800;
  let seqT = [], seqShown = 0, grid = null;
  const clearSeq = () => { seqT.forEach(clearTimeout); seqT = []; };

  function measureGrid(cols, fs, maxW) {
    grid.style.setProperty("--fs", fs.toFixed(2));
    grid.style.gridTemplateColumns = "repeat(" + cols + ", max-content)";
    grid.style.width = "max-content";
    const items = [...grid.children];
    items.forEach((c) => { c.style.display = ""; });
    // порядок по колонках зверху вниз: перша колонка — найвища
    const rows = Math.ceil(items.length / cols);
    items.forEach((c, i) => { c.style.gridColumn = String(Math.floor(i / rows) + 1); c.style.gridRow = String((i % rows) + 1); });
    return { w: grid.offsetWidth, h: grid.offsetHeight, rows };
  }

  function layoutList() {
    if (!layer || !grid) return;
    const { hr, obs } = obstacles();
    const g = slotGeom();
    const W = hr.width, H = hr.height;
    const mobile = W < 981;
    const items = [...grid.children];
    const n = items.length;
    const pad = 6;
    const free = (x, y, w, h) => {
      const r = { l: x, t: y, r: x + w, b: y + h };
      if (r.l < 8 || r.r > W - 8 || r.b > H - 6) return false;
      return !obs.some((o) => hit(r, o, Math.min(o.pad, 2)));
    };
    // розкладка k пунктів у cols колонок (по колонках зверху вниз); повертає розмір
    const arrange = (k, cols, fs) => {
      grid.style.setProperty("--fs", fs.toFixed(2));
      grid.style.gridTemplateColumns = "repeat(" + cols + ", max-content)";
      grid.style.width = "max-content";
      items.forEach((c, i) => { c.style.display = i < k ? "" : "none"; });
      const rows = Math.ceil(k / cols);
      items.forEach((c, i) => { if (i < k) { c.style.gridColumn = String(Math.floor(i / rows) + 1); c.style.gridRow = String((i % rows) + 1); } });
      return { w: grid.offsetWidth, h: grid.offsetHeight };
    };
    const colsFor = (k) => (mobile ? [1, 2] : [1, 2, 3, 5]).filter((c) => c <= k);
    const fss = mobile ? [1, 0.93, 0.86] : [1, 0.94, 0.88, 0.82];
    const dys = [0, 4, 8, 14, 20];
    const xLimit = mobile ? 200 : 420;
    // шукаємо місце: спершу біля лівого краю текстової колонки, потім правіше
    const find = (k, cols, fs, leftOnly) => {
      const m = arrange(k, cols, fs);
      const xMax = leftOnly ? g.left : Math.min(W - 8 - m.w, g.left + xLimit);
      for (let x = g.left; x <= xMax + 0.5; x += 6) {
        for (const dy of dys) {
          const y = g.top + dy;
          if (free(x, y, m.w, m.h)) return { x, y, cols, fs, k, w: m.w, h: m.h };
        }
      }
      return null;
    };
    let best = null;
    const scan = (k, fonts, leftOnly, multiRowOnly) => {
      for (const fs of fonts) {
        for (const cols of colsFor(k)) {
          if (multiRowOnly && cols >= k && k > 1) continue; // один рядок — не список
          const r = find(k, cols, fs, leftOnly);
          if (r) return r;
        }
      }
      return null;
    };
    const readable = fss.filter((f) => f >= 0.88);
    // 1) усі пункти читабельним шрифтом: спершу ліворуч, потім правіше (якщо заважає «b» напису чи шнурок)
    best = scan(n, readable, true, true) || scan(n, readable, false, true)
      // 2) те саме, меншим шрифтом
      || scan(n, fss, true, true) || scan(n, fss, false, true)
      // 3) одним рядком, якщо інакше ніяк
      || scan(n, fss, true, false) || scan(n, fss, false, false);
    // 4) слот надто низький — менше пунктів, без обрізання
    for (let k = n - 1; !best && k >= 2; k--) best = scan(k, fss, true, false) || scan(k, fss, false, false);
    if (!best) {
      // зовсім тісно: праворуч від лівої «b» напису, один компактний рядок; лишаємо стільки пунктів, скільки влазить без перекриття
      const fs = fss[fss.length - 1];
      const wm = hero.querySelector(".k3d-bigtype");
      const ink = wm ? wmInk(wm) : [];
      const bRight = ink.length ? ink[0].r - hr.left + 10 : g.left;
      const x0 = Math.max(g.left, bRight);
      for (let k = Math.min(n, 4); !best && k >= 1; k--) {
        const m = arrange(k, k, fs);
        for (let x = x0; x + m.w <= W - 8; x += 6) {
          if (free(x, g.top, m.w, m.h)) { best = { x, y: g.top, cols: k, fs, k, w: m.w, h: m.h }; break; }
        }
      }
      if (!best) { const m = arrange(1, 1, fs); best = { x: x0, y: g.top, cols: 1, fs, k: 1, w: m.w, h: m.h }; }
    }
    arrange(best.k, best.cols, best.fs);
    grid.style.left = best.x.toFixed(1) + "px";
    grid.style.top = best.y.toFixed(1) + "px";
    layer.classList.add("is-placed");
    layer.dataset.cols = String(best.cols);
    grid._box = best;
    // повторна розкладка могла показати пункти, які раніше були сховані — якщо їхня черга вже минула, показуємо
    if (mode === "static") showAll();
    else cards.forEach((c, i) => { if (i < seqShown) c.classList.add("is-in"); });
  }

  function build(kind) {
    layer.textContent = "";
    grid = document.createElement("div");
    grid.className = "k3d-list k3d-list-" + kind;
    const list = kind === "pain" ? pains : sols;
    cards = [];
    list.forEach((txt) => {
      const c = document.createElement("div");
      c.className = "k3d-li k3d-li-" + kind;
      const mk = document.createElement("span");
      mk.className = kind === "sol" ? "k3d-li-check" : "k3d-li-mark";
      if (kind !== "sol") mk.textContent = "!";
      const t = document.createElement("span"); t.className = "k3d-li-text"; t.textContent = txt;
      c.appendChild(mk); c.appendChild(t);
      grid.appendChild(c);
      cards.push(c);
    });
    layer.appendChild(grid);
  }

  const visibleItems = () => cards.filter((c) => c.style.display !== "none");
  function showAll() { visibleItems().forEach((c) => c.classList.add("is-in")); seqShown = cards.length; }
  function startSeq(delay) {
    clearSeq();
    const items = cards;
    seqShown = 0;
    items.forEach((c, i) => {
      seqT.push(setTimeout(() => { c.classList.add("is-in"); seqShown = i + 1; }, delay + i * STEP));
    });
  }

  const wantMode = () => {
    if (!anim()) return "static";
    const live = document.documentElement.classList.contains("k3d-live");
    if (!live) return "static";
    return hero.classList.contains("is-solved") || hero.classList.contains("is-pulled") ? "sol" : "pain";
  };

  let mode = "";
  let cards = [];
  function sync(relayout) {
    if (!layer) return;
    const m = wantMode();
    if (m !== mode) {
      const prev = mode;
      mode = m;
      clearSeq();
      const swap = prev === "pain" && m === "sol";
      const go = () => {
        build(m === "pain" ? "pain" : "sol");
        layer.dataset.mode = m;
        layer.classList.remove("is-swap");
        layoutList();
        if (m === "static") showAll();
        else startSeq(swap ? 350 : FIRST);
      };
      if (swap && grid) {
        // болі м'яко згасають, потім рішення з'являються по черзі
        layer.classList.add("is-swap");
        seqT.push(setTimeout(go, 450));
      } else go();
    } else if (relayout) layoutList();
  }
  // птах і шнурок зʼявляються не одразу — кілька повторних перевірок на старті
  let tries = 0;
  const settle = () => { tries = 0; const id = setInterval(() => { layoutList(); if (++tries > 6) clearInterval(id); }, 700); };
  sync(true);
  settle();
  let rt = 0;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => layoutList(), 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => layoutList());
  window.addEventListener("load", () => setTimeout(() => layoutList(), 400));
  new MutationObserver(() => sync(false)).observe(hero, { attributes: true, attributeFilter: ["class"] });
  new MutationObserver(() => { mode = ""; sync(true); }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  window.__k3dCards = { sync, layout: layoutList, obstacles };

  // орігамі-форми: легкий зсув від миші з різною глибиною (лише там, де є курсор)
  if (shards && anim() && matchMedia("(pointer: fine)").matches) {
    let tx = 0, ty = 0, raf = 0;
    window.addEventListener("pointermove", (e) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 2;
      ty = (e.clientY / window.innerHeight - 0.5) * 2;
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; shards.style.setProperty("--px", tx.toFixed(3)); shards.style.setProperty("--py", ty.toFixed(3)); });
    }, { passive: true });
  }
}
heroExtras();
