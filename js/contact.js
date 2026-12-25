// v15.0: форма заявки → POST /api/contact (лист на пошту команди)
(function () {
  "use strict";
  var form = document.querySelector("[data-contact-form]");
  if (!form) return;
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var d = form.dataset;
  var status = form.querySelector(".cform-status");
  var fallback = form.querySelector(".cform-fallback");
  var submit = form.querySelector(".cform-submit");
  var submitLabel = submit.textContent;
  var busy = false;

  function field(name) { return form.elements[name]; }
  function setError(input, text) {
    var label = input.closest(".cform-field");
    var old = label.querySelector(".cform-error");
    if (old) old.remove();
    input.removeAttribute("aria-invalid");
    input.removeAttribute("aria-describedby");
    label.classList.remove("is-error");
    if (!text) return;
    var el = document.createElement("small");
    el.className = "cform-error";
    el.id = "cform-err-" + input.name;
    el.textContent = text;
    label.appendChild(el);
    label.classList.add("is-error");
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", el.id);
  }
  function check(input) {
    var v = input.value.trim();
    var msg = "";
    if (input.name === "name" && !v) msg = d.eName;
    if (input.name === "email") {
      if (!v) msg = d.eEmailReq;
      else if (!EMAIL.test(v)) msg = d.eEmail;
    }
    if (input.name === "message" && !v) msg = d.eMsg;
    setError(input, msg);
    return !msg;
  }
  function show(kind, text, withFallback) {
    status.hidden = !text;
    status.textContent = text || "";
    status.className = "cform-status" + (kind ? " is-" + kind : "");
    fallback.hidden = !withFallback;
  }

  ["name", "email", "message"].forEach(function (n) {
    var el = field(n);
    el.addEventListener("blur", function () { check(el); });
    el.addEventListener("input", function () { if (el.closest(".is-error")) check(el); });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (busy) return;
    var ok = true, first = null;
    ["name", "email", "message"].forEach(function (n) {
      var el = field(n);
      if (!check(el)) { ok = false; if (!first) first = el; }
    });
    if (!ok) { first.focus(); return; }

    busy = true;
    submit.disabled = true;
    submit.textContent = d.msgSending;
    show("", "", false);

    var payload = {
      name: field("name").value,
      email: field("email").value,
      need: field("need").value,
      budget: field("budget").value,
      message: field("message").value,
      company_website: field("company_website").value,
      locale: d.lang,
      page: d.lang,
      pageUrl: location.href
    };
    var controller = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (controller) controller.abort(); }, 20000);

    fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept-Language": d.lang },
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined
    })
      .then(function (res) {
        return res.json().catch(function () { return null; }).then(function (data) { return { res: res, data: data }; });
      })
      .then(function (r) {
        if (r.res.ok && r.data && r.data.ok) {
          form.reset();
          show("ok", d.msgOk, false);
          return;
        }
        // помилки валідації й ліміт — текст сервера; решта — запасні контакти
        var soft = r.res.status === 400 || r.res.status === 429;
        if (soft && r.data && r.data.error) show("err", r.data.error, false);
        else show("err", d.msgErr, true);
      })
      .catch(function () { show("err", d.msgErr, true); })
      .then(function () {
        clearTimeout(timer);
        busy = false;
        submit.disabled = false;
        submit.textContent = submitLabel;
      });
  });
})();
