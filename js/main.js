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
  initReveal();
  initRotator();
  initSlider();
  initSectionSpy();
  initHero3d();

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
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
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
      node.querySelectorAll(".card, .why-grid > article, .tech-groups > article, .process-step").forEach(function (child, index) {
        child.classList.add("reveal-child");
        child.style.setProperty("--d", Math.min(index, 7) * 70 + "ms");
      });
      observer.observe(node);
    });
    document.documentElement.classList.add("reveal-ready");
    document.addEventListener("focusin", function (event) {
      var block = event.target.closest && event.target.closest(".reveal");
      if (block) show(block);
    });
    window.setTimeout(showAll, 2500);
  }

  function initRotator() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.querySelectorAll("[data-rotate]").forEach(function (el) {
      var words = el.getAttribute("data-rotate").split("|").filter(Boolean);
      if (words.length < 2) return;
      var index = 0;
      window.setInterval(function () {
        el.classList.add("is-out");
        window.setTimeout(function () {
          index = (index + 1) % words.length;
          el.textContent = words[index];
          el.classList.remove("is-out");
        }, 220);
      }, 2400);
    });
  }

  function initSlider() {
    var root = document.querySelector("[data-slider]");
    if (!root) return;
    var viewport = root.querySelector(".case-viewport");
    var track = root.querySelector(".case-track");
    var slides = track ? Array.prototype.slice.call(track.children) : [];
    var dotsWrap = root.querySelector("[data-slider-dots]");
    var prev = root.querySelector("[data-slider-prev]");
    var next = root.querySelector("[data-slider-next]");
    if (!viewport || !track || slides.length < 2) return;
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var index = 0;
    slides.forEach(function (slide) {
      slide.querySelectorAll("img").forEach(function (img) {
        var src = img.getAttribute("src");
        if (!src) return;
        img.loading = "eager";
        var warm = new Image();
        warm.src = src;
      });
    });
    var timer = 0;
    var startX = 0;
    var dotLabel = dotsWrap ? (dotsWrap.getAttribute("data-dot-label") || "Slide") : "Slide";

    slides.forEach(function (_, slideIndex) {
      if (!dotsWrap) return;
      var dot = document.createElement("button");
      dot.type = "button";
      dot.className = "slider-dot";
      dot.setAttribute("aria-label", dotLabel + " " + (slideIndex + 1));
      dot.addEventListener("click", function () { go(slideIndex, true); });
      dotsWrap.appendChild(dot);
    });

    function paint() {
      track.style.transform = "translateX(" + (-index * 100) + "%)";
      slides.forEach(function (slide, slideIndex) {
        var on = slideIndex === index;
        slide.setAttribute("aria-hidden", on ? "false" : "true");
        if ("inert" in slide) slide.inert = !on;
      });
      if (!dotsWrap) return;
      Array.prototype.forEach.call(dotsWrap.children, function (dot, dotIndex) {
        if (dotIndex === index) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
      });
    }

    function go(nextIndex, user) {
      index = (nextIndex + slides.length) % slides.length;
      paint();
      if (user) restart();
    }

    function stop() {
      if (timer) window.clearInterval(timer);
      timer = 0;
    }

    function restart() {
      stop();
      if (reduced || document.hidden) return;
      timer = window.setInterval(function () { go(index + 1, false); }, 6800);
    }

    if (prev) prev.addEventListener("click", function () { go(index - 1, true); });
    if (next) next.addEventListener("click", function () { go(index + 1, true); });
    viewport.addEventListener("keydown", function (event) {
      if (event.key === "ArrowRight") { event.preventDefault(); go(index + 1, true); }
      if (event.key === "ArrowLeft") { event.preventDefault(); go(index - 1, true); }
    });
    viewport.addEventListener("touchstart", function (event) {
      startX = event.touches[0].clientX;
      stop();
    }, { passive: true });
    viewport.addEventListener("touchend", function (event) {
      var delta = event.changedTouches[0].clientX - startX;
      if (delta < -48) go(index + 1, true);
      else if (delta > 48) go(index - 1, true);
      else restart();
    }, { passive: true });
    root.addEventListener("mouseenter", stop);
    root.addEventListener("mouseleave", restart);
    root.addEventListener("focusin", stop);
    root.addEventListener("focusout", function (event) {
      if (!root.contains(event.relatedTarget)) restart();
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stop();
      else restart();
    });
    paint();
    restart();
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
    var failsafe = window.setTimeout(giveUp, 9000);
    document.addEventListener("burcob:k3d-ready", function () { window.clearTimeout(failsafe); }, { once: true });
    document.addEventListener("burcob:k3d-error", giveUp, { once: true });
    var script = document.createElement("script");
    script.type = "module";
    script.src = "/js/hero3d.js?v=10.1";
    script.onerror = giveUp;
    document.head.appendChild(script);

    function giveUp() {
      if (root.classList.contains("k3d-ready")) return;
      root.classList.remove("k3d-live", "k3d-static");
      root.classList.add("k3d-off");
    }
  }
})();
