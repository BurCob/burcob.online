(function () {
  document.documentElement.classList.add("js");
  var SCRIPT_URL_RE = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/;
  var STRINGS = {
    uk: {
      themeToLight: "Увімкнути світлу тему",
      themeToDark: "Увімкнути темну тему",
      andUp: "і далі",
      noPackage: "Без пакета, після розмови",
      packageOne: "пакет",
      packageFew: "пакети",
      packageMany: "пакетів",
      chooseService: "Оберіть послугу",
      choosePackage: "Оберіть послугу",
      budgetEmpty: "Бюджет назвемо в пропозиції після розмови.",
      budgetPrefix: "",
      termPrefix: "",
      errService: "Оберіть послугу.",
      errPackage: "Оберіть послугу.",
      severalRanges: "",
      afterTalk: "Після розмови",
      proposalBudget: "після розмови",
      errName: "Вкажіть, як до вас звертатися.",
      errContact: "Вкажіть Telegram або телефон.",
      errTask: "Опишіть задачу хоча б одним реченням.",
      errTaskLong: "Скоротіть опис до 2000 символів.",
      errConsent: "Потрібна згода, щоб зв’язатися щодо заявки.",
      errNoUrl: "Заявка з сайту ще не підключена до таблиці. Напишіть у Telegram — так вона точно дійде.",
      errBadUrl: "Адреса форми налаштована некоректно. Напишіть у Telegram — відповімо там.",
      errSend: "Не вдалося надіслати заявку з сайту. Напишіть у Telegram — відповімо там.",
      sending: "Надсилаємо…",
      send: "Надіслати заявку",
      sendingStatus: "Надсилаємо заявку…",
      savedStatus: "Заявку записали.",
      consentValue: "так",
      unsureName: "Ще не визначились",
      unsurePackage: "Після брифу",
      unsurePrice: "узгодимо після брифу",
      unsureTime: "після розмови",
      unsureSummary: "Коротко опишете задачу — запропонуємо пакет або оцінку поза пакетом."
    },
    en: {
      themeToLight: "Switch to light theme",
      themeToDark: "Switch to dark theme",
      andUp: "and up",
      noPackage: "No package yet, after a call",
      packageOne: "package",
      packageFew: "packages",
      packageMany: "packages",
      chooseService: "Choose a service",
      choosePackage: "Choose a service",
      budgetEmpty: "The budget is in the proposal after we talk.",
      budgetPrefix: "",
      termPrefix: "",
      errService: "Choose a service.",
      errPackage: "Choose a service.",
      severalRanges: "",
      afterTalk: "After we talk",
      proposalBudget: "after we talk",
      errName: "Tell us what to call you.",
      errContact: "Leave a Telegram handle or a phone number.",
      errTask: "Describe the task in at least one sentence.",
      errTaskLong: "Shorten the description to 2000 characters.",
      errConsent: "Consent is required so we can contact you about the request.",
      errNoUrl: "The site form is not connected to the spreadsheet yet. Message us on Telegram and it will get through.",
      errBadUrl: "The form address is misconfigured. Message us on Telegram and we will reply there.",
      errSend: "The request could not be sent from the site. Message us on Telegram and we will reply there.",
      sending: "Sending…",
      send: "Send request",
      sendingStatus: "Sending the request…",
      savedStatus: "The request is saved.",
      consentValue: "yes",
      unsureName: "Not sure yet",
      unsurePackage: "After a brief",
      unsurePrice: "we will confirm after a brief",
      unsureTime: "after a call",
      unsureSummary: "Describe the task briefly and we will suggest a package or an estimate outside one."
    }
  };
  var lang = document.documentElement.lang === "en" ? "en" : "uk";
  var t = STRINGS[lang];

  var state = {
    step: 1,
    maxReached: 1,
    service: "",
    packageName: "",
    sending: false
  };

  var services = readCatalog();
  var form = document.getElementById("lead-form");
  var serviceSelect = document.getElementById("lead-service");
  var packageSelect = document.getElementById("lead-package");

  initTheme();
  initNav();
  initLangSwitch();
  initHeader();
  initReveal();
  initRotator();
  initSlider();
  initSectionSpy();
  initCatalog();
  initFunnel();

  function readCatalog() {
    var list = [];
    var seen = {};
    document.querySelectorAll("[data-service]").forEach(function (node) {
      var name = node.dataset.service;
      if (!name || seen[name]) return;
      seen[name] = true;
      var summaryNode = node.querySelector(".card-text, .desc");
      list.push({
        name: name,
        summary: summaryNode ? summaryNode.textContent.trim() : ""
      });
    });
    return list;
  }

  function serviceByName(name) {
    return services.filter(function (item) { return item.name === name; })[0] || null;
  }

  function packageByName() {
    return null;
  }

  function initTheme() {
    var button = document.getElementById("theme-toggle");
    if (!button) return;
    button.addEventListener("click", function () {
      var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem("burcob-theme", next); } catch (error) {}
      updateThemeLabel();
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
    var button = document.getElementById("theme-toggle");
    if (!button) return;
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    button.setAttribute("aria-label", dark ? t.themeToLight : t.themeToDark);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#101012" : "#f5f4ef");
  }

  function initNav() {
    var toggle = document.getElementById("nav-toggle");
    var nav = document.getElementById("site-nav");
    if (!toggle || !nav) return;
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeNav();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeNav();
    });
  }

  function closeNav() {
    var toggle = document.getElementById("nav-toggle");
    var nav = document.getElementById("site-nav");
    if (!nav) return;
    nav.classList.remove("is-open");
    if (toggle) toggle.setAttribute("aria-expanded", "false");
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

  function initCatalog() {
    var root = document.getElementById("poslugy");
    if (!root) return;
    root.addEventListener("click", function (event) {
      var button = event.target.closest("[data-choose]");
      if (!button) return;
      var card = button.closest("[data-service]");
      if (!card) return;
      choose(card.dataset.service, true);
    });
  }

  function initFunnel() {
    fillServiceSelect();
    renderStep(1);
    document.getElementById("choice-service").addEventListener("click", function (event) {
      var button = event.target.closest(".choice");
      if (!button) return;
      state.service = button.dataset.value;
      state.packageName = state.service;
      syncSelects();
      renderStep(state.step);
      clearStepError();
    });
    var packageChoices = document.getElementById("choice-package");
    if (packageChoices) {
      packageChoices.addEventListener("click", function (event) {
        var button = event.target.closest(".choice");
        if (!button) return;
        state.packageName = button.dataset.value;
        syncSelects();
        renderStep(state.step);
        clearStepError();
      });
    }
    document.getElementById("funnel-back").addEventListener("click", function () {
      if (state.step > 1) renderStep(state.step - 1);
    });
    document.getElementById("funnel-next").addEventListener("click", function () {
      if (!validateStep(state.step)) return;
      state.maxReached = Math.max(state.maxReached, state.step + 1);
      renderStep(state.step + 1);
    });
    document.querySelector(".progress").addEventListener("click", function (event) {
      var button = event.target.closest("[data-goto]");
      if (!button || button.disabled) return;
      renderStep(Number(button.dataset.goto));
    });
    serviceSelect.addEventListener("change", function () {
      state.service = serviceSelect.value;
      state.packageName = state.service;
      fillPackageSelect();
      updateBudget();
      renderChoices();
    });
    if (packageSelect) {
      packageSelect.addEventListener("change", function () {
        state.packageName = packageSelect.value;
        updateBudget();
        renderChoices();
      });
    }
    form.addEventListener("submit", onSubmit);
  }

  function choose(serviceName, scroll) {
    hideBanners();
    form.hidden = false;
    state.service = serviceName;
    state.packageName = serviceName;
    state.maxReached = 2;
    state.sending = false;
    syncSelects();
    renderStep(2);
    if (scroll) {
      var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.getElementById("zayavka").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      window.setTimeout(function () {
        document.getElementById("lead-name").focus();
      }, reduced ? 0 : 350);
    }
  }

  function renderStep(step) {
    state.step = step;
    document.querySelectorAll(".step").forEach(function (panel) {
      panel.hidden = Number(panel.dataset.step) !== step;
    });
    document.querySelectorAll("[data-goto]").forEach(function (button) {
      var index = Number(button.dataset.goto);
      button.disabled = index > state.maxReached;
      if (index === step) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
    document.getElementById("funnel-back").hidden = step === 1;
    document.getElementById("funnel-next").hidden = step === 2;
    document.getElementById("lead-submit").hidden = step !== 2;
    renderChoices();
    clearStepError();
    var heading = document.querySelector('.step[data-step="' + step + '"] h3');
    if (heading && document.activeElement && document.activeElement.closest && document.activeElement.closest(".funnel")) {
      heading.focus();
    }
  }

  function renderChoices() {
    renderChoiceButtons(
      document.getElementById("choice-service"),
      services.map(function (service) {
        return {
          value: service.name,
          title: service.name,
          meta: t.afterTalk,
          text: service.summary
        };
      }),
      state.service
    );
    var packageBox = document.getElementById("choice-package");
    if (packageBox) {
      renderChoiceButtons(packageBox, [], state.packageName);
    }
    updateBudget();
  }

  function renderChoiceButtons(container, items, current) {
    container.replaceChildren();
    items.forEach(function (item) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "choice";
      button.dataset.value = item.value;
      button.setAttribute("aria-pressed", item.value === current ? "true" : "false");
      var title = document.createElement("span");
      title.className = "choice-title";
      title.textContent = item.title;
      var meta = document.createElement("span");
      meta.className = "choice-meta";
      meta.textContent = item.meta;
      var text = document.createElement("span");
      text.className = "choice-text";
      text.textContent = item.text;
      button.append(title, meta, text);
      container.appendChild(button);
    });
  }

  function fillServiceSelect() {
    serviceSelect.replaceChildren();
    var placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = t.chooseService;
    serviceSelect.appendChild(placeholder);
    services.forEach(function (service) {
      var option = document.createElement("option");
      option.value = service.name;
      option.textContent = service.name;
      serviceSelect.appendChild(option);
    });
    fillPackageSelect();
  }

  function fillPackageSelect() {
    if (!packageSelect) return;
    var current = serviceByName(state.service);
    packageSelect.replaceChildren();
    var placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = t.choosePackage;
    packageSelect.appendChild(placeholder);
    if (!current) return;
    current.packages.forEach(function (item) {
      var option = document.createElement("option");
      option.value = item.name;
      option.textContent = item.name + " · " + item.price;
      packageSelect.appendChild(option);
    });
    packageSelect.value = state.packageName;
  }

  function syncSelects() {
    if (serviceSelect) serviceSelect.value = state.service;
    fillPackageSelect();
    if (packageSelect) packageSelect.value = state.packageName;
    updateBudget();
  }

  function updateBudget() {
    var line = document.getElementById("budget-line");
    if (!line) return;
    line.textContent = t.budgetEmpty;
  }

  function validateStep(step) {
    if (step === 1 && !state.service) {
      setStepError(t.errService);
      return false;
    }
    return true;
  }

  function setStepError(message) {
    document.querySelector('.step[data-step="' + state.step + '"] .step-error').textContent = message;
  }

  function clearStepError() {
    document.querySelectorAll(".step-error").forEach(function (node) {
      node.textContent = "";
    });
  }

  function onSubmit(event) {
    event.preventDefault();
    if (state.sending) return;
    hideBanners();
    var name = clean(document.getElementById("lead-name").value);
    var contact = clean(document.getElementById("lead-contact").value);
    var task = cleanTask(document.getElementById("lead-task").value);
    var consent = document.getElementById("lead-consent").checked;
    var honeypot = document.getElementById("company_url").value.trim();
    var valid = true;

    valid = setFieldError("lead-name", name.length >= 2 ? "" : t.errName) && valid;
    valid = setFieldError("lead-contact", validContact(contact) ? "" : t.errContact) && valid;
    valid = setFieldError("lead-service", state.service ? "" : t.errService) && valid;
    valid = setFieldError("lead-task", task.length >= 10 ? "" : t.errTask) && valid;
    if (task.length > 2000) {
      valid = setFieldError("lead-task", t.errTaskLong) && valid;
    }
    valid = setFieldError("lead-consent", consent ? "" : t.errConsent) && valid;
    if (!valid) {
      var firstInvalid = form.querySelector("[aria-invalid='true']");
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    if (honeypot) {
      showSuccess();
      return;
    }

    var url = scriptUrl();
    if (url === "") {
      showError(t.errNoUrl);
      return;
    }
    if (url === null) {
      showError(t.errBadUrl);
      return;
    }

    var payload = {
      name: name,
      contact: contact,
      service: state.service,
      package: state.service,
      budget: t.proposalBudget,
      task: task,
      consent: t.consentValue,
      company_url: "",
      page: location.origin + location.pathname,
      origin: location.origin,
      nonce: nonce()
    };

    state.sending = true;
    var submit = document.getElementById("lead-submit");
    submit.disabled = true;
    submit.textContent = t.sending;
    document.getElementById("form-status").textContent = t.sendingStatus;
    postLead(url, payload).then(function () {
      showSuccess();
    }).catch(function () {
      document.getElementById("form-status").textContent = "";
      showError(t.errSend);
    }).finally(function () {
      state.sending = false;
      var submitButton = document.getElementById("lead-submit");
      submitButton.disabled = false;
      submitButton.textContent = t.send;
    });
  }

  function scriptUrl() {
    var config = window.BURCOB_CONFIG || {};
    var url = String(config.GOOGLE_SCRIPT_URL || "").trim();
    if (!url) return "";
    return SCRIPT_URL_RE.test(url) ? url : null;
  }

  function postLead(url, fields) {
    return new Promise(function (resolve, reject) {
      var iframe = document.getElementById("lead-frame");
      var carrier = document.createElement("form");
      carrier.method = "POST";
      carrier.action = url;
      carrier.target = "lead-frame";
      carrier.acceptCharset = "UTF-8";
      carrier.hidden = true;
      Object.keys(fields).forEach(function (key) {
        var input = document.createElement("input");
        input.type = "hidden";
        input.name = key;
        input.value = fields[key];
        carrier.appendChild(input);
      });
      document.body.appendChild(carrier);

      var timer = window.setTimeout(function () { finish(new Error("timeout")); }, 25000);
      function onMessage(event) {
        var data = event.data;
        if (!data || data.source !== "burcob-lead" || data.nonce !== fields.nonce) return;
        if (!originAllowed(event.origin)) return;
        finish(data.ok ? null : new Error(data.error || "rejected"));
      }
      function finish(error) {
        window.clearTimeout(timer);
        window.removeEventListener("message", onMessage);
        carrier.remove();
        if (error) reject(error);
        else resolve();
      }
      window.addEventListener("message", onMessage);
      iframe.addEventListener("load", function ignore() {}, { once: true });
      carrier.submit();
    });
  }

  function originAllowed(origin) {
    if (origin === "null" || origin === "") return true;
    try {
      var host = new URL(origin).hostname;
      return host === "script.google.com" ||
        host === "googleusercontent.com" ||
        host.endsWith(".googleusercontent.com") ||
        host === "localhost" ||
        host === "127.0.0.1";
    } catch (error) {
      return false;
    }
  }

  function showSuccess() {
    form.hidden = true;
    document.getElementById("form-error").hidden = true;
    var success = document.getElementById("form-success");
    success.hidden = false;
    document.getElementById("form-status").textContent = t.savedStatus;
    success.focus();
  }

  function showError(message) {
    var box = document.getElementById("form-error");
    box.querySelector("p").textContent = message;
    box.hidden = false;
    document.getElementById("form-success").hidden = true;
  }

  function hideBanners() {
    document.getElementById("form-error").hidden = true;
    document.getElementById("form-success").hidden = true;
  }

  function setFieldError(id, message) {
    var field = document.getElementById(id);
    var error = document.getElementById(id + "-error");
    if (message) {
      field.setAttribute("aria-invalid", "true");
      error.textContent = message;
      return false;
    }
    field.removeAttribute("aria-invalid");
    error.textContent = "";
    return true;
  }

  function validContact(value) {
    if (value.length < 3 || value.length > 120) return false;
    if (value.charAt(0) === "@") return /^@[A-Za-z0-9_]{3,}$/.test(value);
    if (/t\.me\//i.test(value)) return value.length >= 8;
    if (value.indexOf("@") !== -1) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    }
    var digits = value.replace(/\D/g, "");
    if (digits.length >= 7 && /^[+\d()\s-]+$/.test(value)) return true;
    return value.length >= 5;
  }

  function clean(value) {
    return String(value || "").replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim();
  }

  function cleanTask(value) {
    return String(value || "").replace(/\u0000/g, "").replace(/\r\n/g, "\n").trim();
  }

  function nonce() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return String(Date.now()) + Math.random().toString(16).slice(2);
  }

})();
