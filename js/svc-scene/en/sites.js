/* Згенеровано tools/svc-scene-i18n/build.py з ../sites.js — не редагувати вручну. */
/* Вигаданий клієнтський сайт для сцени: квіткова крамниця «пелюстка».
   Усі «фото» — векторні сцени (SVG), іконки — інлайн SVG. Без растрів. */
export const BRAND = { rose: "#d94f8a", rose2: "#f27fae", pink: "#ffc2d6", blush: "#ffe3e8", butter: "#ffc83d", butterPale: "#fff3c9", sage: "#7fb685", leaf: "#3f8f63", mint: "#d9f0e1", lav: "#b9a6f0", lavPale: "#ece6fd", plum: "#2a2230", cream: "#fff6ee" };
const B = BRAND;
let gid = 0;

const leaf = (x, y, l, rot, c = B.leaf) => '<path transform="translate(' + x + " " + y + ") rotate(" + rot + ')" d="M0 0Q' + l * 0.5 + " " + -l * 0.32 + " " + l + " 0Q" + l * 0.5 + " " + l * 0.32 + ' 0 0Z" fill="' + c + '"/>';
const stem = (x1, y1, x2, y2, c = B.leaf, w = 2) => '<path d="M' + x1 + " " + y1 + "Q" + (x1 + x2) / 2 + " " + ((y1 + y2) / 2 + 3) + " " + x2 + " " + y2 + '" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" fill="none"/>';
const peony = (x, y, r, a = B.rose, b = B.rose2, c = B.pink) => {
  let s = "";
  for (let i = 0; i < 7; i++) { const t = (i / 7) * 6.283; s += '<circle cx="' + (x + Math.cos(t) * r * 0.56).toFixed(1) + '" cy="' + (y + Math.sin(t) * r * 0.56).toFixed(1) + '" r="' + (r * 0.5).toFixed(1) + '" fill="' + a + '"/>'; }
  for (let i = 0; i < 6; i++) { const t = (i / 6) * 6.283 + 0.4; s += '<circle cx="' + (x + Math.cos(t) * r * 0.3).toFixed(1) + '" cy="' + (y + Math.sin(t) * r * 0.3).toFixed(1) + '" r="' + (r * 0.4).toFixed(1) + '" fill="' + b + '"/>'; }
  s += '<circle cx="' + x + '" cy="' + y + '" r="' + (r * 0.34).toFixed(1) + '" fill="' + c + '"/><path d="M' + (x - r * 0.18) + " " + (y + r * 0.05) + "a" + r * 0.2 + " " + r * 0.2 + ' 0 1 1 ' + r * 0.3 + ' 0" stroke="' + b + '" stroke-width="' + Math.max(0.8, r * 0.06).toFixed(1) + '" fill="none" stroke-linecap="round"/>';
  return s;
};
const daisy = (x, y, r, p = "#fff", c = B.butter) => {
  let s = "";
  for (let i = 0; i < 10; i++) s += '<ellipse transform="translate(' + x + " " + y + ") rotate(" + i * 36 + ')" cx="0" cy="' + (-r * 0.62).toFixed(1) + '" rx="' + (r * 0.2).toFixed(1) + '" ry="' + (r * 0.42).toFixed(1) + '" fill="' + p + '"/>';
  return s + '<circle cx="' + x + '" cy="' + y + '" r="' + (r * 0.3).toFixed(1) + '" fill="' + c + '"/>';
};
const tulip = (x, y, s, c, c2) => '<g transform="translate(' + x + " " + y + ')"><path d="M' + -s * 0.62 + " " + -s * 0.9 + "Q" + -s * 0.78 + " " + s * 0.15 + " 0 " + s * 0.25 + "Q" + s * 0.78 + " " + s * 0.15 + " " + s * 0.62 + " " + -s * 0.9 + "L" + s * 0.3 + " " + -s * 0.5 + " 0 " + -s + " " + -s * 0.3 + " " + -s * 0.5 + 'Z" fill="' + c + '"/><path d="M' + -s * 0.3 + " " + -s * 0.5 + " 0 " + -s + " " + s * 0.3 + " " + -s * 0.5 + "Q" + s * 0.38 + " " + s * 0.12 + " 0 " + s * 0.25 + "Q" + -s * 0.38 + " " + s * 0.12 + " " + -s * 0.3 + " " + -s * 0.5 + 'Z" fill="' + c2 + '"/></g>';
const spark = (x, y, s, c) => '<path d="M' + x + " " + (y - s) + "Q" + x + " " + y + " " + (x + s) + " " + y + "Q" + x + " " + y + " " + x + " " + (y + s) + "Q" + x + " " + y + " " + (x - s) + " " + y + "Q" + x + " " + y + " " + x + " " + (y - s) + 'Z" fill="' + c + '"/>';
const petal = (x, y, rot, c) => '<ellipse transform="translate(' + x + " " + y + ") rotate(" + rot + ')" rx="4" ry="2.2" fill="' + c + '"/>';
const wrap = (cx, top, bot, w, c1, c2, bow = B.rose) =>
  '<path d="M' + (cx - w / 2) + " " + top + "L" + (cx + w / 2) + " " + top + "L" + (cx + w * 0.15) + " " + bot + "L" + (cx - w * 0.15) + " " + bot + 'Z" fill="' + c1 + '"/><path d="M' + (cx - w / 2) + " " + top + "L" + (cx + w * 0.12) + " " + (top + 3) + "L" + (cx - w * 0.15) + " " + bot + 'Z" fill="' + c2 + '"/>' +
  '<ellipse cx="' + (cx - w * 0.13) + '" cy="' + (top + (bot - top) * 0.5) + '" rx="' + w * 0.15 + '" ry="' + w * 0.07 + '" transform="rotate(-20 ' + (cx - w * 0.13) + " " + (top + (bot - top) * 0.5) + ')" fill="' + bow + '"/><ellipse cx="' + (cx + w * 0.13) + '" cy="' + (top + (bot - top) * 0.5) + '" rx="' + w * 0.15 + '" ry="' + w * 0.07 + '" transform="rotate(20 ' + (cx + w * 0.13) + " " + (top + (bot - top) * 0.5) + ')" fill="' + bow + '"/><circle cx="' + cx + '" cy="' + (top + (bot - top) * 0.5) + '" r="' + w * 0.06 + '" fill="' + B.plum + '" opacity=".85"/>';
const dots = (pts, c = "#fff") => pts.map(([x, y, r]) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>').join("");
const svg = (cls, w, h, body, defs = "") => '<svg class="' + cls + '" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' + (defs ? "<defs>" + defs + "</defs>" : "") + body + "</svg>";

/* hero: великий букет у пакованні, сонце, листя, іскри, пелюстки */
export const heroArt = (cls = "svcs-art") => {
  const id = "hg" + ++gid;
  const defs = '<linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe2cf"/><stop offset="1" stop-color="#f9b9d3"/></linearGradient>';
  const body =
    '<rect width="224" height="140" fill="url(#' + id + ')"/>' +
    '<circle cx="178" cy="36" r="30" fill="' + B.butter + '" opacity=".92"/><circle cx="36" cy="108" r="36" fill="' + B.lav + '" opacity=".6"/><circle cx="204" cy="120" r="28" fill="' + B.sage + '" opacity=".55"/>' +
    '<rect x="0" y="122" width="224" height="18" fill="' + B.cream + '" opacity=".9"/><ellipse cx="112" cy="124" rx="40" ry="4" fill="' + B.plum + '" opacity=".14"/>' +
    leaf(112, 98, 50, -150) + leaf(112, 98, 50, -30) + leaf(112, 100, 44, -120, B.sage) + leaf(112, 100, 44, -60, B.sage) + leaf(112, 104, 36, -178) + leaf(112, 104, 36, -2) +
    stem(112, 100, 84, 70) + stem(112, 100, 140, 68) + stem(112, 100, 112, 58) +
    wrap(112, 92, 138, 62, "#fffaf3", B.blush) +
    daisy(80, 66, 12) + daisy(146, 64, 12) + daisy(98, 46, 10, "#fff", B.butter) +
    tulip(128, 44, 13, B.butter, "#ffdf80") + tulip(92, 82, 11, B.lav, "#d6caf8") +
    peony(112, 66, 21) + peony(88, 84, 14, "#c43f7c", B.rose2, B.pink) + peony(136, 84, 14, B.rose2, "#ffa6c7", "#ffd9e6") +
    dots([[68, 82, 2], [160, 80, 2], [74, 52, 1.6], [152, 48, 1.6], [120, 36, 1.8], [100, 34, 1.4], [62, 70, 1.4], [166, 66, 1.4]]) +
    spark(50, 30, 6, "#fff") + spark(196, 78, 5, "#fff") + spark(26, 64, 4, B.butter) + spark(200, 20, 4, "#fff") +
    petal(60, 100, -30, B.rose2) + petal(168, 104, 40, B.pink) + petal(40, 50, 20, B.rose) + petal(186, 52, -20, B.rose2);
  return svg(cls, 224, 140, body, defs);
};

/* картки товарів (150×60) */
export const cardArt = (kind, cls = "svcs-art") => {
  let bg, body = "";
  if (kind === "c1") {
    bg = "#ffc2d6";
    body = '<circle cx="118" cy="16" r="14" fill="' + B.butter + '" opacity=".85"/><circle cx="26" cy="46" r="22" fill="' + B.rose2 + '" opacity=".45"/>' + leaf(75, 44, 34, -160) + leaf(75, 44, 34, -20) + leaf(75, 46, 26, -120, B.sage) + leaf(75, 46, 26, -60, B.sage) + wrap(75, 38, 62, 42, "#fffaf3", B.blush) + peony(75, 24, 15) + peony(56, 34, 10, "#c43f7c", B.rose2, B.pink) + peony(94, 34, 10, B.rose2, "#ffa6c7", "#ffd9e6") + dots([[48, 18, 1.6], [102, 18, 1.6], [40, 30, 1.2], [110, 28, 1.2]]) + spark(24, 14, 5, "#fff");
  } else if (kind === "c2") {
    bg = "#ffe9a8";
    body = '<circle cx="30" cy="18" r="16" fill="' + B.sage + '" opacity=".5"/><circle cx="124" cy="42" r="20" fill="' + B.pink + '" opacity=".7"/>' + [[56, 24, B.rose, "#ff9dc0"], [68, 18, B.butter, "#ffe08a"], [82, 20, B.lav, "#d6caf8"], [94, 26, B.rose2, "#ffc0d8"], [75, 30, "#fff", "#f6e8ee"]].map(([x, y, c, c2]) => stem(x, y + 4, 75 + (x - 75) * 0.3, 52) + tulip(x, y, 9, c, c2)).join("") + leaf(75, 48, 24, -140) + leaf(75, 48, 24, -40) +
      '<path d="M62 38h26l-3 21H65z" fill="#d9f0e1" opacity=".92"/><path d="M63.5 46h23l-1.2 13H65z" fill="#9fd4c2" opacity=".75"/>' + spark(122, 12, 5, "#fff") + spark(30, 44, 4, "#fff");
  } else {
    bg = "#d6c9fa";
    body = '<circle cx="124" cy="16" r="14" fill="' + B.butter + '" opacity=".8"/><circle cx="24" cy="48" r="20" fill="' + B.lav + '" opacity=".7"/>' + [60, 68, 76, 84, 92].map((x, i) => stem(x, 52, 75 + (x - 75) * 1.5, 10 + (i % 2) * 4, B.leaf, 1.6) + [0, 1, 2, 3, 4, 5].map((j) => '<ellipse cx="' + (75 + (x - 75) * 1.5 + (j % 2 ? 1.5 : -1.5)).toFixed(1) + '" cy="' + (12 + (i % 2) * 4 + j * 4.4).toFixed(1) + '" rx="2.6" ry="1.8" fill="' + (j % 2 ? "#8f7be0" : "#a893ee") + '"/>').join("")).join("") +
      daisy(60, 34, 8) + daisy(92, 36, 8) + wrap(75, 40, 62, 40, "#f6f1ff", B.lavPale, B.rose) + dots([[48, 24, 1.4], [104, 20, 1.4]]) + spark(128, 40, 5, "#fff");
  }
  const id = "cg" + ++gid;
  return svg(cls, 150, 60, '<rect width="150" height="60" fill="' + bg + '"/>' + body);
};

export const flowerLogo = '<svg class="svcs-fl" viewBox="0 0 20 20" aria-hidden="true"><g fill="' + B.rose + '"><circle cx="10" cy="4.6" r="3.6"/><circle cx="15.1" cy="8.3" r="3.6"/><circle cx="13.2" cy="14.3" r="3.6"/><circle cx="6.8" cy="14.3" r="3.6"/><circle cx="4.9" cy="8.3" r="3.6"/></g><circle cx="10" cy="10" r="3.2" fill="' + B.butter + '"/></svg>';
export const stars = '<svg class="stars" viewBox="0 0 62 11" aria-hidden="true" fill="' + B.butter + '">' + [0, 1, 2, 3, 4].map((i) => '<polygon transform="translate(' + i * 12.5 + ' 0)" points="5.5,0.4 7.1,3.9 10.8,4.2 8,6.7 8.9,10.4 5.5,8.4 2.1,10.4 3,6.7 0.2,4.2 3.9,3.9"/>').join("") + "</svg>";
export const plus = '<i class="plus"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 2.2v7.6M2.2 6h7.6" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg></i>';
export const cartIcon = '<svg class="cart" viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 2.5h2l1.5 7.5h7l1.5-5.2H4.3" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6" cy="13" r="1.2" fill="#fff"/><circle cx="11.5" cy="13" r="1.2" fill="#fff"/></svg>';

export const REAL = {
  nav: '<div class="svcs-in real svcs-real-nav"><span class="svcs-logo">' + flowerLogo + '<b>petal</b></span><span class="svcs-links"><span>bouquets</span><span>weddings</span><span>delivery</span></span><span class="svcs-pill">' + cartIcon + "cart</span></div>",
  text: '<div class="svcs-in real svcs-hero"><span class="svcs-badge b-rose">seasonal bouquets</span><div class="svcs-h1">Bouquets that make <em>people smile</em></div><p class="svcs-p">Build a bouquet online — we’ll deliver it.</p><div class="svcs-act"><span class="svcs-cta">Order a bouquet</span>' + stars + "</div></div>",
  card: (n) => {
    const d = { c1: ["peonies", "hit", "b-rose"], c2: ["tulips", "new", "b-sage"], c3: ["wildflowers", "season", "b-butter"] }[n];
    return '<div class="svcs-in real svcs-card"><div class="pic">' + cardArt(n, "svcs-pa") + '<span class="svcs-badge ' + d[2] + '">' + d[1] + '</span></div><div class="meta"><span class="tt">' + d[0] + "</span>" + plus + "</div>" + stars + "</div>";
  },
};
export const phoneHTML = '<div class="svcs-ps"><div class="svcs-pnav"><span class="svcs-logo">' + flowerLogo + '<b>petal</b></span><i class="svcs-burg"></i></div><div class="svcs-pimg">' + heroArt("svcs-pa") + '<span class="svcs-badge b-rose">seasonal bouquets</span></div><div class="svcs-h1">Bouquets that make <em>people smile</em></div><span class="svcs-cta">Order a bouquet</span><div class="svcs-pc"><span class="th">' + cardArt("c1", "svcs-pa") + "</span>peonies" + plus + '</div><div class="svcs-pc"><span class="th">' + cardArt("c2", "svcs-pa") + "</span>tulips" + plus + "</div></div>";

/* burcob · жива сцена «Сайти та верстка» (HTML + CSS + GSAP).
   mountSvcScene(host, { gsap }) → { tl, frames, destroy }. Усе — DOM/SVG, без растрів і відео. */


const LAYOUTS = {
  land: {
    id: "land", W: 720, H: 560, u: 1, h1: "20px",
    kick: { x: 38, y: 12 }, label: { x: 30, y: 14, size: 124 },
    win: { x: 76, y: 164, w: 568, h: 372 }, wc: { w: 568, h: 344 },
    blocks: { nav: [20, 14, 528, 38], text: [20, 66, 294, 136], img: [328, 66, 220, 136], c1: [20, 218, 168, 110], c2: [200, 218, 168, 110], c3: [380, 218, 168, 110] },
    code: { win: { x: 14, y: 172, s: 0.64 }, ed: { x: 392, y: 170, w: 314, h: 236 } },
    done: { win: { x: 30, y: 168, s: 0.8 }, ph: { x: 528, y: 196, s: 1 }, toast: { x: 512, y: 166 }, lock: { x: 40, y: 512 } },
    sw: {
      fly: [{ x: 520, y: 28, r: -12 }, { x: 590, y: 52, r: 8 }, { x: 660, y: 100, r: 12 }, { x: 10, y: 466, r: -9 }, { x: 654, y: 452, r: 13 }],
      code: [{ x: 500, y: 16, r: -10 }, { x: 566, y: 38, r: 8 }, { x: 640, y: 14, r: 12 }, { x: 40, y: 442, r: 8 }, { x: 112, y: 478, r: -6 }],
      row: [0, 1, 2, 3, 4].map((i) => ({ x: 270 + i * 46, y: 506, r: 0, s: 0.66 })),
    },
  },
  port: {
    id: "port", W: 400, H: 600, u: 0.72, h1: "20px",
    kick: { x: 28, y: 24 }, label: { x: 22, y: 30, size: 74 },
    win: { x: 28, y: 118, w: 344, h: 330 }, wc: { w: 344, h: 302 },
    blocks: { nav: [12, 10, 320, 30], text: [12, 48, 198, 152], img: [218, 48, 114, 152], c1: [12, 210, 100, 84], c2: [122, 210, 100, 84], c3: [232, 210, 100, 84] },
    code: { win: { x: 97, y: 112, s: 0.6 }, ed: { x: 20, y: 296, w: 360, h: 236 } },
    done: { win: { x: 22, y: 124, s: 0.72 }, ph: { x: 238, y: 268, s: 0.8 }, toast: { x: 232, y: 228 }, lock: { x: 26, y: 552 } },
    sw: {
      fly: [{ x: 286, y: 6, r: -10 }, { x: 328, y: 26, r: 9 }, { x: 352, y: 82, r: 12 }, { x: 8, y: 470, r: -9 }, { x: 340, y: 486, r: 13 }],
      code: [{ x: 236, y: 8, r: -10 }, { x: 290, y: 26, r: 8 }, { x: 344, y: 8, r: 12 }, { x: 8, y: 128, r: -8 }, { x: 346, y: 130, r: 10 }],
      row: [0, 1, 2, 3, 4].map((i) => ({ x: 224 + i * 32, y: 550, r: 0, s: 0.52 })),
    },
  },
};

const STAGES = [
  { kick: "— wireframe / 01", label: "wireframe." },
  { kick: "— blocks / 02", label: "blocks." },
  { kick: "— colours / 03", label: "colours." },
  { kick: "— code / 04", label: "code." },
  { kick: "— done / 05", label: "done." },
];
const NAMES = { nav: "header · 12 col.", text: "text · 7 col.", img: "photo · 5 col.", c1: "card · 4 col.", c2: "card · 4 col.", c3: "card · 4 col." };
const SW = [[BRAND.rose, "#D94F8A"], [BRAND.butter, "#FFC83D"], [BRAND.sage, "#7FB685"], [BRAND.lav, "#B9A6F0"], [BRAND.plum, "#2A2230"]];

// код: [клас, текст, (колір для маленького свотча)]; теми як One Dark
const HTML = [
  [["k1", "<section"], ["k3", " "], ["k2", "class"], ["k4", "="], ["k6", '"hero"'], ["k1", ">"]],
  [["k3", "  "], ["k1", "<p"], ["k3", " "], ["k2", "class"], ["k4", "="], ["k6", '"tag"'], ["k1", ">"], ["k3", "seasonal bouquets"], ["k1", "</p>"]],
  [["k3", "  "], ["k1", "<h1>"], ["k3", "Bouquets that make"]],
  [["k3", "    people smile"], ["k1", "</h1>"]],
  [["k3", "  "], ["k1", "<a"], ["k3", " "], ["k2", "class"], ["k4", "="], ["k6", '"btn"'], ["k3", " "], ["k2", "href"], ["k4", "="], ["k6", '"#order"'], ["k1", ">"]],
  [["k3", "    Order a bouquet"], ["k1", "</a>"]],
  [["k1", "</section>"]],
];
const CSS = [
  [["k7", ".hero"], ["k3", " "], ["k4", "{"]],
  [["k3", "  "], ["k2", "background"], ["k4", ": "], ["k5", "#ffe3e8", "#ffe3e8"], ["k4", ";"]],
  [["k3", "  "], ["k2", "font-family"], ["k4", ": "], ["k8", "Unbounded"], ["k4", ";"]],
  [["k4", "}"]],
  [["k7", ".btn"], ["k3", " "], ["k4", "{"]],
  [["k3", "  "], ["k2", "background"], ["k4", ": "], ["k5", "#d94f8a", "#d94f8a"], ["k4", ";"]],
  [["k3", "  "], ["k2", "border-radius"], ["k4", ": "], ["k5", "999px"], ["k4", ";"]],
  [["k4", "}"]],
];

const bar = (w, cls = "") => '<i class="svcs-bar ' + cls + '" style="width:' + w + '"></i>';

function blockHTML(name) {
  let ph = "", real = "";
  if (name === "nav") {
    ph = '<div class="svcs-in ph svcs-row" style="padding:0 calc(var(--u)*12px)"><i class="svcs-sq"></i>' + bar("calc(var(--u)*34px)") + bar("calc(var(--u)*34px)") + bar("calc(var(--u)*34px)") + '<i class="svcs-bar btn" style="margin:0 0 0 auto;width:calc(var(--u)*46px);height:calc(var(--u)*16px)"></i></div>';
    real = REAL.nav;
  } else if (name === "text") {
    ph = '<div class="svcs-in ph">' + bar("88%", "h") + bar("58%", "h") + bar("78%") + bar("calc(var(--u)*96px)", "btn") + "</div>";
    real = REAL.text;
  } else if (name === "img") {
    ph = '<svg class="svcs-x" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="0" y1="0" x2="100" y2="100" vector-effect="non-scaling-stroke"/><line x1="100" y1="0" x2="0" y2="100" vector-effect="non-scaling-stroke"/></svg>';
    real = heroArt("svcs-art");
  } else {
    ph = '<div class="svcs-in ph"><div class="svcs-pic">' + cardArt(name, "svcs-art") + "</div>" + bar("72%") + bar("46%") + "</div>";
    real = REAL.card(name);
  }
  return '<div class="svcs-blk b-' + name + '" data-n="' + name + '"><i class="svcs-fill"></i><i class="svcs-ol"></i>' + ph + real + '<i class="svcs-h a"></i><i class="svcs-h b"></i><i class="svcs-h c"></i><i class="svcs-h d"></i><span class="svcs-chip">' + NAMES[name] + "</span></div>";
}

function codeHTML(lines) {
  const esc = (ch) => ch.replace("<", "&lt;").replace(">", "&gt;");
  return lines.map((ln, i) => '<div class="svcs-ln"><em>' + (i + 1) + "</em><span>" + ln.map(([c, t, sw]) => (sw ? '<span class="svcs-ch sw" style="background:' + sw + '"></span>' : "") + [...t].map((ch) => '<span class="svcs-ch ' + c + '">' + esc(ch) + "</span>").join("")).join("") + "</span></div>").join("");
}

export function mountSvcScene(host, opts = {}) {
  const gsap = opts.gsap || window.gsap;
  const html = document.documentElement;
  const reduce = () => (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) || html.classList.contains("anim-off");
  let L = null, tl = null, root = null, stg = null, k = 1, R = null, ro = null, io = null, killed = false, floatTw = [], bobTw = [];
  const api = { tl: null, frames: [], destroy, seek, layout: () => L && L.id };

  function pick() { return host.clientWidth < 520 ? LAYOUTS.port : LAYOUTS.land; }

  function build() {
    if (tl) tl.kill();
    floatTw.forEach((t) => t.kill()); floatTw = [];
    L = pick();
    const W = L.W, H = L.H;
    host.innerHTML = "";
    root = document.createElement("div");
    root.className = "svcs " + (L.id === "port" ? "is-port" : "is-land");
    root.setAttribute("role", "img");
    root.setAttribute("aria-label", "Animation: how a site is made: wireframe, blocks, colours, code and a finished responsive landing page on a laptop and a phone.");
    root.style.setProperty("--u", L.u);
    root.style.setProperty("--h1", L.h1);
    const labH = Math.round(L.label.size * 1.3);
    const blocks = ["nav", "text", "img", "c1", "c2", "c3"];
    root.innerHTML =
      '<div class="svcs-stg" style="width:' + W + "px;height:" + H + 'px">' +
      '<div class="svcs-kickw" style="left:' + L.kick.x + "px;top:" + L.kick.y + "px;width:" + (W - L.kick.x * 2) + 'px">' + STAGES.map((s) => '<div class="svcs-kick">' + s.kick + "</div>").join("") + "</div>" +
      '<div class="svcs-labw" style="left:' + L.label.x + "px;top:" + L.label.y + "px;width:" + (W - L.label.x) + "px;height:" + labH + "px;font-size:" + L.label.size + 'px">' + STAGES.map((s) => '<div class="svcs-lab">' + s.label + "</div>").join("") + "</div>" +
      '<div class="svcs-dev">' +
      '<div class="svcs-win" style="width:' + L.win.w + "px;height:" + L.win.h + 'px"><i class="svcs-bezel"></i><div class="svcs-scr"><div class="svcs-chrome"><i></i><i></i><i></i><b></b></div><div class="svcs-wc" style="width:' + L.wc.w + "px;height:" + L.wc.h + 'px">' + blocks.map(blockHTML).join("") + '</div></div><i class="svcs-base"></i></div>' +
      '<div class="svcs-ph">' + phoneHTML + '' +
      "</div>" +
      SW.map(([c, h]) => '<div class="svcs-sw" style="--c:' + c + '"><div class="svcs-swi"><i style="background:' + c + '"></i><b>' + h + "</b></div></div>").join("") +
      '<div class="svcs-ed" style="width:' + L.code.ed.w + "px;height:" + L.code.ed.h + 'px"><div class="svcs-tabs"><span class="on">index.html</span><span>style.css</span></div><div class="svcs-code"><div class="svcs-pane pa">' + codeHTML(HTML) + '</div><div class="svcs-pane pb">' + codeHTML(CSS) + '</div></div></div>' +
      '<div class="svcs-lock"><span>burcob</span><small>sites and front-end</small></div>' +
      '<div class="svcs-toast">bouquet ordered</div>' +
      '<div class="svcs-ring"></div>' +
      '<div class="svcs-cur"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 2l17 8.2-7.4 2.1L9.6 20z" fill="#fbf5ec" stroke="#0f3b39" stroke-width="1.6" stroke-linejoin="round"/></svg><span>you</span></div>' +
      "</div>";
    host.appendChild(root);
    stg = root.querySelector(".svcs-stg");
    const q = (s) => root.querySelector(s), qa = (s) => [...root.querySelectorAll(s)];
    R = {
      kicks: qa(".svcs-kick"), labs: qa(".svcs-lab"), dev: q(".svcs-dev"), win: q(".svcs-win"), bezel: q(".svcs-bezel"), base: q(".svcs-base"), scr: q(".svcs-scr"),
      ph: q(".svcs-ph"), sws: qa(".svcs-sw"), ed: q(".svcs-ed"), lock: q(".svcs-lock"), toast: q(".svcs-toast"), ring: q(".svcs-ring"), cur: q(".svcs-cur"),
      blk: Object.fromEntries(blocks.map((n) => [n, q(".b-" + n)])),
      chars: qa(".svcs-ch"), paneA: q(".pa"), paneB: q(".pb"), tabs: qa(".svcs-tabs span"),
      caret: Object.assign(document.createElement("i"), { className: "svcs-caret" }),
    };
    R.nA = R.paneA.querySelectorAll(".svcs-ch").length;
    fit();
    buildTL();
    api.tl = tl; api.frames = frames;
  }

  function fit() {
    k = host.clientWidth / L.W;
    stg.style.transform = "scale(" + k + ")";
    root.style.height = L.H * k + "px";
  }

  let frames = [];
  const pos = (el, fx = 0.5, fy = 0.5) => {
    const r = el.getBoundingClientRect(), s = stg.getBoundingClientRect();
    return { x: (r.left + r.width * fx - s.left) / k, y: (r.top + r.height * fy - s.top) / k };
  };

  function reset() {
    const { W, H } = L;
    const all = R;
    gsap.set(all.labs, { yPercent: 115 }); gsap.set(all.labs[0], { yPercent: 0 });
    gsap.set(all.kicks, { yPercent: 130 }); gsap.set(all.kicks[0], { yPercent: 0 });
    gsap.set(all.win, { x: L.win.x, y: L.win.y, scale: 1 });
    gsap.set(all.bezel, { opacity: 0 }); gsap.set(all.base, { opacity: 0 });
    Object.values(all.blk).forEach((b) => {
      gsap.set(b, { x: 0, y: 0, left: L.blocks[b.dataset.n][0], top: L.blocks[b.dataset.n][1], width: 0, height: 0 });
      gsap.set(b.querySelector(".svcs-fill"), { opacity: 0, backgroundColor: "#e4e9e8" });
      gsap.set(b.querySelector(".svcs-ol"), { opacity: 1 });
      S(b.querySelectorAll(".svcs-h"), { opacity: 0 });
      gsap.set(b.querySelector(".svcs-chip"), { opacity: 0 });
      S(b.querySelectorAll(".svcs-bar"), { scaleX: 0, backgroundColor: "#c6d0ce" });
      S(b.querySelectorAll(".svcs-sq"), { scale: 0, backgroundColor: "#c6d0ce" });
      S(b.querySelectorAll(".svcs-x"), { opacity: 0 });
      S(b.querySelectorAll(".svcs-art"), { opacity: 0, scale: 1 });
      S(b.querySelectorAll(".ph .svcs-pic"), { opacity: 0 });
      S(b.querySelectorAll(".real"), { opacity: 0 });
      S(b.querySelectorAll(".ph"), { opacity: 1 });
      S(b.querySelectorAll(".svcs-cta"), { borderRadius: 6, scale: 1 });
    });
    gsap.set(all.ph, { x: L.done.ph.x + 30, y: L.done.ph.y + 120, scale: L.done.ph.s, rotation: 6, opacity: 0 });
    all.sws.forEach((s, i) => gsap.set(s, { x: L.win.x + L.win.w / 2 - 23, y: L.win.y + L.win.h / 2 - 31, scale: 0.3, rotation: 0, opacity: 0 }));
    gsap.set(all.ed, { x: L.code.ed.x + 80, y: L.code.ed.y, opacity: 0 });
    gsap.set(all.lock, { x: L.done.lock.x, y: L.done.lock.y, opacity: 0 });
    gsap.set(all.toast, { x: L.done.toast.x, y: L.done.toast.y + 10, opacity: 0, scale: 0.9 });
    gsap.set(all.cur, { x: W - 40, y: L.win.y + 180, opacity: 0 });
    gsap.set(all.ring, { x: 0, y: 0, opacity: 0, scale: 0.3 });
    all.chars.forEach((c) => c.classList.remove("on"));
    gsap.set(all.paneA, { opacity: 1 }); gsap.set(all.paneB, { opacity: 0 });
    all.tabs[0].classList.add("on"); all.tabs[1].classList.remove("on");
    all.caret.remove(); lastN = 0;
  }
  let lastN = 0;
  const S = (t, v) => { const a = t instanceof NodeList ? [...t] : t; if (a && a.length !== 0) gsap.set(a, v); };

  function buildTL() {
    const g = gsap, dev = R.dev;
    reset();
    tl = g.timeline({ repeat: -1, paused: true, defaults: { overwrite: false }, onRepeat: reset });
    const names = ["nav", "text", "img", "c1", "c2", "c3"];
    const B = (n) => R.blk[n];
    const sub = (sel) => names.flatMap((n) => [...B(n).querySelectorAll(sel)]);
    const swap = (a, b, at) => {
      tl.to(R.labs[a], { yPercent: -118, duration: 0.5, ease: "expo.in" }, at);
      tl.fromTo(R.labs[b], { yPercent: 118 }, { yPercent: 0, duration: 0.8, ease: "expo.out", immediateRender: false }, at + 0.28);
      tl.to(R.kicks[a], { yPercent: -140, duration: 0.4, ease: "expo.in" }, at);
      tl.fromTo(R.kicks[b], { yPercent: 140 }, { yPercent: 0, duration: 0.6, ease: "expo.out", immediateRender: false }, at + 0.3);
    };
    const curTo = (x, y, at, d = 0.55, ease = "expo.inOut") => tl.to(R.cur, { x, y, duration: d, ease }, at);
    const click = (at, getp) => {
      tl.call(() => { const p = getp(); g.set(R.ring, { x: p.x, y: p.y }); }, null, at);
      tl.fromTo(R.cur, { scale: 1 }, { scale: 0.86, duration: 0.09, yoyo: true, repeat: 1, ease: "power2.out", transformOrigin: "0 0", immediateRender: false }, at);
      tl.fromTo(R.ring, { scale: 0.3, opacity: 0.9 }, { scale: 1.3, opacity: 0, duration: 0.5, ease: "expo.out", immediateRender: false }, at);
    };
    const wx = (n, fx, fy) => ({ x: L.win.x + L.blocks[n][0] + L.blocks[n][2] * fx, y: L.win.y + 28 + L.blocks[n][1] + L.blocks[n][3] * fy });

    /* ---- 1. каркас ---- */
    const T1 = 0.5;
    tl.to(R.cur, { opacity: 1, duration: 0.25 }, 0.2);
    names.forEach((n, i) => {
      const [bx, by, bw, bh] = L.blocks[n];
      const x0 = L.win.x + bx, y0 = L.win.y + 28 + by, t = T1 + i * 0.6;
      curTo(x0, y0, t - (i ? 0.05 : 0), i ? 0.3 : 0.6, i ? "power3.out" : "expo.inOut");
      tl.to(B(n), { width: bw, height: bh, duration: 0.42, ease: "expo.out" }, t + 0.3);
      tl.to(R.cur, { x: x0 + bw, y: y0 + bh, duration: 0.42, ease: "expo.out" }, t + 0.3);
      tl.to(B(n).querySelectorAll(".svcs-h"), { opacity: 1, duration: 0.15 }, t + 0.6);
      tl.fromTo(B(n).querySelector(".svcs-chip"), { opacity: 0, y: 5, scale: 0.85 }, { opacity: 1, y: 0, scale: 1, duration: 0.28, ease: "back.out(2.4)", immediateRender: false }, t + 0.58);
      tl.to(B(n).querySelector(".svcs-chip"), { opacity: 0, duration: 0.3 }, t + 1.25);
    });
    const E1 = T1 + 6 * 0.6 + 0.3;

    /* ---- 2. блоки ---- */
    const T2 = E1;
    swap(0, 1, T2);
    tl.to(sub(".svcs-chip"), { opacity: 0, duration: 0.25 }, T2);
    tl.to(sub(".svcs-fill"), { opacity: 1, duration: 0.5, stagger: 0.07, ease: "power2.out" }, T2 + 0.15);
    tl.to(sub(".svcs-bar"), { scaleX: 1, duration: 0.55, stagger: 0.028, ease: "expo.out" }, T2 + 0.55);
    tl.to(sub(".svcs-sq"), { scale: 1, duration: 0.4, stagger: 0.05, ease: "back.out(2)" }, T2 + 0.55);
    tl.to(sub(".svcs-x"), { opacity: 1, duration: 0.4 }, T2 + 0.7);
    tl.to(sub(".ph .svcs-pic"), { opacity: 1, duration: 0.4, stagger: 0.08 }, T2 + 0.6);
    curTo(() => wx("text", 0.5, 0.5).x, () => wx("text", 0.5, 0.5).y, T2 + 0.4, 0.7);
    click(T2 + 1.0, () => wx("text", 0.5, 0.5));
    const E2 = T2 + 1.7;

    /* ---- 3. кольори ---- */
    const T3 = E2;
    swap(1, 2, T3);
    tl.to(sub(".svcs-ol"), { opacity: 0, duration: 0.4 }, T3);
    tl.to(sub(".svcs-h"), { opacity: 0, duration: 0.2 }, T3);
    curTo(() => wx("img", 0.5, 0.5).x, () => wx("img", 0.5, 0.5).y, T3 + 0.1, 0.65);
    click(T3 + 0.8, () => wx("img", 0.5, 0.5));
    const fills = { nav: "#ffffff", text: "#ffe3e8", img: "#ffc2d6", c1: "#ffe3e8", c2: "#fff3c9", c3: "#ece6fd" };
    names.forEach((n, i) => tl.to(B(n).querySelector(".svcs-fill"), { backgroundColor: fills[n], duration: 0.5, ease: "power2.out" }, T3 + 0.95 + i * 0.1));
    tl.to(B("img").querySelector(".svcs-x"), { opacity: 0, duration: 0.3 }, T3 + 0.95);
    names.filter((n) => n !== "nav" && n !== "text").forEach((n, i) => tl.fromTo(B(n).querySelector(".svcs-art"), { opacity: 0, scale: 1.12, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, duration: 0.7, ease: "expo.out", immediateRender: false }, T3 + 1.1 + i * 0.12));
    tl.to(B("nav").querySelectorAll(".svcs-bar:not(.btn)"), { backgroundColor: "#cdbfe0", duration: 0.5 }, T3 + 1.0);
    tl.to(B("nav").querySelectorAll(".svcs-sq"), { backgroundColor: "#d94f8a", duration: 0.5 }, T3 + 1.0);
    tl.to(B("nav").querySelectorAll(".svcs-bar.btn"), { backgroundColor: "#2a2230", duration: 0.5 }, T3 + 1.0);
    tl.to(B("text").querySelectorAll(".svcs-bar.h"), { backgroundColor: "#2a2230", duration: 0.5 }, T3 + 1.05);
    tl.to(B("text").querySelectorAll(".svcs-bar:not(.h):not(.btn)"), { backgroundColor: "#c79fb2", duration: 0.5 }, T3 + 1.05);
    tl.to(B("text").querySelector(".svcs-bar.btn"), { backgroundColor: "#d94f8a", duration: 0.5 }, T3 + 1.1);
    ["c1", "c2", "c3"].forEach((n, i) => tl.to(B(n).querySelectorAll(".svcs-bar"), { backgroundColor: ["#e7a9bd", "#ecd27d", "#c0b3ec"][i], duration: 0.5 }, T3 + 1.15));
    tl.to(R.sws, { opacity: 1, scale: 1, rotation: (i) => L.sw.fly[i].r, x: (i) => L.sw.fly[i].x, y: (i) => L.sw.fly[i].y, duration: 1.0, ease: "expo.out", stagger: 0.09 }, T3 + 0.95);
    const E3 = T3 + 2.2;

    /* ---- 4. код ---- */
    const T4 = E3;
    swap(2, 3, T4);
    tl.to(R.win, { x: L.code.win.x, y: L.code.win.y, scale: L.code.win.s, duration: 0.95, ease: "expo.inOut" }, T4);
    tl.to(R.ed, { x: L.code.ed.x, y: L.code.ed.y, opacity: 1, duration: 0.85, ease: "expo.out" }, T4 + 0.35);
    tl.to(R.sws, { x: (i) => L.sw.code[i].x, y: (i) => L.sw.code[i].y, rotation: (i) => L.sw.code[i].r, duration: 1, ease: "expo.inOut", stagger: 0.05 }, T4);
    curTo(L.code.ed.x + L.code.ed.w * 0.55, L.code.ed.y + 120, T4 + 0.4, 0.8);
    tl.to(R.cur, { opacity: 0, duration: 0.25 }, T4 + 1.2);
    const TT = T4 + 1.1, DUR = 2.3, total = R.chars.length;
    const drv = { n: 0 };
    tl.fromTo(drv, { n: 0 }, { n: total, duration: DUR, ease: "none", immediateRender: false, onUpdate: () => setN(Math.round(drv.n)) }, TT);
    // перемикання вкладки на CSS
    tl.call(() => {}, null, TT);
    // вміст лендінгу «збирається» синхронно з кодом
    const rl = (n) => [B(n).querySelector(".real"), B(n).querySelector(".ph")];
    tl.to([B("nav").querySelector(".real"), B("text").querySelector(".real")], { opacity: 1, duration: 0.35 }, TT + DUR * 0.34);
    tl.to([B("nav").querySelector(".ph"), B("text").querySelector(".ph")], { opacity: 0, duration: 0.35 }, TT + DUR * 0.34);
    ["c1", "c2", "c3"].forEach((n, i) => {
      tl.to(B(n).querySelector(".real"), { opacity: 1, duration: 0.35 }, TT + DUR * 0.5 + i * 0.12);
      tl.to(B(n).querySelector(".ph"), { opacity: 0, duration: 0.35 }, TT + DUR * 0.5 + i * 0.12);
    });
    tl.to(B("text").querySelector(".svcs-cta"), { borderRadius: 999, duration: 0.4, ease: "power2.out" }, TT + DUR * 0.9);
    const E4 = TT + DUR + 0.4;

    /* ---- 5. готово ---- */
    const T5 = E4;
    swap(3, 4, T5);
    tl.to(R.ed, { x: L.code.ed.x + 70, opacity: 0, duration: 0.5, ease: "power3.in" }, T5);
    tl.to(R.win, { x: L.done.win.x, y: L.done.win.y, scale: L.done.win.s, duration: 0.95, ease: "expo.inOut" }, T5 + 0.1);
    tl.to([R.bezel, R.base], { opacity: 1, duration: 0.6 }, T5 + 0.5);
    tl.to(R.ph, { x: L.done.ph.x, y: L.done.ph.y, rotation: 0, opacity: 1, duration: 1.0, ease: "expo.out" }, T5 + 0.55);
    tl.to(R.sws, { x: (i) => L.sw.row[i].x, y: (i) => L.sw.row[i].y, rotation: 0, scale: (i) => L.sw.row[i].s, duration: 1, ease: "expo.inOut", stagger: 0.06 }, T5 + 0.2);
    tl.to(R.lock, { opacity: 1, duration: 0.6 }, T5 + 1.0);
    tl.set(R.cur, { x: L.W - 30, y: L.H * 0.62 }, T5 + 1.1);
    tl.to(R.cur, { opacity: 1, duration: 0.25 }, T5 + 1.1);
    const btnPos = () => pos(B("text").querySelector(".real .svcs-cta"), 0.5, 0.5);
    curTo(() => btnPos().x, () => btnPos().y, T5 + 1.3, 0.8);
    click(T5 + 2.15, btnPos);
    tl.to(B("text").querySelector(".real .svcs-cta"), { scale: 0.92, duration: 0.09, yoyo: true, repeat: 1 }, T5 + 2.15);
    tl.to(R.toast, { opacity: 1, y: L.done.toast.y, scale: 1, duration: 0.45, ease: "back.out(2)" }, T5 + 2.3);
    const HOLD = T5 + 3.2;

    /* ---- розбирання назад у каркас ---- */
    const D0 = HOLD;
    tl.to([R.toast, R.lock, R.cur], { opacity: 0, duration: 0.3 }, D0);
    tl.to(R.ph, { x: L.done.ph.x + 20, y: L.done.ph.y + 90, rotation: 4, opacity: 0, duration: 0.6, ease: "expo.in" }, D0);
    tl.to([R.bezel, R.base], { opacity: 0, duration: 0.4 }, D0 + 0.1);
    tl.to(R.win, { x: L.win.x, y: L.win.y, scale: 1, duration: 0.8, ease: "expo.inOut" }, D0 + 0.15);
    tl.to(R.sws, { x: L.win.x + L.win.w / 2 - 23, y: L.win.y + L.win.h / 2 - 31, scale: 0.3, opacity: 0, rotation: 0, duration: 0.6, ease: "expo.in", stagger: 0.05 }, D0 + 0.1);
    tl.to(sub(".real"), { opacity: 0, duration: 0.35 }, D0 + 0.2);
    tl.to(sub(".svcs-fill, .svcs-art, .svcs-x, .ph .svcs-pic"), { opacity: 0, duration: 0.4 }, D0 + 0.35);
    tl.to(sub(".svcs-bar"), { scaleX: 0, duration: 0.3, stagger: 0.01 }, D0 + 0.3);
    tl.to(sub(".svcs-sq"), { scale: 0, duration: 0.3 }, D0 + 0.3);
    tl.to(sub(".svcs-ol"), { opacity: 1, duration: 0.3 }, D0 + 0.5);
    swap(4, 0, D0 + 0.3);
    names.slice().reverse().forEach((n, i) => tl.to(B(n), { width: 0, height: 0, duration: 0.4, ease: "expo.in" }, D0 + 0.75 + i * 0.05));
    tl.to({}, { duration: 0.1 }, D0 + 1.7);
    const END = D0 + 1.65;
    frames = [T1 + 2.55, T2 + 1.5, T3 + 2.0, TT + DUR + 0.2, HOLD - 0.3];
    api.end = END;

    if (!floatTw.length) {
      floatTw.push(g.to(dev, { y: -4, rotation: 0.22, duration: 3.2, ease: "sine.inOut", yoyo: true, repeat: -1 }));
      R.sws.forEach((s, i) => floatTw.push(g.to(s.querySelector(".svcs-swi"), { y: i % 2 ? -4 : 4, rotation: i % 2 ? 2 : -2, duration: 2.2 + i * 0.4, ease: "sine.inOut", yoyo: true, repeat: -1 })));
    }
    if (reduce()) {
      root.classList.add("is-static");
      floatTw.forEach((t) => t.kill()); floatTw = [];
      tl.time(HOLD - 0.3, true).pause();
    } else {
      tl.play(0);
    }
  }

  function setN(n) {
    n = Math.max(0, Math.min(R.chars.length, n));
    if (n === lastN) return;
    if (n > lastN) for (let i = lastN; i < n; i++) R.chars[i].classList.add("on");
    else for (let i = n; i < lastN; i++) R.chars[i].classList.remove("on");
    lastN = n;
    const inB = n > R.nA;
    gsap.set(R.paneA, { opacity: inB ? 0 : 1 }); gsap.set(R.paneB, { opacity: inB ? 1 : 0 });
    R.tabs[0].classList.toggle("on", !inB); R.tabs[1].classList.toggle("on", inB);
    if (n > 0 && n < R.chars.length) R.chars[n - 1].after(R.caret);
    else R.caret.remove();
  }

  function seek(t) { api.locked = true; tl.pause(); floatTw.forEach((x) => x.pause()); tl.time(t, false); }
  function destroy() { killed = true; if (tl) tl.kill(); floatTw.forEach((t) => t.kill()); ro && ro.disconnect(); io && io.disconnect(); host.innerHTML = ""; }

  build();
  let cw = host.clientWidth;
  ro = new ResizeObserver(() => {
    if (killed || !host.clientWidth) return;
    if (pick() !== L) { build(); return; }
    if (host.clientWidth !== cw) { cw = host.clientWidth; fit(); }
  });
  ro.observe(host);
  io = new IntersectionObserver((es) => {
    if (reduce() || !tl || api.locked) return;
    es.forEach((e) => (e.isIntersecting ? tl.resume() : tl.pause()));
  }, { threshold: 0.1 });
  io.observe(host);
  api.lock = () => { api.locked = true; };
  return api;
}

export const mount = (host, gsap) => mountSvcScene(host, { gsap });
