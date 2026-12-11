"use strict";

/**
 * POST /api/contact — заявка з форми на сайті → лист на пошту команди.
 *
 * Змінні середовища (Vercel → Settings → Environment Variables), секретів у репозиторії немає:
 *   SMTP_USER  — адреса, від імені якої йде лист (admin@burcob.online), обов'язкова
 *   SMTP_PASS  — пароль застосунку Zoho для цієї скриньки, обов'язкова
 *   SMTP_HOST  — за замовчуванням smtp.zoho.eu
 *   SMTP_PORT  — за замовчуванням 465 (SSL); для 587 вмикається STARTTLS
 *   MAIL_TO    — куди надсилати заявки, за замовчуванням admin@burcob.online
 *   CONTACT_ALLOWED_ORIGINS — необов'язково: додаткові origin через кому
 *
 * Захист: honeypot company_website, перевірка Origin, ліміт запитів, серверна валідація,
 * вилучення керівних символів (захист від header injection).
 */

const nodemailer = require("nodemailer");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_TO = "admin@burcob.online";
const DEFAULT_HOST = "smtp.zoho.eu";
const SOURCE = "burcob.online";
const MAX_BODY_BYTES = 20000;

const WINDOW_MS = 30 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const MIN_GAP_MS = 8 * 1000;
const buckets = new Map();

const MESSAGES = {
  uk: {
    invalidJson: "Не вдалося прочитати дані форми. Спробуй ще раз.",
    invalidFields: "Перевір обов’язкові поля.",
    invalidEmail: "Введи коректну адресу електронної пошти.",
    invalidForm: "Некоректні дані форми.",
    forbidden: "Запит відхилено.",
    rateLimited: "Забагато заявок. Спробуй трохи пізніше.",
    unavailable: "Не вдалося надіслати заявку. Напиши нам на пошту або в Telegram."
  },
  en: {
    invalidJson: "The form data could not be read. Please try again.",
    invalidFields: "Please check the required fields.",
    invalidEmail: "Enter a valid email address.",
    invalidForm: "Invalid form data.",
    forbidden: "Request rejected.",
    rateLimited: "Too many requests. Please try again in a little while.",
    unavailable: "Could not send your request. Please email or message us on Telegram."
  }
};

/** Один рядок: без переводів рядка й керівних символів. */
function oneLine(value) {
  return String(value)
    .replace(/[\u0000-\u001f\u007f\u0085\u2028\u2029]+/g, " ")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

/** Багаторядковий текст: лишаємо \n і \t, решту керівних символів прибираємо. */
function cleanText(value) {
  return String(value)
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u0085\u2028\u2029]/g, "")
    .trim();
}

function localeFrom(payloadLocale, header) {
  if (payloadLocale === "uk" || payloadLocale === "en") return payloadLocale;
  const tags = String(header || "").toLowerCase().split(",").map((p) => p.split(";")[0].trim());
  for (const tag of tags) {
    if (tag.startsWith("uk") || tag.startsWith("ua")) return "uk";
    if (tag.startsWith("en")) return "en";
  }
  return "uk";
}

function clientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  const first = typeof fwd === "string" ? fwd.split(",")[0].trim() : "";
  return first || String(req.headers["x-real-ip"] || "").trim() || "unknown";
}

function rateLimit(key, now) {
  if (buckets.size > 5000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }
  const cur = buckets.get(key);
  if (!cur || cur.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS, last: now });
    return { ok: true, retryAfter: 0 };
  }
  if (cur.count >= MAX_PER_WINDOW || now - cur.last < MIN_GAP_MS) {
    return { ok: false, retryAfter: Math.max(1, Math.ceil((cur.resetAt - now) / 1000)) };
  }
  cur.count += 1;
  cur.last = now;
  return { ok: true, retryAfter: 0 };
}

function originAllowed(req) {
  const raw = req.headers.origin || req.headers.referer;
  if (!raw) return false;
  let url;
  try {
    url = new URL(raw);
  } catch (e) {
    return false;
  }
  const host = url.hostname.toLowerCase();
  if (host === "www.burcob.online" || host === "burcob.online") return url.protocol === "https:";
  // прев'ю Vercel цього проєкту
  if (/^burcob-online(-[a-z0-9-]+)?\.vercel\.app$/.test(host)) return url.protocol === "https:";
  const extra = String(process.env.CONTACT_ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return extra.includes(url.origin.toLowerCase());
}

function send(res, status, body, headers) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  if (headers) for (const k of Object.keys(headers)) res.setHeader(k, headers[k]);
  res.end(JSON.stringify(body));
}

function fail(res, locale, key, status, extra) {
  send(res, status, { ok: false, code: key, error: MESSAGES[locale][key] }, extra);
}

function readBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === "string") return Promise.resolve(req.body);
    if (Buffer.isBuffer(req.body)) return Promise.resolve(req.body.toString("utf8"));
    return Promise.resolve(req.body); // уже розібраний об'єкт
  }
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error("too large"));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function makeTransport() {
  const port = Number(process.env.SMTP_PORT) || 465;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || DEFAULT_HOST,
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000
  });
}

async function handler(req, res) {
  if (req.method !== "POST") {
    return send(res, 405, { ok: false, code: "method", error: "Method not allowed" }, { Allow: "POST" });
  }

  const headerLocale = localeFrom(null, req.headers["accept-language"]);

  if (!originAllowed(req)) {
    return fail(res, headerLocale, "forbidden", 403);
  }

  let payload;
  try {
    const raw = await readBody(req);
    payload = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch (e) {
    return fail(res, headerLocale, "invalidJson", 400);
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return fail(res, headerLocale, "invalidForm", 400);
  }

  const locale = localeFrom(payload.locale, req.headers["accept-language"]);

  // honeypot: бот заповнив приховане поле — вдаємо успіх і нічого не шлемо
  const honey = payload.company_website;
  if (typeof honey === "string" && honey.trim()) return send(res, 200, { ok: true });
  if (honey !== undefined && honey !== null && typeof honey !== "string") {
    return fail(res, locale, "invalidForm", 400);
  }

  for (const key of ["name", "email", "need", "budget", "message"]) {
    const v = payload[key];
    if (v !== undefined && v !== null && typeof v !== "string") return fail(res, locale, "invalidForm", 400);
  }

  const name = oneLine(payload.name || "");
  const email = String(payload.email || "").trim();
  const need = oneLine(payload.need || "");
  const budget = oneLine(payload.budget || "");
  const message = cleanText(payload.message || "");
  const page = payload.page === "en" ? "/en/" : "/";

  if (!name || !email || !message || name.length > 100 || email.length > 254 || message.length > 5000) {
    return fail(res, locale, "invalidFields", 400);
  }
  if (!EMAIL_PATTERN.test(email) || /[\u0000-\u001f\u007f<>,;"]/.test(email)) {
    return fail(res, locale, "invalidEmail", 400);
  }
  if (need.length > 200 || budget.length > 100) {
    return fail(res, locale, "invalidForm", 400);
  }

  // ліміт рахуємо лише для коректних заявок, щоб помилки валідації не блокували людину
  const limit = rateLimit(clientIp(req), Date.now());
  if (!limit.ok) {
    return fail(res, locale, "rateLimited", 429, { "Retry-After": String(limit.retryAfter) });
  }

  const user = (process.env.SMTP_USER || "").trim();
  const pass = process.env.SMTP_PASS || "";
  const to = (process.env.MAIL_TO || "").trim() || DEFAULT_TO;
  if (!user || !pass) {
    console.error("[contact] SMTP_USER або SMTP_PASS не задано у змінних середовища — лист не надіслано.");
    return fail(res, locale, "unavailable", 503);
  }
  if (!EMAIL_PATTERN.test(to) || !EMAIL_PATTERN.test(user)) {
    console.error("[contact] MAIL_TO або SMTP_USER не є коректною адресою.");
    return fail(res, locale, "unavailable", 503);
  }

  const subject = oneLine(`Заявка з ${SOURCE} — ${name}`).slice(0, 150);
  const text = [
    `Нова заявка з ${SOURCE} (${page}, мова форми: ${locale})`,
    "",
    `Ім’я: ${name}`,
    `Email: ${email}`,
    "",
    "Що потрібно:",
    need || "не вказано",
    "",
    "Орієнтовний бюджет:",
    budget || "не вказано",
    "",
    "Опис задачі:",
    message
  ].join("\n");

  try {
    await makeTransport().sendMail({
      from: { name: "burcob.online", address: user },
      to,
      replyTo: { name, address: email },
      subject,
      text
    });
    return send(res, 200, { ok: true });
  } catch (error) {
    console.error("[contact] помилка SMTP:", error && error.message ? error.message : error);
    return fail(res, locale, "unavailable", 502);
  }
}

module.exports = handler;
module.exports._internals = { oneLine, cleanText, rateLimit, originAllowed, buckets };
