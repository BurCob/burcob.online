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
