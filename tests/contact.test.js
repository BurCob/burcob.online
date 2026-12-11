"use strict";
// npm test   (nodemailer підміняється, мережі немає)
const test = require("node:test");
const assert = require("node:assert");
const Module = require("node:module");

const sent = [];
let failNext = false;
const realLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === "nodemailer") {
    return {
      createTransport: (opts) => ({
        sendMail: async (mail) => {
          if (failNext) throw new Error("smtp down");
          sent.push({ opts, mail });
        }
      })
    };
  }
  return realLoad.call(this, request, parent, isMain);
};
const handler = require("../api/contact.js");

function call({ method = "POST", origin = "https://www.burcob.online", body, ip = "1.1.1.1", headers = {} } = {}) {
  const req = { method, headers: { origin, "x-forwarded-for": ip, "accept-language": "uk", ...headers }, body };
  const res = {
    headers: {},
    statusCode: 0,
    setHeader(k, v) { this.headers[k] = v; },
    end(b) { this.body = b ? JSON.parse(b) : null; }
  };
  return handler(req, res).then(() => res);
}
const good = { name: "Олена", email: "olena@example.com", need: "Сайт", budget: "", message: "Потрібен лендінг", locale: "uk" };
function reset() {
  sent.length = 0; failNext = false;
  handler._internals.buckets.clear();
  process.env.SMTP_USER = "admin@burcob.online";
  process.env.SMTP_PASS = "x";
  delete process.env.MAIL_TO; delete process.env.SMTP_HOST; delete process.env.SMTP_PORT;
}

test("успіх: Reply-To клієнта, тема з іменем і джерелом, Zoho за замовчуванням", async () => {
  reset();
  const r = await call({ body: good });
  assert.strictEqual(r.statusCode, 200);
  assert.deepStrictEqual(r.body, { ok: true });
  assert.strictEqual(sent.length, 1);
  const { opts, mail } = sent[0];
  assert.strictEqual(opts.host, "smtp.zoho.eu");
  assert.strictEqual(opts.port, 465);
  assert.strictEqual(opts.secure, true);
  assert.strictEqual(mail.to, "admin@burcob.online");
  assert.strictEqual(mail.replyTo.address, "olena@example.com");
  assert.ok(mail.subject.includes("Олена") && mail.subject.includes("burcob.online"));
  assert.strictEqual(mail.from.address, "admin@burcob.online");
});

test("MAIL_TO і SMTP_HOST з середовища", async () => {
  reset();
  process.env.MAIL_TO = "team@burcob.online"; process.env.SMTP_HOST = "smtp.example.com"; process.env.SMTP_PORT = "587";
  await call({ body: good });
  assert.strictEqual(sent[0].mail.to, "team@burcob.online");
  assert.strictEqual(sent[0].opts.host, "smtp.example.com");
  assert.strictEqual(sent[0].opts.secure, false);
});

test("honeypot: успіх без листа", async () => {
  reset();
  const r = await call({ body: { ...good, company_website: "http://spam" } });
  assert.strictEqual(r.statusCode, 200);
  assert.strictEqual(sent.length, 0);
});

test("header injection вилучається з імені, теми та потреби", async () => {
  reset();
  await call({ body: { ...good, name: "Ivan\r\nBcc: evil@x.com", need: "a\nb" } });
  const m = sent[0].mail;
  assert.ok(!/[\r\n]/.test(m.subject));
  assert.ok(!/[\r\n]/.test(m.replyTo.name));
  const r = await call({ body: { ...good, email: "a@b.com\r\nBcc: evil@x.com" }, ip: "2.2.2.2" });
  assert.strictEqual(r.statusCode, 400);
});

test("валідація: порожні поля, email, довжини, типи", async () => {
  reset();
  for (const [body, code] of [
    [{ ...good, name: "" }, 400], [{ ...good, message: "  " }, 400], [{ ...good, email: "nope" }, 400],
    [{ ...good, message: "x".repeat(5001) }, 400], [{ ...good, need: "x".repeat(201) }, 400],
    [{ ...good, name: 5 }, 400], [[1], 400]
  ]) {
    const r = await call({ body });
    assert.strictEqual(r.statusCode, code);
    assert.strictEqual(r.body.ok, false);
  }
  assert.strictEqual(sent.length, 0);
});

test("origin: чужий і відсутній — 403; прев'ю Vercel проєкту — ок", async () => {
  reset();
  assert.strictEqual((await call({ body: good, origin: "https://evil.example" })).statusCode, 403);
  assert.strictEqual((await call({ body: good, origin: "https://burcob.online.evil.com" })).statusCode, 403);
  assert.strictEqual((await call({ body: good, origin: "" })).statusCode, 403);
  assert.strictEqual((await call({ body: good, origin: "https://burcob-online-git-hero-3d-kestrel-antony-s-projects9.vercel.app", ip: "3.3.3.3" })).statusCode, 200);
});

test("метод не POST — 405", async () => {
  reset();
  assert.strictEqual((await call({ method: "GET" })).statusCode, 405);
});

test("rate limit: 5 заявок із однієї адреси, інтервал між заявками", async () => {
  reset();
  const orig = Date.now;
  let t = 1_000_000;
  Date.now = () => t;
  try {
    for (let i = 0; i < 5; i++) { assert.strictEqual((await call({ body: good })).statusCode, 200); t += 10_000; }
    const r = await call({ body: good });
    assert.strictEqual(r.statusCode, 429);
    assert.ok(r.headers["Retry-After"]);
    reset();
    assert.strictEqual((await call({ body: good })).statusCode, 200);
    assert.strictEqual((await call({ body: good })).statusCode, 429); // менше 8 с
  } finally { Date.now = orig; }
});

test("немає SMTP змінних: 503, зрозумілий код, лист не йде", async () => {
  reset();
  delete process.env.SMTP_PASS;
  const orig = console.error; let logged = "";
  console.error = (...a) => { logged += a.join(" "); };
  const r = await call({ body: good });
  console.error = orig;
  assert.strictEqual(r.statusCode, 503);
  assert.strictEqual(r.body.code, "unavailable");
  assert.ok(logged.includes("SMTP_PASS"));
  assert.strictEqual(sent.length, 0);
});

test("помилка SMTP: 502 без витоку деталей", async () => {
  reset();
  failNext = true;
  const orig = console.error; console.error = () => {};
  const r = await call({ body: good });
  console.error = orig;
  assert.strictEqual(r.statusCode, 502);
  assert.ok(!JSON.stringify(r.body).includes("smtp down"));
});
