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
  // v15.5: на телефоні — лише transform/opacity (без blur-фільтрів і scrub-паралаксу), на десктопі — повний ефект
  const rich = matchMedia("(min-width: 761px) and (pointer: fine)").matches;
  const blur = (px) => (rich ? `blur(${px}px)` : "none");
  ctx.add(() => {
    blocks.forEach((el, n) => {
      const head = el.querySelector("h3");
      const text = el.querySelector(".svc-text");
      const rest = [...el.querySelectorAll(".svc-tags, .svc-int, .svc-btn")];
      const art = el.querySelector("[data-svc-art]");
      // v19: reveal-масштаб і паралакс — на всій «стопці» шарів (плита + деталі разом), а не лише на першій картинці
      const img = art && (art.querySelector(".svc-stack") || art.querySelector("img"));
      const sh = SplitText.create(head, { type: "words", wordsClass: "svc-w" });
      const sp = SplitText.create(text, { type: "lines", linesClass: "svc-split-line", autoSplit: true,
        onSplit: (self) => {
          if (el._lt) el._lt.kill();
          gsap.set(self.lines, { opacity: 0, y: 16, filter: blur(8) });
          el._lt = gsap.to(self.lines, { opacity: 1, y: 0, filter: blur(0), duration: 0.9, ease: "power3.out", stagger: 0.09, delay: 0.25, paused: true });
          if (el._shown) el._lt.progress(1);
        } });
      splits.push(sh, sp);
      gsap.set(sh.words, { opacity: 0, y: 22, filter: blur(10) });
      gsap.set(rest, { opacity: 0, y: 12 });
      // маска: панель розкривається з центру, картинка всередині «осідає» з легкого наближення
      gsap.set(art, { clipPath: "inset(14% 10% 14% 10% round 30px)", opacity: 0 });
      if (img) gsap.set(img, { scale: 1.16 });
      ScrollTrigger.create({
        trigger: el, start: rich ? "top 66%" : "top 78%", once: true,
        onEnter: () => {
          el._shown = true;
          gsap.to(art, { clipPath: "inset(0% 0% 0% 0% round 30px)", opacity: 1, duration: 1.15, ease: "expo.out", clearProps: "clipPath" });
          if (img) gsap.to(img, { scale: 1, duration: 1.6, ease: "expo.out" });
          gsap.to(sh.words, { opacity: 1, y: 0, filter: blur(0), duration: 0.85, ease: "power3.out", stagger: 0.06, delay: 0.1 });
          if (el._lt) el._lt.play();
          gsap.to(rest, { opacity: 1, y: 0, duration: 0.7, ease: "power2.out", stagger: 0.08, delay: 0.45 });
        }
      });
      if (rich) {
        if (img) gsap.fromTo(img, { yPercent: 4 }, { yPercent: -4, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
        // легкий 3D-нахил панелі під курсором
        const rx = gsap.quickTo(art, "rotationX", { duration: 0.6, ease: "power3.out" });
        const ry = gsap.quickTo(art, "rotationY", { duration: 0.6, ease: "power3.out" });
        gsap.set(art, { transformPerspective: 900 });
        art.addEventListener("pointermove", (e) => {
          const r = art.getBoundingClientRect();
          ry(((e.clientX - r.left) / r.width - 0.5) * 8);
          rx(-((e.clientY - r.top) / r.height - 0.5) * 6);
        });
        art.addEventListener("pointerleave", () => { rx(0); ry(0); });
      }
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
  const layers = svcLayers(rich);
  document.addEventListener("burcob:anim-off", () => {
    layers.kill();
    ctx.revert();
    splits.forEach((s) => s.revert());
    ScrollTrigger.getAll().forEach((t) => { if (t.vars && t.vars.trigger && (t.vars.trigger.matches?.("[data-svc], [data-ask-split]"))) t.kill(); });
    blocks.forEach((el) => { if (el._lt) el._lt.kill(); });
  }, { once: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
}

// ---------- v21: векторні сцени послуг (inline SVG) ----------
// «Автоматизація»: шестерні в зчепленні (кут = a0 + θ·k, k = −N1/Nі → правильні співвідношення і протилежні напрямки),
// стрічка конвеєра й ролики їдуть з тією ж «механікою», документи падають на стрічку, проходять сканер і лягають у стос,
// по стрічці-циклу біжить світлий відблиск (stroke-dashoffset). Спокій = кадр θ = 0 (як без JS).
function svgAutomation(svg) {
  const gears = [...svg.querySelectorAll("[data-gear]")].map((g) => ({ k: +g.dataset.k, a0: +g.dataset.a0, rots: [...g.querySelectorAll("[data-rot]")] }));
  const rolls = [...svg.querySelectorAll("[data-roll]")];
  const slats = svg.querySelector("#au-slats");
  const dg = svg.querySelector("#au-docs");
  const docs = dg ? [...dg.querySelectorAll("[data-doc]")] : [];
  const glint = svg.querySelector("#au-glint");
  const led = svg.querySelector("#au-led");
  const X0 = +dg.dataset.x0, X1 = +dg.dataset.x1, Y = +dg.dataset.y, SX = +dg.dataset.sx, SY = +dg.dataset.sy, GX = +dg.dataset.gx;
  const RUN = X1 - X0, FALL = 50, GAP = 95, CYC = GAP * docs.length, S0 = 50;
  const st = { speed: 0, th: 0, belt: 0 };
  const DEG = 60, V = 74;                       // °/с великої шестерні і px/с стрічки на повній швидкості
  const ease = (u) => 1 - (1 - u) * (1 - u);
  const render = () => {
    gears.forEach((g) => { const a = `rotate(${(g.a0 + st.th * g.k).toFixed(2)})`; g.rots.forEach((r) => r.setAttribute("transform", a)); });
    const ra = `rotate(${((st.belt / 10.5) * 57.2958).toFixed(1)})`;
    rolls.forEach((r) => r.setAttribute("transform", ra));
    if (slats) slats.style.strokeDashoffset = (-st.belt).toFixed(1);
    let lit = false;
    docs.forEach((d, i) => {
      const s = (((st.belt + S0 + i * GAP) % CYC) + CYC) % CYC;
      let x, y, o = 1, r = 0;
      if (s <= RUN) {
        x = X0 + s; y = Y;
        if (s < 26) { const u = s / 26; y = Y - 40 * (1 - ease(u)); o = u; }
        if (Math.abs(x - GX) < 16) lit = true;
      } else if (s <= RUN + FALL) {
        const u = (s - RUN) / FALL;
        x = X1 + (SX - X1) * u; y = Y + (SY - Y) * u * u - 16 * Math.sin(Math.PI * u); r = 9 * Math.sin(Math.PI * u);
        o = u > 0.82 ? 1 - (u - 0.82) / 0.18 : 1;
      } else { x = X0; y = Y - 40; o = 0; }
      d.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(1)})`);
      d.setAttribute("opacity", o.toFixed(2));
    });
    if (led) led.style.fill = lit ? "var(--sv-led-on)" : "";
  };
  let last = 0, ticking = false, on = false, glintT = null, spin = null;
  const tick = (time) => {
    const dt = Math.min(0.05, time - last); last = time;
    st.th += DEG * st.speed * dt; st.belt += V * st.speed * dt;
    render();
    if (!on && st.speed <= 0.001) { gsap.ticker.remove(tick); ticking = false; }
  };
  const L = glint ? glint.getTotalLength() : 0;
  return {
    start() {
      on = true;
      if (!ticking) { last = gsap.ticker.time; gsap.ticker.add(tick); ticking = true; }
      if (spin) spin.kill();
      // розгін із легким перекрутом і заспокоєнням до робочої швидкості
      spin = gsap.timeline().to(st, { speed: 1.35, duration: 1.1, ease: "power2.inOut" }).to(st, { speed: 1, duration: 1.4, ease: "power2.out" });
      if (glint && !glintT) {
        gsap.set(glint, { attr: { "stroke-dasharray": `110 ${L + 200}` }, strokeDashoffset: 110, opacity: 1 });
        glintT = gsap.to(glint, { strokeDashoffset: -L, duration: 2.6, ease: "power1.inOut", repeat: -1, repeatDelay: 0.5 });
      }
    },
    stop() {
      on = false;
      if (spin) spin.kill();
      spin = gsap.to(st, { speed: 0, duration: 1.5, ease: "power3.out" });
      if (glintT) { const t = glintT; glintT = null; gsap.to(glint, { opacity: 0, duration: 0.5, onComplete: () => t.kill() }); }
    },
    kill() {
      on = false; if (spin) spin.kill(); if (glintT) glintT.kill(); glintT = null;
      gsap.ticker.remove(tick); ticking = false;
      st.speed = 0; st.th = 0; st.belt = 0; render();
      if (glint) gsap.set(glint, { opacity: 0 });
    },
  };
}
// ---------- v23: решта векторних сцен — спільний механізм «вступ → спокійний цикл → повернення у спокій» ----------
// Вступ починається зі спокою (кадр без JS), коротко «розбирає» сцену і збирає її механічним рухом; далі — цикл.
// На стоп усе плавно повертається у спокій. Жодного масштабування деталей: лише зсув, поворот, складання по осі (scaleX/Y
// як згин паперу або ріст стовпчика/рядка), прорисовка ліній.
function tlScene(svg, build) {
  const q = (s) => svg.querySelector(s);
  const qa = (s) => [...svg.querySelectorAll(s)];
  const d = build(q, qa);
  const els = d.els.filter(Boolean);
  const dash = (d.dash || []).filter(Boolean);
  const da = (d.da || []).filter(Boolean);
  const hide = (d.hide || []).filter(Boolean);
  let tl = null, lp = null, back = null;
  const home = (dur) => {
    const v = { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, opacity: 1 };
    const tw = dur ? (t, p) => gsap.to(t, { ...p, duration: dur, ease: "power2.inOut", overwrite: "auto" }) : (t, p) => gsap.set(t, p);
    const all = [];
    if (els.length) all.push(tw(els, v));
    if (hide.length) all.push(tw(hide, { opacity: 0, x: 0, y: 0, rotation: 0 }));
    if (dash.length) all.push(tw(dash, { strokeDashoffset: 0, opacity: 1 }));
    da.forEach((e) => all.push(tw(e, { attr: { "stroke-dasharray": e.dataset.da } })));
    if (d.home) d.home(dur, tw);
    return all;
  };
  return {
    start() {
      if (back) { back.forEach((t) => t && t.kill && t.kill()); back = null; }
      if (tl || lp) return;
      tl = d.intro();
      tl.eventCallback("onComplete", () => { tl = null; lp = d.loop ? d.loop() : null; });
    },
    stop() {
      if (tl) { tl.kill(); tl = null; }
      if (lp) { lp.kill(); lp = null; }
      if (d.stop) d.stop();
      back = home(0.7);
    },
    kill() {
      if (tl) tl.kill(); if (lp) lp.kill(); tl = lp = null;
      if (d.stop) d.stop();
      home(0);
    },
  };
}

// «Сайти та верстка»: блоки складаються й розгортаються з паперу, гори збираються, курсор під'їжджає і клікає кнопку
function svgSites(svg) {
  return tlScene(svg, (q) => {
    const hero = q("#si-hero"), sun = q("#si-sun"), cur = q("#si-cur"), btn = q("#si-btn");
    const cards = [q("#si-c1"), q("#si-c2"), q("#si-c3")];
    const mts = [q("#si-m1"), q("#si-m2"), q("#si-m3")];
    gsap.set([hero, ...cards], { transformOrigin: "50% 0%" });
    const click = (tl, at) => tl.to(btn, { y: 5, duration: 0.09, ease: "power2.in" }, at).to(btn, { y: 0, duration: 0.45, ease: "back.out(3)" }, at + 0.09);
    return {
      els: [hero, sun, cur, btn, ...cards, ...mts],
      intro() {
        const tl = gsap.timeline();
        tl.to([...cards].reverse(), { scaleY: 0, duration: 0.3, ease: "power2.in", stagger: 0.04 }, 0)
          .to(hero, { scaleY: 0, duration: 0.34, ease: "power2.in" }, 0.06)
          .to(cur, { x: 150, y: 80, opacity: 0, duration: 0.3, ease: "power2.in" }, 0)
          .set(mts, { y: 150 }, 0.4).set(sun, { y: 110 }, 0.4)
          .to(hero, { scaleY: 1, duration: 0.85, ease: "expo.out" }, 0.45)
          .to(mts, { y: 0, duration: 0.9, ease: "back.out(1.25)", stagger: 0.13 }, 0.7)
          .to(sun, { y: 0, duration: 1.1, ease: "power3.out" }, 1.0)
          .to(cards, { scaleY: 1, duration: 0.7, ease: "back.out(1.6)", stagger: 0.11 }, 0.8)
          .to(cur, { x: 0, y: 0, opacity: 1, duration: 1.0, ease: "power3.inOut" }, 1.35);
        click(tl, 2.4);
        return tl;
      },
      loop() {
        const tl = gsap.timeline({ repeat: -1, repeatDelay: 1.4, delay: 0.8 });
        tl.to(cur, { x: -168, y: -76, duration: 1.1, ease: "power3.inOut" })
          .to(cards[1], { y: -6, duration: 0.35, ease: "power2.out" }, "-=0.25")
          .to(cards[1], { y: 0, duration: 0.5, ease: "power2.inOut" }, "+=0.5")
          .to(cur, { x: 0, y: 0, duration: 1.0, ease: "power3.inOut" }, "<");
        click(tl, tl.duration() + 0.05);
        return tl;
      },
    };
  });
}

// «Адмін-панелі»: рядки таблиці наповнюються, стовпчики ростуть, пиріг дорисовується, перемикач клацає, приходить конверт
function svgAdmin(svg) {
  return tlScene(svg, (q, qa) => {
    const rows = qa("[id^='ad-r']"), bars = qa("[id^='ad-bar']"), pie = qa("[id^='ad-p']"), mts = qa("[id^='ad-m']");
    const knob = q("#ad-knob"), ton = q("#ad-ton"), env = q("#ad-env");
    gsap.set(rows, { transformOrigin: "0% 50%" }); gsap.set(bars, { transformOrigin: "50% 100%" });
    const toggle = (tl, on, at) => tl.to(knob, { x: on ? 0 : -30, duration: 0.42, ease: "back.out(2.2)" }, at).to(ton, { opacity: on ? 1 : 0, duration: 0.3 }, at);
    return {
      els: [...rows, ...bars, ...mts, knob, env, ton], da: pie,
      intro() {
        const tl = gsap.timeline();
        tl.to(rows, { scaleX: 0, duration: 0.3, ease: "power2.in", stagger: 0.02 }, 0)
          .to(bars, { scaleY: 0, duration: 0.3, ease: "power2.in" }, 0)
          .to(mts, { y: 70, duration: 0.3, ease: "power2.in" }, 0)
          .to(env, { y: -24, opacity: 0, duration: 0.3 }, 0)
          .to(pie, { attr: { "stroke-dasharray": "0 1" }, duration: 0.3 }, 0);
        toggle(tl, false, 0);
        tl.to(rows, { scaleX: 1, duration: 0.8, ease: "expo.out", stagger: 0.09 }, 0.45)
          .to(bars, { scaleY: 1, duration: 0.85, ease: "back.out(1.7)", stagger: 0.13 }, 0.7)
          .to(mts, { y: 0, duration: 0.9, ease: "back.out(1.3)", stagger: 0.12 }, 0.8);
        pie.forEach((p, i) => tl.to(p, { attr: { "stroke-dasharray": p.dataset.da }, duration: 0.55, ease: "power2.inOut" }, 0.9 + i * 0.5));
        tl.to(env, { y: 0, opacity: 1, duration: 0.8, ease: "back.out(2)" }, 1.5);
        toggle(tl, true, 2.2);
        return tl;
      },
      loop() {
        const tl = gsap.timeline({ repeat: -1, repeatDelay: 1.2, delay: 1 });
        toggle(tl, false, 0);
        tl.to(bars, { scaleY: (i) => [0.55, 1.12, 0.78][i], duration: 0.8, ease: "power3.inOut", stagger: 0.08 }, 0.2)
          .to(rows[3], { scaleX: 0, duration: 0.35, ease: "power2.in" }, 0.3)
          .to(rows[3], { scaleX: 1, duration: 0.8, ease: "expo.out" }, 0.75)
          .to(env, { y: -8, duration: 0.35, ease: "power2.out", yoyo: true, repeat: 1 }, 0.9);
        toggle(tl, true, 1.6);
        tl.to(bars, { scaleY: 1, duration: 0.9, ease: "back.out(1.6)", stagger: 0.08 }, 1.7);
        return tl;
      },
    };
  });
}

// «Інтеграції»: орбіта й лінії малюються, штекер входить у гніздо, пакети біжать лініями, конверт вилітає, падає монета
function svgIntegrations(svg) {
  return tlScene(svg, (q) => {
    const orb = q("#in-orb"), orbe = q("#in-orbe"), l1 = q("#in-l1"), l2 = q("#in-l2"), plug = q("#in-plug"), h2 = q("#in-h2");
    const env = q("#in-env"), coin = q("#in-coin"), pk = [q("#in-pk1"), q("#in-pk2")];
    const along = (el, path, rev) => {
      const L = path.getTotalLength(); const o = { t: 0 };
      return gsap.to(o, { t: 1, duration: 1.3, ease: "power1.inOut", onUpdate: () => {
        const pt = path.getPointAtLength(L * (rev ? 1 - o.t : o.t));
        gsap.set(el, { x: pt.x, y: pt.y, opacity: Math.min(1, Math.min(o.t, 1 - o.t) * 8) });
      } });
    };
    return {
      els: [plug, h2, coin], dash: [orb, orbe, l1, l2], hide: [env, ...pk],
      intro() {
        const tl = gsap.timeline();
        tl.to([orb, orbe], { strokeDashoffset: 1, duration: 0.35, ease: "power2.in" }, 0)
          .to([l1, l2], { strokeDashoffset: 1, duration: 0.25 }, 0)
          .to(plug, { x: -34, duration: 0.35, ease: "power2.inOut" }, 0)
          .to(coin, { y: -70, opacity: 0, duration: 0.3, ease: "power2.in" }, 0)
          .to([orb, orbe], { strokeDashoffset: 0, duration: 1.4, ease: "power2.inOut" }, 0.4)
          .to(plug, { x: 0, duration: 0.55, ease: "back.out(2.4)" }, 1.0)
          .to(h2, { x: 4, duration: 0.08, yoyo: true, repeat: 1, ease: "power1.inOut" }, 1.22)
          .to([l1, l2], { strokeDashoffset: 0, duration: 0.8, ease: "power2.inOut", stagger: 0.15 }, 1.35)
          .to(coin, { y: 0, opacity: 1, duration: 0.7, ease: "bounce.out" }, 1.9);
        return tl;
      },
      loop() {
        const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.8 });
        tl.add(along(pk[0], l1, false), 0).add(along(pk[1], l2, true), 0.5)
          .set(env, { x: 0, y: 0, rotation: 0 }, 1.2)
          .to(env, { opacity: 1, duration: 0.2 }, 1.2)
          .to(env, { x: 70, y: -70, rotation: 14, duration: 1.2, ease: "power2.in" }, 1.2)
          .to(env, { opacity: 0, duration: 0.35 }, 2.05)
          .to(coin, { y: -70, opacity: 0, duration: 0.01 }, 1.9)
          .to(coin, { y: 0, opacity: 1, duration: 0.8, ease: "bounce.out" }, 2.0);
        return tl;
      },
    };
  });
}

// «ERP»: шухляда висувається (грані від глибини s), з неї виїжджає документ, графік дорисовується, стовпчики ростуть
function svgErp(svg) {
  return tlScene(svg, (q, qa) => {
    const DX = 54, DY = -36, Lk = Math.hypot(DX, DY), ux = -DX / Lk, uy = -DY / Lk;   // напрям «до глядача»
    // у розмітці шухляди йдуть знизу вгору (верхня — поверх нижніх фасадів), а індекси — зверху вниз за id
    const drawers = qa("[data-op]").sort((a, b) => a.id.localeCompare(b.id)).map((g) => {
      const [x, y, w, h] = g.dataset.op.split(" ").map(Number);
      return { g, x, y, w, h, s: 0, side: g.querySelector("[data-side]"), top: g.querySelector("[data-top]"), paper: g.querySelector("[data-paper]"), front: g.querySelector("[data-front]"), shadow: g.querySelector("[data-shadow]") };
    });
    const draw = (dr) => {
      const s = dr.s, ox = ux * s, oy = uy * s;
      const P = (pts) => "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L") + "Z";
      if (s < 0.5) { dr.side.setAttribute("d", "M0 0"); dr.top.setAttribute("d", "M0 0"); dr.paper.setAttribute("d", "M0 0"); dr.front.removeAttribute("transform"); if (dr.shadow) { dr.shadow.setAttribute("d", "M0 0"); dr.shadow.setAttribute("opacity", "0"); } return; }
      // тінь висунутої шухляди на фасад нижче: від нижнього краю фасаду вниз і назад до корпусу, сильніша з глибиною
      if (dr.shadow) {
        // силует низу шухляди (нижній край фасаду + нижнє ребро боку до корпусу) і смуга під ним
        const by = dr.y + dr.h + oy, sh = Math.min(22, s * 0.36);
        dr.shadow.setAttribute("d", P([[dr.x + ox, by], [dr.x + dr.w + ox, by], [dr.x + dr.w, dr.y + dr.h], [dr.x + dr.w, dr.y + dr.h + sh * 0.5], [dr.x + dr.w + ox, by + sh], [dr.x + ox, by + sh]]));
        dr.shadow.setAttribute("opacity", (0.85 * Math.min(1, s / 40)).toFixed(2));
      }
      dr.front.setAttribute("transform", `translate(${ox.toFixed(1)} ${oy.toFixed(1)})`);
      dr.side.setAttribute("d", P([[dr.x + dr.w + ox, dr.y + oy], [dr.x + dr.w, dr.y], [dr.x + dr.w, dr.y + dr.h], [dr.x + dr.w + ox, dr.y + dr.h + oy]]));
      dr.top.setAttribute("d", P([[dr.x + ox, dr.y + oy], [dr.x + dr.w + ox, dr.y + oy], [dr.x + dr.w, dr.y], [dr.x, dr.y]]));
      let pd = "";
      for (let k = 1; k < 4; k++) { const t = k / 4; pd += `M${(dr.x + 8 + ox * t).toFixed(1)} ${(dr.y + oy * t).toFixed(1)}H${(dr.x + dr.w - 8 + ox * t).toFixed(1)}`; }
      dr.paper.setAttribute("d", pd);
    };
    const pull = (tl, i, s, dur, at, ease) => tl.to(drawers[i], { s, duration: dur, ease: ease || "power3.out", onUpdate: () => draw(drawers[i]) }, at);
    const doc = q("#er-doc"), line = q("#er-line"), bars = qa("[id^='er-bar']"), pie = qa("[id^='er-p']");
    gsap.set(bars, { transformOrigin: "50% 100%" });
    return {
      els: [doc, ...bars], dash: [line], da: pie,
      home(dur) { drawers.forEach((dr) => { if (dur) gsap.to(dr, { s: 0, duration: dur, ease: "power2.inOut", onUpdate: () => draw(dr) }); else { dr.s = 0; draw(dr); } }); },
      stop() { drawers.forEach((dr) => gsap.killTweensOf(dr)); },
      intro() {
        const tl = gsap.timeline();
        tl.to(doc, { x: -150, y: -150, rotation: 6, opacity: 0, duration: 0.35, ease: "power2.in" }, 0)
          .to(bars, { scaleY: 0, duration: 0.2 }, 0).to(line, { strokeDashoffset: 1, duration: 0.2 }, 0)
          .to(pie, { attr: { "stroke-dasharray": "0 1" }, duration: 0.2 }, 0);
        pull(tl, 0, 62, 0.75, 0.35);
        tl.set(doc, { x: -186, y: -120, rotation: 6 }, 0.7)
          .to(doc, { opacity: 1, duration: 0.25 }, 0.85)
          .to(doc, { y: -185, duration: 0.6, ease: "power2.out" }, 0.85)
          .to(doc, { x: 0, y: 0, rotation: 0, duration: 1.0, ease: "power3.inOut" }, 1.4);
        pull(tl, 0, 0, 0.7, 1.7, "power2.inOut");
        tl.to(line, { strokeDashoffset: 0, duration: 0.9, ease: "power2.inOut" }, 2.25)
          .to(bars, { scaleY: 1, duration: 0.8, ease: "back.out(1.8)", stagger: 0.12 }, 2.35);
        pie.forEach((p, i) => tl.to(p, { attr: { "stroke-dasharray": p.dataset.da }, duration: 0.5, ease: "power2.inOut" }, 2.4 + i * 0.4));
        return tl;
      },
      loop() {
        const tl = gsap.timeline({ repeat: -1, repeatDelay: 1.4, delay: 1 });
        pull(tl, 1, 48, 0.8, 0);
        pull(tl, 1, 0, 0.7, 1.6, "power2.inOut");
        tl.to(bars, { scaleY: (i) => [0.6, 1.1, 0.8][i], duration: 0.7, ease: "power3.inOut", stagger: 0.08 }, 0.4)
          .to(line, { strokeDashoffset: 1, duration: 0.4, ease: "power2.in" }, 0.4)
          .to(line, { strokeDashoffset: 0, duration: 0.9, ease: "power2.inOut" }, 0.9)
          .to(bars, { scaleY: 1, duration: 0.8, ease: "back.out(1.7)", stagger: 0.08 }, 1.3);
        return tl;
      },
    };
  });
}

// «SaaS і безпека»: вікна складаються в стос, замок клацає, кристали повільно кружляють, рядки «друкуються»
function svgSaas(svg) {
  return tlScene(svg, (q, qa) => {
    const wins = [q("#sa-w1"), q("#sa-w2"), q("#sa-w3")], shk = q("#sa-shk"), lock = q("#sa-lock"), av = q("#sa-av");
    const ks = qa("[id^='sa-k']"), lines = qa("[id^='sa-t']");
    gsap.set(lines, { transformOrigin: "0% 50%" });
    let orbit = [];
    const click = (tl, at) => tl.to(shk, { y: -18, duration: 0.45, ease: "power2.out" }, at)
      .to(shk, { y: 0, duration: 0.22, ease: "power4.in" }, at + 0.85)
      .to(lock, { x: 3, duration: 0.06, yoyo: true, repeat: 3, ease: "power1.inOut" }, at + 1.07);
    return {
      els: [...wins, shk, lock, av, ...ks, ...lines],
      stop() { orbit.forEach((t) => t.kill()); orbit = []; },
      intro() {
        const tl = gsap.timeline();
        tl.to(wins[0], { x: -70, y: -30, opacity: 0, duration: 0.35, ease: "power2.in" }, 0)
          .to(wins[1], { y: -60, opacity: 0, duration: 0.35, ease: "power2.in" }, 0.03)
          .to(wins[2], { x: 80, y: 30, opacity: 0, duration: 0.35, ease: "power2.in" }, 0.06)
          .to(lines, { scaleX: 0, duration: 0.2 }, 0)
          .to(wins, { x: 0, y: 0, opacity: 1, duration: 0.9, ease: "expo.out", stagger: 0.16 }, 0.45)
          .to(lines, { scaleX: 1, duration: 0.5, ease: "power2.out", stagger: 0.12 }, 1.3)
          .to(av, { y: -10, duration: 0.3, ease: "power2.out", yoyo: true, repeat: 1 }, 1.0);
        click(tl, 1.1);
        // кристали кружляють: два незалежні синусоїдальні рухи → повільна еліптична орбіта
        orbit = ks.map((k, i) => gsap.timeline({ repeat: -1 })
          .to(k, { x: (i % 2 ? -1 : 1) * 12, duration: 1.6 + i * 0.2, ease: "sine.inOut", yoyo: true, repeat: 1 }, 0)
          .to(k, { y: -12 - (i % 3) * 3, rotation: (i % 2 ? -1 : 1) * 12, duration: 0.8 + i * 0.1, ease: "sine.inOut", yoyo: true, repeat: 3 }, 0));
        return tl;
      },
      loop() {
        const tl = gsap.timeline({ repeat: -1, repeatDelay: 1.2, delay: 1.2 });
        tl.to(lines, { scaleX: 0, duration: 0.3, ease: "power2.in", stagger: 0.05 }, 0)
          .to(lines, { scaleX: 1, duration: 0.55, ease: "power2.out", stagger: 0.15 }, 0.4);
        click(tl, 1.4);
        return tl;
      },
    };
  });
}
const SVG_SCENES = { automation: svgAutomation, sites: svgSites, admin: svgAdmin, integrations: svgIntegrations, erp: svgErp, saas: svgSaas };

// ---------- v20: шари ілюстрацій послуг ----------
// Основа — оригінальна картинка; у спокої видно лише її (деталі/тіні opacity 0, без transform) — піксель-у-піксель як файл.
// На старті деталі з'являються поверх точно на своєму місці й «піднімаються» до глядача: масштаб завжди більший за зсув,
// тож деталь накриває свій слід на основі (без латок). Глибина — м'яка тінь під деталлю, наближення «камери» й паралакс
// між основою та деталями; по паперу проходить світлий бірюзово-білий перелив (soft-light, без glow).
// Десктоп: hover / focus-visible картки. Тач: грає лише картка, найближча до центру екрана. Reduced motion / «анімація вимк.» — статика.
function svcLayers(rich) {
  const figs = [...document.querySelectorAll("[data-svc-layers], [data-svc-svg]")];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const none = { kill() {} };
  if (!figs.length || reduce || off()) return none;
  const clampN = (v, a, b) => Math.min(b, Math.max(a, v));
  const cards = figs.map((fig) => {
    const cam = fig.querySelector(".svc-cam");
    const base = fig.querySelector(".svc-base");
    const sheen = fig.querySelector(".svc-sheen");
    const ds = [...fig.querySelectorAll(".svc-d")].map((el, i) => {
      const frac = (parseFloat(el.style.width) || 10) / 100;
      const k = clampN(0.11 / frac, 0.35, 1);            // дрібні деталі — сильніший підйом
      const S = 1 + 0.28 * k;
      return { el, sh: fig.querySelector(`.svc-dsh[data-for="${el.dataset.n}"]`), S, lift: -(S - 1) * 38, rot: (i % 2 ? 1 : -1) * 2 * k, i };
    });
    if (ds.length) gsap.set(ds.map((d) => d.el), { transformOrigin: "50% 60%" }); // v179: векторні сцени без .svc-d — без «GSAP target not found»
    const mk = SVG_SCENES[fig.dataset.svcSvg];
    const scene = mk && fig.querySelector("svg") ? mk(fig.querySelector("svg")) : null;
    return { fig, cam, base, sheen, ds, scene, on: false, loops: [], card: fig.closest("[data-svc]") || fig };
  });
  const els = (c) => [c.cam, c.base, c.sheen, ...c.ds.flatMap((d) => [d.el, d.sh])].filter(Boolean);
  const start = (c) => {
    if (c.scene) return c.scene.start();
    gsap.killTweensOf(els(c));
    c.loops.forEach((t) => t.kill()); c.loops = [];
    gsap.to(c.cam, { scale: 1.045, duration: 1.3, ease: "expo.out", force3D: true });
    c.ds.forEach((d) => {
      const at = 0.06 + d.i * 0.09;
      gsap.set(d.el, { opacity: 1 });
      gsap.to(d.el, { scale: d.S, yPercent: d.lift, rotation: d.rot, duration: 1.05, delay: at, ease: "expo.out", force3D: true });
      if (d.sh) gsap.to(d.sh, { opacity: 1, yPercent: 5, scale: 1.05, duration: 1.05, delay: at, ease: "expo.out" });
      // «дихання» в повітрі, поки картка активна
      c.loops.push(gsap.to(d.el, { yPercent: d.lift - (d.S - 1) * 7, rotation: d.rot * 0.4, duration: 2.2, delay: at + 1.05, ease: "sine.inOut", yoyo: true, repeat: -1 }));
    });
    if (c.sheen) {
      const tl = gsap.timeline({ repeat: -1, repeatDelay: 2.4, delay: 0.15 });
      tl.set(c.sheen, { xPercent: -60, opacity: 0 })
        .to(c.sheen, { opacity: 1, duration: 0.35, ease: "power1.out" }, 0)
        .to(c.sheen, { xPercent: 60, duration: 1.7, ease: "power2.inOut" }, 0)
        .to(c.sheen, { opacity: 0, duration: 0.4, ease: "power1.in" }, 1.3);
      c.loops.push(tl);
    }
  };
  const stop = (c) => {
    if (c.scene) return c.scene.stop();
    c.loops.forEach((t) => t.kill()); c.loops = [];
    gsap.killTweensOf(els(c));
    gsap.to(c.cam, { scale: 1, xPercent: 0, yPercent: 0, duration: 0.9, ease: "power3.inOut", clearProps: "transform" });
    if (c.sheen) gsap.to(c.sheen, { opacity: 0, duration: 0.3 });
    c.ds.forEach((d) => {
      gsap.to(d.el, { scale: 1, xPercent: 0, yPercent: 0, rotation: 0, duration: 0.75, ease: "power3.inOut",
        onComplete: () => { gsap.set(d.el, { opacity: 0, clearProps: "transform" }); } });
      if (d.sh) gsap.to(d.sh, { opacity: 0, yPercent: 0, scale: 1, duration: 0.6, ease: "power2.inOut", clearProps: "transform" });
    });
  };
  const setOn = (c, on) => { if (c.on === on) return; c.on = on; (on ? start : stop)(c); };
  const offs = [];
  const listen = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); offs.push(() => el.removeEventListener(ev, fn, o)); };
  if (rich) {
    cards.forEach((c) => {
      listen(c.card, "pointerenter", () => setOn(c, true));
      listen(c.card, "pointerleave", () => { if (!c.card.matches(":focus-within")) setOn(c, false); });
      listen(c.card, "focusin", (e) => { if (e.target.matches(":focus-visible")) setOn(c, true); });
      listen(c.card, "focusout", () => { if (!c.card.matches(":hover")) setOn(c, false); });
      // паралакс під курсором: деталі зсуваються за курсором, тіні — навпаки (у межах, де деталь ще накриває свій слід)
      listen(c.fig, "pointermove", (e) => {
        if (!c.on) return;
        const r = c.fig.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        c.ds.forEach((d) => gsap.to(d.el, { xPercent: px * (d.S - 1) * 30, duration: 0.8, ease: "power3.out", overwrite: false }));
        c.ds.forEach((d) => d.sh && gsap.to(d.sh, { xPercent: -px * (d.S - 1) * 12, duration: 0.8, ease: "power3.out", overwrite: false }));
      });
    });
  } else {
    const vis = new Set();
    let raf = 0;
    const pick = () => {
      raf = 0;
      const mid = innerHeight / 2;
      let best = null, bd = 1e9;
      vis.forEach((c) => {
        const r = c.fig.getBoundingClientRect();
        if (r.bottom < innerHeight * 0.15 || r.top > innerHeight * 0.85) return;
        const d = Math.abs(r.top + r.height / 2 - mid);
        if (d < bd) { bd = d; best = c; }
      });
      if (best && bd > innerHeight * 0.32) best = null;
      cards.forEach((c) => setOn(c, c === best));
    };
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { const c = cards.find((x) => x.fig === e.target); if (e.isIntersecting) vis.add(c); else vis.delete(c); });
      if (!raf) raf = requestAnimationFrame(pick);
    }, { threshold: [0, 0.25, 0.5, 0.75, 1] });
    cards.forEach((c) => io.observe(c.fig));
    offs.push(() => io.disconnect());
    listen(window, "scroll", () => { if (!raf && vis.size) raf = requestAnimationFrame(pick); }, { passive: true });
  }
  return {
    kill() {
      offs.forEach((f) => f());
      cards.forEach((c) => { if (c.scene) c.scene.kill(); c.loops.forEach((t) => t.kill()); gsap.killTweensOf(els(c)); gsap.set(els(c), { clearProps: "transform,opacity" }); });
    },
  };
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
  const shards = hero.querySelector(".k3d-clouds"); // v14.7: паралакс хмаринок від миші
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
  // v20: текст hero з'являється з легким підйомом (CSS translateY 10px → 0). Список має рахуватися від ЛЕЖАЧОЇ позиції тексту,
  // а не від кадру анімації — інакше він стоїть на ~10 px нижче й «підстрибує» щойно підйом закінчується.
  const riseY = (el) => {
    let y = 0;
    for (let n = el; n && n !== hero.parentNode && n.nodeType === 1; n = n.parentNode) {
      const t = getComputedStyle(n).transform;
      if (t && t !== "none") { try { y += new DOMMatrix(t).m42; } catch (e) { /* ignore */ } }
    }
    return y;
  };
  const brect = (el) => {
    const r = el.getBoundingClientRect(); const dy = riseY(el);
    return { left: r.left, right: r.right, top: r.top - dy, bottom: r.bottom - dy, width: r.width, height: r.height };
  };
  const rectOf = (el) => { if (!el) return null; const r = brect(el); if (r.width < 1 || r.height < 1) return null; return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
  const lineRects = (el) => {
    if (!el) return [];
    const dy = riseY(el);
    const rg = document.createRange(); rg.selectNodeContents(el);
    return [...rg.getClientRects()].filter((r) => r.width > 2 && r.height > 2).map((r) => ({ l: r.left, t: r.top - dy, r: r.right, b: r.bottom - dy }));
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
    const add = (r, pad, kind) => { if (r) obs.push({ l: r.l - hr.left, t: r.t - hr.top, r: r.r - hr.left, b: r.b - hr.top, pad, kind: kind || "text" }); };
    const addA = (a, pad, kind) => { if (a) add({ l: a[0], t: a[1], r: a[2], b: a[3] }, pad, kind); };
    lineRects(title).forEach((r) => add(r, 18));
    lineRects(hero.querySelector(".k3d-sub")).forEach((r) => add(r, 14));
    const tags = hero.querySelector(".k3d-tags");
    if (tags) lineRects(tags).forEach((r) => add(r, 6));
    add(rectOf(document.querySelector(".site-header, header")), 8);
    const wm = hero.querySelector(".k3d-bigtype");
    if (wm) {
      const ink = wmInk(wm);
      ink.forEach((r) => add(r, 12, "obj"));
      // птах сидить на останній «b» і може стирчати праворуч від неї
      if (ink.length) { const last = ink[ink.length - 1]; add({ l: last.r, t: last.t, r: last.r + (last.b - last.t) * 0.35, b: last.b }, 8, "obj"); }
    }
    add(rectOf(down && !down.classList.contains("is-away") ? down : null), 10, "obj");
    const hint = hero.querySelector(".k3d-hint, [data-k3d-hint]");
    add(rectOf(hint), 8);
    const liveCls = document.documentElement.classList.contains("k3d-live");
    const live = liveCls && window.__k3d && window.__k3d.heroBoxes;
    if (liveCls && hr.width >= 981) {
      // v20: на широких екранах розкладка списку НЕ залежить від того, де зараз птах/шнурок (вони з'являються, летять і гойдаються):
      // птах враховується лише там, де СЯДЕ (передбачений бокс), а смуга шнурка резервується за якорем мотузки. Тому перший кадр = фінальна позиція.
      const cxk = live && window.__k3d.cordX && window.__k3d.cordX();
      if (live && window.__k3d.perchBox) addA(window.__k3d.perchBox(), 16, "obj");
      if (cxk > 0) obs.push({ l: cxk - 18 - hr.left, t: 0, r: cxk + 18 - hr.left, b: hr.height, pad: 0, kind: "lane" });
    } else if (live) {
      const bx = window.__k3d.heroBoxes();
      addA(bx.bird, 16, "obj");
      addA(bx.cord, 8);
      if (bx.cord && hr.width < 981) cordLane = [bx.cord[0], bx.cord[2]];
      // на мобільному шнурок після скролу зникає — тримаємо його смугу зайнятою, щоб список не стрибав ліворуч
      if (!bx.cord && cordLane && hr.width < 981) addA([cordLane[0], 0, cordLane[1], hr.bottom], 8);
    } else {
      add(rectOf(hero.querySelector(".k3d-fallback")), 16, "obj");
    }
    return { hr, obs };
  }

  const pains = notes ? [...notes.querySelectorAll(".k3d-notes-q li")].map((l) => l.textContent.trim()) : [];
  const sols = notes ? [...notes.querySelectorAll(".k3d-notes-a li")].map((l) => l.textContent.trim()) : [];

  // v14.5: слот під текстом hero (під мітками послуг), вирівняний по лівому краю текстової колонки
  function visTags() { const t = hero.querySelector(".k3d-tags"); return t && t.offsetParent ? t : null; }
  function slotGeom() {
    const hr = hero.getBoundingClientRect();
    const tags = visTags() || hero.querySelector(".k3d-sub") || title;
    const tr = brect(tags);
    const anchor = brect(title);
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

  // v16: список — у вільній зоні праворуч від заголовка (між шнурком і птахом), а не стиснутий під мітками ліворуч.
  // Зона = прямокутник праворуч від усіх текстових рядків і шнурка та вище за птаха/напис; якщо не вміщується — слот під текстом.
  function rightZone(hr) {
    if (hr.width < 981) return null;
    const { obs } = obstacles();
    const tr = brect(title);
    const top0 = tr.top - hr.top;
    // рамки самих блоків (h1, абзаци) ширші за текст — беремо лише рядки тексту
    const blocks = [title, hero.querySelector(".k3d-sub"), hero.querySelector(".k3d-tags")].filter(Boolean).map((el) => {
      const r = brect(el);
      return { l: r.left - hr.left, t: r.top - hr.top, r: r.right - hr.left, b: r.bottom - hr.top };
    });
    const isBlock = (o) => blocks.some((k) => Math.abs(o.l - k.l) < 2 && Math.abs(o.r - k.r) < 2 && Math.abs(o.t - k.t) < 2 && Math.abs(o.b - k.b) < 2);
    const edge = Math.max(0, (hr.width - 1440) / 2) + 40;
    const right = hr.width - edge;
    // v17: на 981–1023 px місця праворуч менше — дозволяємо вужчу зону (список трохи зменшується)
    const MINW = hr.width < 1024 ? 240 : 300;
    // 1) ліва межа за рядками тексту й шнурком (усе, що не птах/напис)
    let left = 0;
    obs.forEach((o) => { if (o.kind === "text" && !isBlock(o) && o.b > top0 && o.t < top0 + 260 && o.r < hr.width * 0.92) left = Math.max(left, o.r + o.pad); });
    left += 36;
    obs.forEach((o) => { if (o.kind === "lane") left = Math.max(left, o.r + 22); });
    // 2а) варіант «над птахом»: низ зони — верх птаха/напису/постера, що стоять під нею (праворуч від лівого краю зони)
    let bottomA = hr.height - 12;
    obs.forEach((o) => { if (o.kind === "obj" && o.r + o.pad > left - 8 && o.l < right && o.t > top0) bottomA = Math.min(bottomA, o.t - 14); });
    let leftA = left;
    obs.forEach((o) => { if (!isBlock(o) && o.b > top0 && o.t < bottomA && o.r < hr.width * 0.92 && o.kind !== "obj") leftA = Math.max(leftA, o.r + o.pad); });
    const A = bottomA > top0 + 110 && right - leftA >= MINW ? { left: leftA, top: top0 + 2, w: right - leftA, h: bottomA - top0 - 2 } : null;
    // 2б) варіант «праворуч від птаха»: коли напис із птахом закінчується лівіше — список стає поруч із ними на повну висоту
    let leftB = left;
    obs.forEach((o) => { if (o.kind === "obj" && o.t > top0 - 40 && o.l < right && o.r < hr.width * 0.8) leftB = Math.max(leftB, o.r + o.pad + 28); });
    const bottomB = hr.height - 12;
    const B = right - leftB >= MINW && bottomB > top0 + 110 ? { left: leftB, top: top0 + 2, w: right - leftB, h: bottomB - top0 - 2 } : null;
    const sc = (z) => (z ? Math.min(z.h, 190) * Math.min(z.w, 360) : 0);
    if (A && A.h >= 175 && A.w >= MINW) return A;
    return sc(B) > sc(A) ? B : A;
  }

  // v16.1: стрілка «гортай» — по центру напису «burcob» (а не екрана): беремо реальні межі літер
  function syncDown() {
    const wm = hero.querySelector(".k3d-bigtype");
    if (!wm) return;
    const ink = wmInk(wm);
    if (!ink.length) return;
    const hr = hero.getBoundingClientRect();
    const l = Math.min(...ink.map((r) => r.l)) + 6, r = Math.max(...ink.map((q) => q.r)) - 6;
    const cx = (l + r) / 2 - hr.left;
    hero.style.setProperty("--wm-cx", (hr.width >= 981 ? cx : hr.width / 2).toFixed(1) + "px");
  }

  let waitK = 0;
  function layoutList() {
    syncDown();
    if (!layer || !grid) return;
    // v20: у живому режимі на широких екранах чекаємо якір шнурка (window.__k3d) — інакше перша розкладка відрізнялась би від фінальної
    if (document.documentElement.classList.contains("k3d-live") && !(window.__k3d && window.__k3d.cordX) && hero.getBoundingClientRect().width >= 981 && waitK++ < 60) { setTimeout(layoutList, 100); return; }
    const g = slotGeom();
    const items = [...grid.querySelectorAll(".k3d-li")];
    const head = grid.querySelector(".k3d-li-head");
    const hasHead = !!head;
    const place = (cls) => { hero.classList.toggle("is-rlist", cls); layer.dataset.slot = cls ? "right" : "left"; };
    grid.style.gridTemplateColumns = "max-content";
    grid.style.width = "max-content";
    if (head) { head.style.gridColumn = "1"; head.style.gridRow = "1"; }
    items.forEach((c, i) => { c.style.display = ""; c.style.gridColumn = "1"; c.style.gridRow = String(i + 1 + (hasHead ? 1 : 0)); });
    // v16: праворуч — більший шрифт, якщо зона вміщує; інакше слот під текстом
    const z = rightZone(g.hr);
    if (z) {
      grid.style.setProperty("--fs", "1");
      grid.dataset.slot = "right";
      layer.dataset.slot = "right";
      let w = grid.offsetWidth, h = grid.offsetHeight;
      const k = Math.min(1, z.w / Math.max(1, w), z.h / Math.max(1, h));
      const base = parseFloat(getComputedStyle(grid).fontSize) || 20;
      if (base * k >= 15) {
        grid.style.setProperty("--fs", k.toFixed(3));
        grid.style.left = z.left.toFixed(1) + "px";
        grid.style.top = z.top.toFixed(1) + "px";
        place(true);
        layer.classList.add("is-placed");
        layer.dataset.cols = "1";
        if (mode === "static") showAll();
        else cards.forEach((c, i) => { if (i < seqShown) c.classList.add("is-in"); });
        return;
      }
    }
    grid.dataset.slot = "left";
    layer.classList.remove("is-tight"); // v179: міряємо список видимим (нижче вирішуємо, чи ховати)
    place(false);
    const short = g.hr.height < 820 && g.hr.width >= 981;
    grid.style.setProperty("--fs", short ? "0.9" : "1");
    const gap = g.hr.width < 981 ? 8 : short ? 2 : 5;
    const tags = visTags() || hero.querySelector(".k3d-sub") || title;
    const top = brect(tags).bottom - g.hr.top + gap;
    grid.style.left = g.left.toFixed(1) + "px";
    grid.style.top = top.toFixed(1) + "px";
    // v20: на вузьких екранах птах стоїть праворуч під списком — якщо найдовший рядок налазить на нього, трохи зменшуємо список (не нижче 0.74)
    if (g.hr.width < 981) {
      try {
        const lv = document.documentElement.classList.contains("k3d-live") && window.__k3d && window.__k3d.perchBox;
        let bb = null;
        if (lv) { const p = window.__k3d.perchBox(); bb = { l: p[0] - g.hr.left, t: p[1] - g.hr.top, r: p[2] - g.hr.left, b: p[3] - g.hr.top }; }
        else { const q = rectOf(hero.querySelector(".k3d-fallback")); if (q) bb = { l: q.l - g.hr.left, t: q.t - g.hr.top, r: q.r - g.hr.left, b: q.b - g.hr.top }; }
        if (bb) {
          const fit = (kk) => { grid.style.setProperty("--fs", kk.toFixed(3)); return { w: grid.offsetWidth, h: grid.offsetHeight }; };
          let kk = parseFloat(grid.style.getPropertyValue("--fs")) || 1; let sz = fit(kk);
          for (let i = 0; i < 4 && kk > 0.74 && g.left + sz.w > bb.l - 10 && top < bb.b && top + sz.h > bb.t; i++) { kk = Math.max(0.74, kk * Math.max(0.8, (bb.l - 10 - g.left) / sz.w)); sz = fit(kk); }
        }
      } catch (e) { /* ignore */ }
      // v179: резерв під найдовший із двох списків (Було/Стане) — hero3d.js не дає маківці птаха заходити на нього;
      // якщо список не вміщується над написом «burcob» (дуже низькі екрани, 320×568) — ховаємо його
      try {
        const rows = items.length + (hasHead ? 1 : 0);
        const maxRows = Math.max(pains.length, sols.length) + (hasHead ? 1 : 0);
        const floor = top + grid.offsetHeight * (maxRows / Math.max(1, rows));
        const wm = hero.querySelector(".k3d-bigtype");
        const wmTop = wm ? wm.getBoundingClientRect().top - g.hr.top : Infinity;
        const tight = floor > wmTop - 8;
        layer.classList.toggle("is-tight", tight);
        const fl = String(Math.round(tight ? top - 8 : floor));
        if (hero.dataset.listFloor !== fl) { hero.dataset.listFloor = fl; document.dispatchEvent(new CustomEvent("burcob:list-floor")); }
      } catch (e) { /* ignore */ }
    }
    layer.classList.add("is-placed");
    layer.dataset.cols = "1";
    if (mode === "static") showAll();
    else cards.forEach((c, i) => { if (i < seqShown) c.classList.add("is-in"); });
  }

  function build(kind) {
    layer.textContent = "";
    grid = document.createElement("div");
    grid.className = "k3d-list k3d-list-" + kind;
    const list = kind === "pain" ? pains : sols;
    cards = [];
    // v16: підпис, що саме це за список («Було · З чим приходиш» → «Стане · Що отримаєш»)
    const ds = notes ? notes.dataset : {};
    const kk = kind === "sol" ? ds.ka : ds.kq, hh = kind === "sol" ? ds.ha : ds.hq;
    if (kk && hh) {
      const head = document.createElement("div");
      head.className = "k3d-li-head";
      const k = document.createElement("span"); k.className = "k3d-li-kicker"; k.textContent = kk;
      const t = document.createElement("span"); t.className = "k3d-li-title"; t.textContent = hh;
      head.appendChild(k); head.appendChild(t);
      grid.appendChild(head);
    }
    list.forEach((txt) => {
      const c = document.createElement("div");
      c.className = "k3d-li k3d-li-" + kind;
      const mk = document.createElement("span");
      mk.className = kind === "sol" ? "k3d-li-check" : "k3d-li-mark";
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
    // v15.4: без 3D, але з CSS-шнурком — так само болі → рішення після смику
    if (!live && document.documentElement.classList.contains("cord2d")) return hero.classList.contains("is-pulled") ? "sol" : "pain";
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
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; shards.style.setProperty("--mx", tx.toFixed(3)); shards.style.setProperty("--my", ty.toFixed(3)); });
    }, { passive: true });
  }
}
heroExtras();
