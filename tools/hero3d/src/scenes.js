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

  // куди ставити нотатки: праворуч від найдовшого рядка заголовка, але ліворуч від птаха й шнурка
  function placeNotes() {
    if (!notes || !title || !copy) return;
    if (window.innerWidth < 981) { copy.style.removeProperty("--notes-x"); notes.style.visibility = ""; if (anim()) notes.classList.add("is-cycling"); return; }
    const cr = copy.getBoundingClientRect();
    const rg = document.createRange();
    rg.selectNodeContents(title);
    let right = 0, top = Infinity, bot = -Infinity;
    for (const r of rg.getClientRects()) { if (r.width < 2) continue; right = Math.max(right, r.right); top = Math.min(top, r.top); bot = Math.max(bot, r.bottom); }
    const compRight = window.innerWidth - Math.max(0, (window.innerWidth - 1440) / 2);
    let limit = compRight - 24;
    // шнурок
    const cordX = window.__k3d && window.__k3d.cordX ? window.__k3d.cordX() : null;

    const x0 = Math.max(right + 36, cordX ? cordX + 34 : 0);
    const avail = limit - x0;
    const lis = [...notes.querySelectorAll("li")];
    lis.forEach((li) => { li.style.whiteSpace = "nowrap"; });
    const need = Math.max(...lis.map((li) => li.scrollWidth));
    if (avail < need + 4) lis.forEach((li) => { li.style.whiteSpace = "normal"; });
    if (avail < 150) { notes.style.visibility = "hidden"; return; }
    notes.style.visibility = "";
    notes.style.maxWidth = Math.round(avail) + "px";
    copy.style.setProperty("--notes-x", Math.round(x0 - cr.left - Math.max(0, (cr.width - 1440) / 2)) + "px");
    notes.style.top = Math.round(top - cr.top + 6) + "px";
    if (anim()) notes.classList.add("is-cycling");
  }
  placeNotes();
  window.addEventListener("resize", () => placeNotes());
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => setTimeout(placeNotes, 50));
  window.addEventListener("load", () => setTimeout(placeNotes, 300));
  setTimeout(placeNotes, 1500);
  // після зміни тексту (SplitText перебудовує рядки) — переміряти
  new MutationObserver(() => placeNotes()).observe(hero, { attributes: true, attributeFilter: ["class"] });

  // уламки: легкий зсув від миші (лише там, де є курсор)
  if (shards && anim() && matchMedia("(pointer: fine)").matches) {
    let tx = 0, ty = 0, raf = 0;
    window.addEventListener("pointermove", (e) => {
      tx = (e.clientX / window.innerWidth - 0.5) * 2;
      ty = (e.clientY / window.innerHeight - 0.5) * 2;
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; shards.style.setProperty("--mx", tx.toFixed(3)); shards.style.setProperty("--my", ty.toFixed(3)); });
    }, { passive: true });
  }
  document.addEventListener("burcob:anim-off", () => { if (notes) { notes.classList.remove("is-cycling"); notes.style.visibility = ""; } }, { once: true });
}
heroExtras();
