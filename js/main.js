(function () {
  document.documentElement.classList.add("js");
  var STRINGS = {
    uk: {
      themeToLight: "Увімкнути світлу тему",
      themeToDark: "Увімкнути темну тему"
    },
    en: {
      themeToLight: "Switch to light theme",
      themeToDark: "Switch to dark theme"
    }
  };
  var lang = document.documentElement.lang === "en" ? "en" : "uk";
  var t = STRINGS[lang];

  initTheme();
  initNav();
  initLangSwitch();
  initHeader();
  initAnimToggle();
  initPoster();
  initReveal();
  initSectionSpy();
  initHero3d();
  initScenes();

  function themeButtons() {
    return document.querySelectorAll("#theme-toggle, [data-theme-toggle]");
  }

  function initTheme() {
    var buttons = themeButtons();
    if (!buttons.length) return;
    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        try { localStorage.setItem("burcob-theme", next); } catch (error) {}
        updateThemeLabel();
        document.dispatchEvent(new CustomEvent("burcob:theme", { detail: next }));
      });
    });
    updateThemeLabel();
    var media = window.matchMedia("(prefers-color-scheme: dark)");
    if (media.addEventListener) {
      media.addEventListener("change", function (event) {
        var stored = "";
        try { stored = localStorage.getItem("burcob-theme") || ""; } catch (error) {}
        if (stored === "light" || stored === "dark") return;
        document.documentElement.setAttribute("data-theme", event.matches ? "dark" : "light");
        updateThemeLabel();
      });
    }
  }

  function updateThemeLabel() {
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    themeButtons().forEach(function (button) {
      button.setAttribute("aria-label", dark ? t.themeToLight : t.themeToDark);
    });
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#1a1411" : "#fbf5ec");
  }

  function initNav() {
    var toggle = document.getElementById("nav-toggle");
    var nav = document.getElementById("site-nav");
    if (!toggle || !nav) return;
    var mobile = window.matchMedia("(max-width: 980px)");
    var lockedY = 0;

    function isOpen() {
      return nav.classList.contains("is-open");
    }

    function lockScroll(lock) {
      var body = document.body;
      if (lock === body.classList.contains("nav-locked")) return;
      if (lock) {
        lockedY = window.scrollY || window.pageYOffset || 0;
        body.style.position = "fixed";
        body.style.top = -lockedY + "px";
        body.style.left = "0";
        body.style.right = "0";
        body.style.width = "100%";
        document.documentElement.style.overflowAnchor = "none";
        body.classList.add("nav-locked");
      } else {
        body.classList.remove("nav-locked");
        body.style.position = "";
        body.style.top = "";
        body.style.left = "";
        body.style.right = "";
        body.style.width = "";
        var rootStyle = document.documentElement.style;
        var previousBehavior = rootStyle.scrollBehavior;
        rootStyle.scrollBehavior = "auto";
        window.scrollTo(0, lockedY);
        rootStyle.scrollBehavior = previousBehavior;
        window.setTimeout(function () {
          if (!body.classList.contains("nav-locked")) document.documentElement.style.overflowAnchor = "";
        }, 400);
      }
    }

    function setOpen(open, restoreFocus) {
      if (open && !mobile.matches) return;
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      lockScroll(open);
      if (open) {
        if (!nav.hasAttribute("tabindex")) nav.setAttribute("tabindex", "-1");
        nav.focus({ preventScroll: true });
      } else if (restoreFocus) {
        toggle.focus({ preventScroll: true });
      }
    }

    toggle.addEventListener("click", function () {
      setOpen(!isOpen(), false);
    });
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) setOpen(false, false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && isOpen()) setOpen(false, true);
    });
    document.addEventListener("click", function (event) {
      if (!isOpen()) return;
      if (nav.contains(event.target) || toggle.contains(event.target)) return;
      setOpen(false, false);
    });
    document.addEventListener("touchmove", function (event) {
      if (!isOpen() || !mobile.matches) return;
      var panelScrolls = nav.scrollHeight > nav.clientHeight + 1;
      if (panelScrolls && nav.contains(event.target)) return;
      if (event.cancelable) event.preventDefault();
    }, { passive: false });
    var onChange = function () {
      if (!mobile.matches && isOpen()) setOpen(false, false);
    };
    if (mobile.addEventListener) mobile.addEventListener("change", onChange);
    else if (mobile.addListener) mobile.addListener(onChange);
  }

  function initLangSwitch() {
    document.querySelectorAll("[data-lang]").forEach(function (link) {
      link.addEventListener("click", function () {
        try { localStorage.setItem("burcob-lang", link.getAttribute("data-lang")); } catch (error) {}
        if (!location.hash) return;
        link.href = new URL(link.getAttribute("href"), location.origin).pathname + location.hash;
      });
    });
  }

  function initHeader() {
    var header = document.querySelector(".site-header");
    if (!header) return;
    var onScroll = function () {
      header.classList.toggle("is-stuck", window.scrollY > 8);
      // v11: стрілка «гортай» у hero ховається, щойно почався скрол
      if (window.scrollY > 10) document.documentElement.classList.add("has-scrolled");
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  // v11: тумблер «анімація вимк.» у шапці; вибір — у localStorage ("burcob-anim"),
  // без вибору — за prefers-reduced-motion (див. ранній скрипт у <head>)
  function initAnimToggle() {
    var root = document.documentElement;
    var buttons = document.querySelectorAll("[data-anim-toggle]");
    if (!buttons.length) return;
    var sync = function () {
      var off = root.classList.contains("anim-off");
      Array.prototype.forEach.call(buttons, function (b) { b.setAttribute("aria-pressed", off ? "true" : "false"); });
    };
    sync();
    Array.prototype.forEach.call(buttons, function (b) {
      b.addEventListener("click", function () {
        var off = !root.classList.contains("anim-off");
        try { localStorage.setItem("burcob-anim", off ? "off" : "on"); } catch (error) {}
        if (off) {
          root.classList.add("anim-off");
          sync();
          // живу сцену зупиняє hero3d.js (постер + фінальний текст)
          document.dispatchEvent(new CustomEvent("burcob:anim-off"));
          if (!root.classList.contains("k3d-ready")) {
            root.classList.remove("k3d-live", "k3d-static");
            root.classList.add("k3d-off");
          }
          placePoster();
        } else {
          root.classList.remove("anim-off");
          sync();
          location.reload();
        }
      });
    });
  }

  // v11: постер без WebGL / з вимкненою анімацією — лапками точно на верхівці останньої «b»
  function placePoster() {
    var img = document.querySelector(".k3d-fallback");
    var b = document.querySelector(".k3d-perch");
    var hero = document.querySelector("[data-k3d]");
    if (!img || !b || !hero) return;
    var root = document.documentElement;
    if ((root.classList.contains("k3d-live") || root.classList.contains("k3d-static")) && !root.classList.contains("k3d-off")) return;
    var cs = getComputedStyle(b);
    var fs = parseFloat(cs.fontSize);
    var ctx = document.createElement("canvas").getContext("2d");
    if (!ctx || !fs) return;
    ctx.font = cs.fontWeight + " " + fs + "px " + cs.fontFamily;
    var m = ctx.measureText("b");
    var r = b.getBoundingClientRect();
    var hr = hero.getBoundingClientRect();
    var asc = m.fontBoundingBoxAscent || fs * 0.92;
    var desc = m.fontBoundingBoxDescent || fs * 0.24;
    var baseline = r.top + (r.height - (asc + desc)) / 2 + asc;
    var ink = glyphInk(cs, fs);
    var topY = baseline - (ink ? ink.asc : (m.actualBoundingBoxAscent || fs * 0.72)) - hr.top;
    var stemX = (ink ? r.left + ink.stem : r.left + fs * 0.068) - hr.left;
    var fx = parseFloat(img.getAttribute("data-feet-x")) || 0.5;
    var fy = parseFloat(img.getAttribute("data-feet-y")) || 1;
    var ratio = (img.naturalWidth || img.width) / (img.naturalHeight || img.height) || 1;
    // висота: від низу шапки до верхівки «b», не ширше за простір праворуч від тексту
    var hdr = document.querySelector(".site-header");
    var topLimit = (hdr ? hdr.getBoundingClientRect().bottom - hr.top : 80) + 16;
    var copy = hero.querySelector(".k3d-sub");
    if (copy && window.innerWidth < 700) topLimit = Math.max(topLimit, copy.getBoundingClientRect().bottom - hr.top + 16);
    var h = Math.max(110, Math.min(520, (topY - topLimit) / fy));
    // v15.3: на телефоні постер-птах — пропорційний напису й сидить НАД «b», не закриваючи її
    if (window.innerWidth < 700) h = Math.min(h, Math.max(90, fs * 1.55));
    // v16.1: на десктопі постер такого ж розміру, як живий птах (≈ 0.95 висоти шрифту напису), а не на пів екрана
    else h = Math.min(h, Math.max(110, fs * (window.innerHeight <= 860 && window.innerWidth >= 981 ? 0.76 : 0.95)));
    var w = h * ratio;
    var right = hr.width - 8;
    if (stemX + (1 - fx) * w > right) { w = (right - stemX) / (1 - fx); h = w / ratio; }
    img.style.height = h.toFixed(1) + "px";
    img.style.right = "auto";
    img.style.bottom = "auto";
    img.style.left = (stemX - fx * w).toFixed(1) + "px";
    img.style.top = (topY - fy * h).toFixed(1) + "px";
    placeCord2d(hero, img, stemX - fx * w, topY - fy * h, w, h);
  }

  // v15.4: шнурок і смик без 3D (3D не завантажилось / здалося): CSS-шнурок біля дзьоба постер-птаха.
  // Дотик до шнурка чи hero, скрол або 2,5 с очікування — смик: болі змінюються на рішення, шнурок втягується.
  var cord2dState = "";
  function placeCord2d(hero, img, left, top, w, h) {
    var root = document.documentElement;
    if (!cord2dState) {
      if (root.classList.contains("anim-off") || !root.classList.contains("k3d-off") || window.scrollY > 60 || hero.classList.contains("is-pulled")) { cord2dState = "no"; return; }
      cord2dState = "on";
      root.classList.add("cord2d");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "k3d-cord2d";
      btn.setAttribute("aria-label", document.documentElement.lang === "en" ? "Pull the cord" : "Смикнути шнурок");
      btn.innerHTML = '<span class="k3d-cord2d-line"></span><span class="k3d-cord2d-bead"></span>';
      hero.appendChild(btn);
      var pulled = false;
      var pull = function () {
        if (pulled) return;
        pulled = true;
        btn.classList.add("is-tug");
        window.setTimeout(function () {
          hero.classList.add("is-pulled", "is-solved");
          window.setTimeout(function () { hero.classList.add("is-hl"); }, 700);
          btn.classList.add("is-gone");
        }, 520);
      };
      btn.addEventListener("click", function (e) { e.stopPropagation(); pull(); });
      hero.addEventListener("click", function (e) { if (!(e.target.closest && e.target.closest("a, button, input, textarea, select, label"))) pull(); });
      window.addEventListener("scroll", function () { if (window.scrollY > 10) pull(); }, { passive: true });
      window.setTimeout(pull, 4200);
    }
    if (cord2dState !== "on") return;
    var btn2 = hero.querySelector(".k3d-cord2d");
    if (!btn2) return;
    var hr = hero.getBoundingClientRect();
    var floor = 0;
    var els = hero.querySelectorAll(".k3d-sub, .k3d-tags, .k3d-list");
    for (var i = 0; i < els.length; i++) floor = Math.max(floor, els[i].getBoundingClientRect().bottom - hr.top);
    var x = left - 4;
    var bottom = top + h * 0.4;
    var t = floor + 10;
    if (bottom - t < 36) t = bottom - 36;
    btn2.style.left = (x - 12).toFixed(1) + "px";
    btn2.style.top = t.toFixed(1) + "px";
    btn2.style.height = Math.max(36, bottom - t).toFixed(1) + "px";
  }

  // верх і «ніжка» літери «b» за пікселями (canvas), як у hero3d.js
  function glyphInk(cs, fs) {
    try {
      var S = Math.min(fs, 360), k = fs / S;
      var c = document.createElement("canvas");
      c.width = Math.ceil(S * 1.4); c.height = Math.ceil(S * 1.5);
      var g = c.getContext("2d");
      g.font = cs.fontWeight + " " + S + "px " + cs.fontFamily;
      var ox = S * 0.2, base = S * 1.2;
      g.fillText("b", ox, base);
      var d = g.getImageData(0, 0, c.width, c.height).data, w = c.width, top = -1, x, y;
      for (y = 0; y < c.height && top < 0; y++) for (x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 127) { top = y; break; }
      if (top < 0) return null;
      var row = Math.round(top + S * 0.1), x0 = -1, x1 = -1;
      for (x = 0; x < w; x++) {
        var on = d[(row * w + x) * 4 + 3] > 127;
        if (on && x0 < 0) x0 = x;
        if (!on && x0 >= 0) { x1 = x; break; }
      }
      return { asc: (base - top) * k, stem: ((x0 + x1) / 2 - ox) * k };
    } catch (error) {
      return null;
    }
  }

  function initPoster() {
    placePoster();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(placePoster);
    window.addEventListener("resize", placePoster);
    window.addEventListener("load", placePoster);
    document.addEventListener("burcob:k3d-off", placePoster);
    [600, 1500, 3000].forEach(function (t) { window.setTimeout(placePoster, t); });
  }

  function initReveal() {
    var nodes = document.querySelectorAll(".reveal");
    if (!nodes.length) return;
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function show(node) {
      node.classList.add("is-in");
    }
    function showAll() {
      nodes.forEach(show);
    }
    if (reduced || !("IntersectionObserver" in window)) {
      showAll();
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        show(entry.target);
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    nodes.forEach(function (node) {
      observer.observe(node);
    });
    document.documentElement.classList.add("reveal-ready");
    document.addEventListener("focusin", function (event) {
      var block = event.target.closest && event.target.closest(".reveal");
      if (block) show(block);
    });
    window.setTimeout(showAll, 2500);
  }

  function initSectionSpy() {
    var nav = document.getElementById("site-nav");
    if (!nav || !("IntersectionObserver" in window)) return;
    var pairs = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]')).map(function (link) {
      return { link: link, section: document.getElementById(link.getAttribute("href").slice(1)) };
    }).filter(function (pair) { return pair.section; });
    if (!pairs.length) return;
    function mark(id) {
      pairs.forEach(function (pair) {
        var on = pair.section.id === id;
        pair.link.classList.toggle("is-here", on);
        if (on) pair.link.setAttribute("aria-current", "true");
        else pair.link.removeAttribute("aria-current");
      });
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) mark(entry.target.id);
      });
    }, { rootMargin: "-45% 0px -48% 0px", threshold: 0 });
    pairs.forEach(function (pair) { observer.observe(pair.section); });
  }


  // v14: поява тексту послуг / «пиши нам» на скролі (GSAP); без анімації — усе видно одразу
  function initScenes() {
    var root = document.documentElement;
    // v14.3: при вимкненій анімації scenes.js теж потрібен — для статичних карток рішень у hero
    if (!document.querySelector("[data-svc]") && !document.querySelector("[data-k3d]")) return;
    var script = document.createElement("script");
    script.type = "module";
    script.src = "/js/scenes.js?v=182";
    document.head.appendChild(script);
  }

  function initHero3d() {
    var root = document.documentElement;
    var stage = document.querySelector("[data-k3d]");
    if (!stage) return;
    var live = root.classList.contains("k3d-live") || root.classList.contains("k3d-static");
    if (!live) return;
    var probe = document.createElement("canvas");
    var gl = null;
    try { gl = probe.getContext("webgl2") || probe.getContext("webgl"); } catch (error) {}
    if (!gl) {
      giveUp();
      return;
    }
    var lose = gl.getExtension && gl.getExtension("WEBGL_lose_context");
    if (lose) lose.loseContext();
    // v179: 3D-модуль (≈0,9 МБ JS + GLB) вантажимо після події load і першого вільного кадру —
    // перший екран (текст, «burcob», фон) малюється без очікування на розбір three.js
    function start() {
      // v15.3: на мобільному холодне завантаження 3D (≈1 МБ) часто довше за 9 с — чекаємо довше
      var failsafe = window.setTimeout(giveUp, window.innerWidth < 700 || (window.matchMedia && matchMedia("(pointer: coarse)").matches) ? 22000 : 12000);
      document.addEventListener("burcob:k3d-ready", function () { window.clearTimeout(failsafe); }, { once: true });
      document.addEventListener("burcob:k3d-error", giveUp, { once: true });
      var script = document.createElement("script");
      script.type = "module";
      script.src = "/js/hero3d.js?v=182";
      script.onerror = giveUp;
      document.head.appendChild(script);
    }
    function idle() {
      if (window.requestIdleCallback) window.requestIdleCallback(start, { timeout: 1200 });
      else window.setTimeout(start, 120);
    }
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { once: true });

    function giveUp() {
      if (root.classList.contains("k3d-ready")) return;
      root.classList.remove("k3d-live", "k3d-static");
      root.classList.add("k3d-off");
      placePoster();
    }
  }
})();

// v14.8: фонова історія — далеке місто (hero) → затемнене й розмите місто (послуги) → тераса на даху (фінал)
(function () {
  var bg = document.querySelector(".bg-story");
  var hero = document.querySelector("[data-k3d]");
  if (!bg || !hero) return;
  var root = document.documentElement;
  var ask = document.querySelector(".ask");
  var fin = document.querySelector(".fin");
  var clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var smooth = function (v) { v = clamp01(v); return v * v * (3 - 2 * v); };
  var ticking = false;
  var roofLoaded = false;
  // v15.3: висота «екрана» — 100svh, а не innerHeight (рядок адреси Chrome не смикає фон)
  var probe = document.createElement("div");
  probe.style.cssText = "position:fixed;left:0;top:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none";
  document.body.appendChild(probe);
  var vhCache = 0, vhW = -1;
  function stableVh() {
    if (vhW !== window.innerWidth || !vhCache) { vhW = window.innerWidth; vhCache = probe.offsetHeight || window.innerHeight; }
    return vhCache;
  }
  function update() {
    ticking = false;
    var vh = stableVh();
    var y = window.scrollY || window.pageYOffset;
    var hr = hero.getBoundingClientRect();
    var heroBottom = hr.bottom + y;
    // далеке місто проявляється, коли hero йде вгору
    var farO = smooth((y - (heroBottom - vh) + vh * 0.1) / (vh * 0.8));
    if (y <= 2) farO = 0;
    var svcP = clamp01((y - heroBottom + vh) / Math.max(1, (fin ? fin.getBoundingClientRect().top + y : heroBottom + vh * 3) - heroBottom));
    var still = root.classList.contains("anim-off") || (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var farS = still ? 1 : 1 + 0.1 * svcP;
    // v15.1: перехід на терасу — починається наприкінці послуг і завершується до появи фіналу
    var roofO = 0, roofS = 1.14;
    if (fin) {
      var finTop = fin.getBoundingClientRect().top + y;
      var start = finTop - vh * 1.7;
      var end = finTop - vh * 0.1;
      var p = smooth((y - start) / Math.max(1, end - start));
      roofO = p;
      roofS = still ? 1 : 1.14 - 0.14 * p;
      if (!roofLoaded && y + vh > start - vh * 0.5) { roofLoaded = true; bg.classList.add("is-roof"); }
    }
    var dimO = 0.62 * smooth(svcP * 1.4) * (1 - roofO);
    root.style.setProperty("--bg-far-o", farO.toFixed(3));
    root.style.setProperty("--bg-far-s", farS.toFixed(4));
    root.style.setProperty("--bg-dim-o", dimO.toFixed(3));
    root.style.setProperty("--bg-roof-o", roofO.toFixed(3));
    root.style.setProperty("--bg-roof-s", roofS.toFixed(4));
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  window.addEventListener("load", onScroll);
  document.addEventListener("burcob:theme", onScroll);
  update();
})();

// v17: фінал — слово збирається з граней, кобчик зависає й сідає на «b»; хвиля по літерах і відблиск після посадки.
// Стани на .fin: без класів — готовий кінцевий стан (без JS, «анімація вимк.», prefers-reduced-motion);
// .fin-anim — чекає (літери сховані); .fin-go — запущено; .fin-land — кобчик сів. Час старту — data-t0 (с, performance.now).
(function () {
  var fin = document.querySelector(".fin");
  if (!fin) return;
  var root = document.documentElement;
  var DOM_LAND = 5.0; // без 3D: через стільки секунд після старту «сідає» постер
  // v176: висота сцени фіналу (без порожнього екрана) — для липкого центрування й довжини прокрутки (css: --fin-sh)
  var finStage = fin.querySelector(".fin-stage");
  function setSh() { if (finStage) fin.style.setProperty("--fin-sh", Math.ceil(finStage.offsetHeight) + "px"); }
  setSh();
  if (finStage && window.ResizeObserver) new ResizeObserver(setSh).observe(finStage);
  window.addEventListener("load", setSh);
  var state = "idle", timers = [], built = false, anims = [];
  var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function still() { return root.classList.contains("anim-off") || (mq && mq.matches); }
  function seeded(n) { var s = n * 9301 + 49297; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

  // 8 трикутників: сітка 3×3 вершин, внутрішні й крайові вершини зсунуті; клони літери з clip-path
  function build() {
    if (built) return;
    built = true;
    Array.prototype.forEach.call(fin.querySelectorAll(".fw"), function (w, idx) {
      var fl = w.querySelector(".fl");
      if (!fl) return;
      var rnd = seeded(idx + 3);
      var xs = [0, 36 + rnd() * 28, 100], ys = [0, 34 + rnd() * 32, 100];
      var P = [];
      for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++) {
        var x = xs[c], y = ys[r];
        if (c === 1 && r !== 1) x += (rnd() - 0.5) * 14;
        if (r === 1 && c !== 1) y += (rnd() - 0.5) * 14;
        P.push([x, y]);
      }
      var tris = [];
      for (var rr = 0; rr < 2; rr++) for (var cc = 0; cc < 2; cc++) {
        var a = P[rr * 3 + cc], b = P[rr * 3 + cc + 1], d = P[(rr + 1) * 3 + cc], e = P[(rr + 1) * 3 + cc + 1];
        if ((rr + cc) % 2 === 0) { tris.push([a, b, e]); tris.push([a, e, d]); } else { tris.push([a, b, d]); tris.push([b, e, d]); }
      }
      tris.forEach(function (t) {
        var s = document.createElement("i");
        s.className = "fs";
        s.setAttribute("aria-hidden", "true");
        s.textContent = fl.textContent;
        s.style.setProperty("--p", "polygon(" + t.map(function (q) { return q[0].toFixed(1) + "% " + q[1].toFixed(1) + "%"; }).join(",") + ")");
        s.style.setProperty("--dx", ((rnd() - 0.5) * 3).toFixed(2) + "em");
        s.style.setProperty("--dy", ((rnd() - 0.55) * 2.6).toFixed(2) + "em");
        s.style.setProperty("--dz", ((rnd() - 0.5) * 2.4).toFixed(2) + "em");
        s.style.setProperty("--rx", ((rnd() - 0.5) * 140).toFixed(0) + "deg");
        s.style.setProperty("--ry", ((rnd() - 0.5) * 160).toFixed(0) + "deg");
        s.style.setProperty("--r", ((rnd() - 0.5) * 260).toFixed(0) + "deg");
        s.style.setProperty("--d", (rnd() * 0.22).toFixed(2) + "s");
        s.style.setProperty("--tone", (0.84 + rnd() * 0.3).toFixed(2));
        w.insertBefore(s, fl);
      });
    });
  }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; anims.forEach(function (a) { try { a.cancel(); } catch (e) {} }); anims = []; }
  function finalState() {
    clearTimers();
    fin.classList.remove("fin-anim", "fin-go", "fin-land", "fin-head");
    delete fin.dataset.t0;
    state = "done";
  }
  function arm() {
    clearTimers();
    if (still()) { finalState(); return; }
    build();
    fin.classList.remove("fin-go", "fin-land", "fin-head");
    fin.classList.add("fin-anim");
    delete fin.dataset.t0;
    state = "armed";
    check();
  }
  function go() {
    if (state !== "armed") return;
    state = "go";
    fin.dataset.t0 = (performance.now() / 1000).toFixed(3);
    fin.classList.add("fin-go");
    document.dispatchEvent(new CustomEvent("burcob:fin-go"));
    // без 3D постер сідає за таймером; з 3D сигнал дає hero3d.js («burcob:fin-touch»), таймер — страховка
    timers.push(setTimeout(land, (root.classList.contains("k3d-live") ? 9 : DOM_LAND) * 1000));
  }
  // хвиля b→u→r→c→o→b: підстрибування літер зі зсувом 70 мс; остання «b» ще й коротко «присідає» від приземлення
  function ripple() {
    var ws = fin.querySelectorAll(".fw");
    var fs = parseFloat(getComputedStyle(fin.querySelector(".fin-type")).fontSize) || 100;
    var a = fs * 0.05;
    Array.prototype.forEach.call(ws, function (w, i) {
      if (!w.animate) return;
      anims.push(w.animate([
        { transform: "translate3d(0,0,0)" },
        { transform: "translate3d(0," + (-a).toFixed(1) + "px,0)", offset: 0.32 },
        { transform: "translate3d(0," + (a * 0.3).toFixed(1) + "px,0)", offset: 0.62 },
        { transform: "translate3d(0,0,0)" }
      ], { duration: 640, delay: i * 70, easing: "cubic-bezier(0.3, 0.1, 0.4, 1)", composite: "add" }));
    });
    var last = ws[ws.length - 1];
    if (last && last.animate) {
      anims.push(last.animate([
        { transform: "translate3d(0,0,0)" },
        { transform: "translate3d(0," + (a * 0.55).toFixed(1) + "px,0)", offset: 0.35 },
        { transform: "translate3d(0,0,0)" }
      ], { duration: 260, easing: "ease-out", composite: "add" }));
    }
  }
  function land() {
    if (state !== "go") return;
    state = "landed";
    fin.dataset.tl = (performance.now() / 1000).toFixed(3);
    fin.classList.add("fin-land");
    ripple();
    document.dispatchEvent(new CustomEvent("burcob:fin-landed"));
  }
  function check() {
    if (state === "idle" || state === "done") return;
    var r = fin.getBoundingClientRect();
    var vh = window.innerHeight || 800;
    // заголовок виїжджає трохи раніше (коли фінал підходить до екрана), літери збираються вже після нього
    if (state === "armed" && r.top < vh * 0.98 && r.bottom > vh * 0.1) fin.classList.add("fin-head");
    if (state === "armed" && r.top < vh * 0.72 && r.bottom > vh * 0.2) go();
    // прокрутили назад над фіналом — наступного разу збираємо знову
    else if ((state === "landed" || state === "go") && r.top > vh * 1.2) arm();
  }
  var tick = false;
  function onScroll() { if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; check(); }); } }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  document.addEventListener("burcob:fin-touch", land);
  document.addEventListener("burcob:anim-off", finalState);
  document.addEventListener("burcob:k3d-off", function () { if (state === "armed" || state === "go") { if (still()) finalState(); else if (state === "go") { clearTimers(); finalState(); } } });
  if (mq && mq.addEventListener) mq.addEventListener("change", function () { if (still()) finalState(); else arm(); });
  arm();
})();

/* v182: каруселі «Дизайн сайтів» — кнопки ←/→ (вимикаються на краях) і перетягування мишею; свайп — нативний scroll-snap */
(function () {
  document.querySelectorAll("[data-carousel]").forEach(function (car) {
    var track = car.querySelector(".sp-car-track"), nav = car.querySelector(".sp-car-nav");
    if (!track || !nav) return;
    var btns = nav.querySelectorAll(".sp-car-btn");
    nav.hidden = false;
    function step() { var c = track.querySelector(".sp-proj"); return c ? c.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0) : track.clientWidth; }
    function update() {
      var max = track.scrollWidth - track.clientWidth - 2;
      btns[0].disabled = track.scrollLeft <= 2;
      btns[1].disabled = track.scrollLeft >= max;
    }
    btns.forEach(function (b) { b.addEventListener("click", function () { track.scrollBy({ left: step() * Number(b.getAttribute("data-dir")), behavior: "smooth" }); }); });
    track.addEventListener("scroll", function () { window.requestAnimationFrame(update); }, { passive: true });
    window.addEventListener("resize", update);
    update();
    var down = false, moved = false, x0 = 0, s0 = 0;
    track.addEventListener("pointerdown", function (ev) { if (ev.pointerType !== "mouse" || ev.button !== 0) return; down = true; moved = false; x0 = ev.clientX; s0 = track.scrollLeft; });
    window.addEventListener("pointermove", function (ev) {
      if (!down) return;
      var dx = ev.clientX - x0;
      if (!moved && Math.abs(dx) > 6) { moved = true; track.classList.add("is-drag"); }
      if (moved) { track.scrollLeft = s0 - dx; ev.preventDefault(); }
    });
    window.addEventListener("pointerup", function () {
      if (!down) return; down = false;
      if (moved) { var st = step(), i = Math.round(track.scrollLeft / st); track.classList.remove("is-drag"); track.scrollTo({ left: i * st, behavior: "smooth" }); }
    });
    track.addEventListener("dragstart", function (ev) { ev.preventDefault(); });
  });
})();
