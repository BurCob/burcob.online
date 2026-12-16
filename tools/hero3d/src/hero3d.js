// BurCob 3D-hero: орігамі-кобчик (Three.js + GSAP ScrollTrigger).
import {
  Scene, PerspectiveCamera, WebGLRenderer, HemisphereLight, DirectionalLight,
  TextureLoader, RepeatWrapping, NoColorSpace, Vector3, Mesh, Group, PlaneGeometry,
  CylinderGeometry, OctahedronGeometry, MeshStandardMaterial, MeshBasicMaterial,
  CanvasTexture, InstancedMesh, Object3D, Color, DoubleSide, MathUtils, Box3,
  PMREMGenerator, NeutralToneMapping, PCFShadowMap, SRGBColorSpace, Vector2, HalfFloatType,
  TubeGeometry, CatmullRomCurve3
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { CustomEase } from "gsap/CustomEase";
import Lenis from "lenis";
import { EffectComposer, RenderPass, EffectPass, SMAAEffect, BloomEffect, VignetteEffect, NoiseEffect, BlendFunction } from "postprocessing";
import { Builder, PAL, makePaperTextures } from "./paper.js";
import { loadKestrel } from "./kestrel.js";

gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase);
// «кіношні» криві: м'який старт і довгий хвіст
CustomEase.create("film", "M0,0 C0.25,0.1 0.18,1 1,1");
CustomEase.create("filmIO", "M0,0 C0.45,0 0.2,1 1,1");
// органіка птаха: різкі «пташині» криві
CustomEase.create("snapOut", "M0,0 C0.1,0.7 0.28,1 1,1");          // швидкий старт, жорстка зупинка
CustomEase.create("snapIn", "M0,0 C0.62,0 0.9,0.35 1,1");           // набір перед поштовхом
CustomEase.create("sacc", "M0,0 C0.16,0.92 0.3,1.13 0.52,1.05 C0.72,0.98 0.84,1 1,1"); // саккада голови з малим перельотом
CustomEase.create("hopX", "M0,0 C0.22,0.28 0.6,0.92 1,1");
CustomEase.create("saccSoft", "M0,0 C0.28,0.55 0.42,1.05 0.64,1.025 C0.8,1.005 0.9,1 1,1"); // м'який поворот голови з легким перельотом
CustomEase.create("hang", "M0,0 C0.3,0.18 0.62,0.9 1,1");          // горизонталь стрибка з «зависанням»          // горизонталь стрибка: майже рівномірно, гальмує на посадці
const AXY = new Vector3(0, 1, 0);

const docEl = document.documentElement;
const $ = (s, r = document) => r.querySelector(s);
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (v, a, b) => clamp01((v - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);
const ease = {
  io: gsap.parseEase("power2.inOut"),
  o: gsap.parseEase("power2.out"),
  o3: gsap.parseEase("power3.out"),
  i: gsap.parseEase("power2.in"),
  bounce: gsap.parseEase("bounce.out"),
  back: gsap.parseEase("back.out(2.2)"),
  el: gsap.parseEase("elastic.out(1, 0.35)")
};

const E = {
  smooth: (t) => t * t * (3 - 2 * t), lin: (t) => t,
  snapOut: gsap.parseEase("snapOut"), snapIn: gsap.parseEase("snapIn"), sacc: gsap.parseEase("sacc"),
  hopX: gsap.parseEase("hopX"), saccSoft: gsap.parseEase("saccSoft"), hang: gsap.parseEase("hang"), sio: gsap.parseEase("sine.inOut"), o2: gsap.parseEase("power2.out"), i2: gsap.parseEase("power2.in"), io2: gsap.parseEase("power2.inOut")
};
// трек ключів [[t, v, ease]]: ease діє на відрізку, що закінчується цим ключем
function track(keys) {
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const k1 = keys[i];
      if (t <= k1[0]) {
        const k0 = keys[i - 1];
        const u = (t - k0[0]) / ((k1[0] - k0[0]) || 1);
        return k0[1] + (k1[1] - k0[1]) * (E[k1[2] || "smooth"])(u);
      }
    }
    return keys[keys.length - 1][1];
  };
}
// Один стрибок обома лапами, u ∈ [0,1]: присід (0..c) -> політ (c..1-l) -> посадка (1-l..1).
// Повертає зсуви пози; позицію рахує викликач за air ∈ [0,1].
const HOP = { c: 0.3, l: 0.28 };
// кінематографічна версія: усі криві неперервні (без «стопів»), м'яке передчуття й затухання після посадки
function hopShape(u, opt = {}) {
  const c = opt.c ?? HOP.c, l = opt.l ?? HOP.l;
  const out = { air: 0, squash: 1, pitch: 0, tail: 0, legs: 1, legReach: 0, balance: 0, phase: 0 };
  if (u <= 0) return out;
  if (u >= 1) { out.air = 1; return out; }
  const tw = opt.twitch ?? 1;
  if (u < c) {
    const k = E.io2(u / c);
    out.squash = 1 - 0.11 * k; out.pitch = 0.17 * k; out.tail = -0.12 * k; out.legReach = -0.2 * k;
  } else if (u < 1 - l) {
    const k = (u - c) / (1 - l - c);
    out.air = E.hang(k);
    out.phase = 1;
    out.squash = 1 + 0.05 * Math.sin(Math.PI * Math.min(1, k / 0.45)) - 0.11 * (1 - E.o2(Math.min(1, k / 0.15)));
    out.pitch = 0.17 * (1 - E.io2(Math.min(1, k / 0.35))) - 0.12 * Math.sin(Math.PI * k);
    out.tail = -0.12 * (1 - E.io2(Math.min(1, k / 0.35))) + 0.16 * Math.sin(Math.PI * k);
    out.legs = 1 - 0.5 * Math.sin(Math.PI * k);
    out.legReach = -0.2 * (1 - E.o2(Math.min(1, k / 0.2))) + 0.35 * E.smooth(Math.max(0, (k - 0.55) / 0.45));
    out.balance = 0.12 * Math.sin(Math.PI * k) * tw;
  } else {
    const k = (u - (1 - l)) / l;
    out.air = 1;
    out.phase = 2;
    // затухаюча «пружина»: просідання, легкий перехльост, спокій
    const dip = Math.sin(Math.PI * k * 1.5) * Math.exp(-3 * k);
    out.squash = 1 - 0.1 * dip;
    out.pitch = 0.12 * dip;
    out.tail = 0.22 * dip;
    out.legReach = 0.35 * (1 - E.io2(Math.min(1, k / 0.45)));
    out.balance = 0.35 * Math.sin(Math.PI * k) * tw;
  }
  return out;
}
// саккади голови: ключі [t, yaw, pitch, tilt]; перехід ~85 мс з малим перельотом, далі — нерухомо
function saccade(keys, t, dur = 0.19) {
  let i = 0;
  while (i + 1 < keys.length && keys[i + 1][0] <= t) i++;
  const cur = keys[i];
  if (t < cur[0] || i === 0) return { yaw: cur[1], pitch: cur[2], tilt: cur[3] };
  const prev = keys[i - 1];
  const k = E.saccSoft(Math.min(1, (t - cur[0]) / dur));
  return { yaw: prev[1] + (cur[1] - prev[1]) * k, pitch: prev[2] + (cur[2] - prev[2]) * k, tilt: prev[3] + (cur[3] - prev[3]) * k };
}
// розклад «живих» дрібниць у спокої (детермінований): фіксації голови, нахили, змах хвостом, струшування
const IDLE = (() => {
  let seed = 7;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const heads = [[0, 0, 0, 0]], flicks = [], ruffles = [];
  for (let t = 0.9; t < 300;) {
    const cock = r() < 0.3;
    heads.push([t, -0.32 + r() * 0.55, -0.1 + r() * 0.24, cock ? (r() < 0.5 ? -1 : 1) * (0.22 + r() * 0.16) : (r() - 0.5) * 0.08]);
    t += 0.6 + r() * 1.7;
  }
  for (let t = 3.5; t < 300; t += 4.5 + r() * 5) flicks.push(t);
  for (let t = 9; t < 300; t += 11 + r() * 8) ruffles.push(t);
  return { heads, flicks, ruffles };
})();
function nearestPast(arr, t) {
  let lo = 0, hi = arr.length - 1, ans = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (arr[m] <= t) { ans = m; lo = m + 1; } else hi = m - 1; }
  return ans < 0 ? -1e9 : arr[ans];
}
function idleAt(t) {
  const tt = ((t % 300) + 300) % 300;
  let lo = 0, hi = IDLE.heads.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (IDLE.heads[m][0] <= tt) lo = m; else hi = m - 1; }
  const h = saccade(IDLE.heads.slice(Math.max(0, lo - 1), lo + 1), tt);
  const fl = tt - nearestPast(IDLE.flicks, tt);
  const flick = fl < 0.22 ? Math.sin((fl / 0.22) * Math.PI) * (fl < 0.11 ? 1 : 0.6) : 0;
  const rf = tt - nearestPast(IDLE.ruffles, tt);
  const ruffle = rf < 0.42 ? Math.sin((rf / 0.42) * Math.PI) : 0;
  const shake = rf < 0.42 ? Math.sin(rf * 2 * Math.PI * 9) * Math.exp(-rf * 6) : 0;
  return { head: h, flick, ruffle, shake, breath: Math.sin(tt * 2.4) };
}

function bez(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
}

function radialTexture(stops) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const x = cv.getContext("2d");
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new CanvasTexture(cv);
}

function makeBag(mat) {
  const g = new Group();
  const b = new Builder(21);
  const n = 8;
  const ring = (y, r, wob = 0) => {
    const out = [];
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2 + (y * 0.7);
      const rr = r * (1 + (j % 2 ? wob : -wob));
      out.push([Math.cos(a) * rr, y, Math.sin(a) * rr * 0.86]);
    }
    return out;
  };
  const rings = [ring(-0.72, 0.42), ring(-0.5, 0.74, 0.04), ring(-0.12, 0.8, 0.05), ring(0.22, 0.62, 0.04), ring(0.46, 0.24, 0.02), ring(0.56, 0.2, 0.08), ring(0.78, 0.36, 0.18)];
  // v14: паперовий мішечок — теракота з кремовою горловиною й золотою зав'язкою
  const terra = ["#b85a3c", "#a54d33", "#c96c4b", "#9a4429", "#bf6244"];
  b.loft(rings, [0, -0.78, 0], [0, 0.72, 0], (c, i) => {
    if (i === 4) return "#d9a441";
    if (i >= 5) return c[0] > 0 ? "#f1e3c9" : "#dcc9a6";
    const k = Math.abs(Math.round((c[0] * 3 + c[2] * 5 + i) * 1.7)) % terra.length;
    return terra[k];
  });
  g.add(new Mesh(b.geometry(), mat));
  // бирка (teal)
  const t = new Builder(5);
  t.quad([0.05, 0.5, 0.2], [0.42, 0.36, 0.34], [0.36, 0.12, 0.36], [0.02, 0.28, 0.22], "#e6b65a", 0.04);
  g.add(new Mesh(t.geometry(), mat));
  return g;
}

// паперовий постамент (як на референсі): шестигранник із гранованим верхом; низ — у y=0, верх — y=1
function makeBlock(mat) {
  const b = new Builder(13, 1.1);
  const n = 6;
  const ring = (y, r, rot, wob) => {
    const out = [];
    for (let j = 0; j < n; j++) {
      const a = rot + (j / n) * Math.PI * 2;
      const rr = r * (1 + (j % 2 ? wob : -wob));
      out.push([Math.cos(a) * rr, y, Math.sin(a) * rr]);
    }
    return out;
  };
  const r0 = ring(0, 1.0, 0.3, 0.05), r1 = ring(0.62, 0.98, 0.42, 0.07), r2 = ring(0.96, 0.7, 0.55, 0.06);
  const cols = ["#8f7f74", "#a28d7c", "#b8775a", "#9b867a", "#c48565", "#867469"];
  for (let j = 0; j < n; j++) {
    const k = (j + 1) % n;
    b.tri(r0[j], r1[k], r1[j], cols[j % 6], 0.02);
    b.tri(r0[j], r0[k], r1[k], cols[(j + 3) % 6], 0.02);
    b.tri(r1[j], r1[k], r2[k], cols[(j + 1) % 6], 0.02);
    b.tri(r1[j], r2[k], r2[j], cols[(j + 4) % 6], 0.02);
    b.tri(r2[j], r2[k], [0.04, 1.0, -0.03], cols[(j + 2) % 6], 0.02);
  }
  return new Mesh(b.geometry(), mat);
}

async function boot() {
  const hero = $("[data-k3d]");
  if (!hero) return;
  const live = docEl.classList.contains("k3d-live");
  const still = docEl.classList.contains("k3d-static");
  if (!live && !still) return;
  const params = new URLSearchParams(location.search);
  const capture = params.get("k3d") === "capture";
  const forced = params.get("k3d") === "force" || capture;

  const title = $("[data-bulb]", hero);
  const skipBtn = $("[data-k3d-skip]", hero);
  const downBtn = $("[data-k3d-down]", hero);
  // v11: постамент («камінець») прибрано з hero; модель і код лишились — увімкнути: ?perch=1
  const SHOW_PERCH = params.get("perch") === "1";
  const perch = $(".k3d-perch", hero);
  const stage = $(".k3d-story-stage");
  const tiles = [...document.querySelectorAll("[data-k3d-tile]")];
  const finale = $("[data-k3d-finale]");
  const body = document.body;

  // ---------- рендер ----------
  // десктоп — постобробка (SMAA + м'який bloom + віньєтка + зерно) з адаптивним вимкненням; мобільний — MSAA без неї
  const isMobileDev = window.innerWidth < 700 || matchMedia("(pointer: coarse)").matches;
  const wantFx = !isMobileDev && params.get("fx") !== "0";
  const renderer = new WebGLRenderer({ antialias: !wantFx, alpha: true, stencil: false, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.className = "k3d-canvas";
  canvas.setAttribute("aria-hidden", "true");
  body.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.set(0, 0, 16);
  // м'яке «студійне» світло як на референсі: ключ згори-ліворуч, заповнювальне, контрове, оточення
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 0.97;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  {
    const pm = new PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.4;
    pm.dispose();
  }
  // v12: «студійніше» світло: м'якший ключ (ширша півтінь), прохолодніше заповнення для об'єму,
  // теплий контровий обрис з двох боків і ледь бірюзовий відбиток знизу від напису «burcob»
  const hemi = new HemisphereLight(0xfff4ea, 0x4f6a62, 0.36);
  const key = new DirectionalLight(0xfff0dc, 2.75);
  key.position.set(-5, 7, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(isMobileDev ? 1024 : 2048, isMobileDev ? 1024 : 2048);
  key.shadow.radius = 7;
  key.shadow.blurSamples = 12;
  key.shadow.bias = -0.0004;
  const fill = new DirectionalLight(0xe6edf2, 0.5);
  fill.position.set(6, 1, 5);
  const rim = new DirectionalLight(0xffc690, 2.3);
  rim.position.set(3, 5, -7);
  const rim2 = new DirectionalLight(0xffd7a8, 0.9);
  rim2.position.set(-5, 3, -6);
  scene.add(hemi, key, key.target, fill, rim, rim2);
  const KEY_DIR = key.position.clone().normalize().multiplyScalar(12);
  const SN_DIR = new Vector3(), SN_R = new Vector3(), SN_U = new Vector3(), UP_Y = new Vector3(0, 1, 0);

  // ---------- постобробка (pmndrs/postprocessing) ----------
  // канвас прозорий поверх сторінки: усе дешеве й «у межах птаха» (зерно премультиплікується на колір)
  let composer = null, fxOn = false, fxPass = null;
  if (wantFx) {
    try {
      composer = new EffectComposer(renderer, { frameBufferType: HalfFloatType, alpha: true });
      composer.addPass(new RenderPass(scene, camera));
      const bloom = new BloomEffect({ luminanceThreshold: 0.97, luminanceSmoothing: 0.05, intensity: 0.12, mipmapBlur: true, radius: 0.4 });
      const vign = new VignetteEffect({ offset: 0.32, darkness: 0.32 });
      const grain = new NoiseEffect({ blendFunction: BlendFunction.SOFT_LIGHT, premultiply: true });
      grain.blendMode.opacity.value = 0.1;
      fxPass = new EffectPass(camera, new SMAAEffect(), bloom, vign, grain);
      composer.addPass(fxPass);
      fxOn = true;
    } catch (e) {
      console.warn("[k3d] fx off", e);
      composer = null;
    }
  }

  // ---------- монітор продуктивності: ковзне середнє часу кадру -> DPR і FX ----------
  const perf = { ft: 16.7, dprMax: 1.75, dpr: 1.75, fx: !!composer, log: [], t0: 0 };
  function setDpr(d) {
    perf.dpr = d;
    renderer.setPixelRatio(d);
    renderer.setSize(W, H, false);
    if (composer) composer.setSize(W, H, false);
  }
  let perfCool = 0;
  // v15.3: на телефонах (DPR 2.6–3) нижче 1.25 птах стає «милом» — тримаємо мінімум
  const dprFloor = () => Math.min(window.devicePixelRatio || 1, isMobileDev ? 1.25 : 1);
  function perfSample(dtMs) {
    if (capture || dtMs <= 0 || dtMs > 250) return;
    perf.ft += (dtMs - perf.ft) * 0.05;
    if (perf.log.length < 600) perf.log.push(Math.round(dtMs * 10) / 10);
    if (--perfCool > 0) return;
    if (perf.ft > 24) {
      // повільно: спершу знижуємо DPR, потім вимикаємо постобробку
      if (perf.dpr > dprFloor() + 0.01) setDpr(Math.max(dprFloor(), perf.dpr - 0.25));
      else if (fxOn) { fxOn = false; perf.fx = false; renderer.setPixelRatio(perf.dpr); }
      perfCool = 45;
    } else if (perf.ft < 12.5 && perf.dpr < perf.dprMax - 0.01) {
      setDpr(Math.min(perf.dprMax, perf.dpr + 0.25));
      perfCool = 120;
    }
  }

  let dirty = true;
  // папір: процедурні волокна (колір + нормалі), без завантажень
  const ptx = makePaperTextures(256);
  const paper = new CanvasTexture(ptx.mapCanvas);
  paper.wrapS = paper.wrapT = RepeatWrapping;
  paper.colorSpace = NoColorSpace;
  const paperN = new CanvasTexture(ptx.normalCanvas);
  paperN.wrapS = paperN.wrapT = RepeatWrapping;
  paperN.colorSpace = NoColorSpace;

  // модель вантажимо вже після першого кадру сторінки
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  const bird = await loadKestrel("/assets/k3d/kestrel.glb?v=183", { sheen: window.innerWidth >= 700 && !/[?&]fx=0/.test(location.search) });
  if (docEl.classList.contains("k3d-off")) {
    canvas.remove();
    renderer.dispose();
    return;
  }
  scene.add(bird.root);
  // постамент у hero: птах сидить на ньому, а він стоїть на літері великого напису
  // постамент — з тієї ж AI-моделі (у її одиницях); запасний — гранований блок
  let block = bird.perch;
  if (!block) {
    block = makeBlock(new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0, map: paper, normalMap: paperN, normalScale: new Vector2(0.35, 0.35) }));
    block.scale.set(0.32, 0.36, 0.26);
    const g = new Group(); g.add(block); block = g;
    block.userData = { h: 0.36, r: 0.32 };
  }
  const BLOCK_H = SHOW_PERCH ? block.userData.h : 0, BLOCK_R = block.userData.r;
  block.receiveShadow = true;
  scene.add(block);

  // тінь під лапками
  const shadow = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({
    // чорний колір: постобробка кодує sRGB уже премультипліковані значення, і будь-який інший відтінок світлішає
    map: radialTexture([[0, "rgba(0,0,0,0.42)"], [0.5, "rgba(0,0,0,0.16)"], [1, "rgba(0,0,0,0)"]]),
    transparent: true, depthWrite: false
  }));
  scene.add(shadow);
  const blockShadow = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({
    map: radialTexture([[0, "rgba(0,0,0,0.5)"], [0.35, "rgba(0,0,0,0.3)"], [0.7, "rgba(0,0,0,0.08)"], [1, "rgba(0,0,0,0)"]]),
    transparent: true, depthWrite: false, toneMapped: false
  }));
  scene.add(blockShadow);

  // шнурок-вимикач
  // v10: верх шнурка м'яко розчиняється (альфа-градієнт), тож він «виходить» з-за верхнього краю, а не стирчить біля меню
  const cordFade = (() => {
    const c = document.createElement("canvas"); c.width = 4; c.height = 128;
    const g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, "#000"); gr.addColorStop(0.3, "#000"); gr.addColorStop(0.72, "#fff"); gr.addColorStop(1, "#fff");
    g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
    return new CanvasTexture(c);
  })();
  const cordMat = new MeshStandardMaterial({ color: "#3b2a20", roughness: 0.7, alphaMap: cordFade, transparent: true, depthWrite: false });
  const cordGeo = new CylinderGeometry(0.014, 0.014, 1, 6);
  cordGeo.translate(0, -0.5, 0);
  const cord = new Mesh(new TubeGeometry(new CatmullRomCurve3([new Vector3(0, 0, 0.4), new Vector3(0, -1, 0.4)]), 44, 0.0085, 5, false), cordMat);
cord.frustumCulled = false;
  const bead = new Mesh(new OctahedronGeometry(0.11), new MeshStandardMaterial({ color: PAL.teal, roughness: 0.45, flatShading: true }));
  bead.scale.set(1, 1.45, 1);
  scene.add(cord, bead);
  cord.visible = bead.visible = false;

  // v16: мішечок, монети й конфеті прибрано зі сцени (слова не про гроші); об'єкти лишаються лише в мертвому коді старого фіналу
  const paperMat = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.6, metalness: 0.15, side: DoubleSide, map: paper });
  const bag = makeBag(paperMat);
  bag.visible = false;
  const COINS = isMobileDev ? 18 : 36;
  const coins = new InstancedMesh(new CylinderGeometry(0.17, 0.17, 0.05, 8), new MeshStandardMaterial({ color: "#e3a93f", emissive: "#4a2e06", roughness: 0.42, metalness: 0.12, flatShading: true }), COINS);
  coins.frustumCulled = false;
  coins.visible = false;
  const CONF = 70;
  const confetti = new InstancedMesh(new PlaneGeometry(0.16, 0.09), new MeshBasicMaterial({ side: DoubleSide, toneMapped: false }), CONF);
  const confCols = [PAL.rust, PAL.orange, PAL.teal, PAL.cream, PAL.gold, PAL.rufous];
  const cc = new Color();
  for (let i = 0; i < CONF; i++) confetti.setColorAt(i, cc.set(confCols[i % confCols.length]));
  confetti.visible = false;
  const dummy = new Object3D();
  const rnd = (i, k) => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };

  // ---------- v14: фінал (мішечок -> монети -> кобчик вилітає -> «burcob» -> кобчик у «o») ----------
  const finEl = $("[data-fin]");
  const FIN = { on: !!finEl && live, top: 0, h: 1, stage: null, word: null, type: null, o: null, b: null, bX: 0, bTop: 0, wl: 0, ww: 1, floor: 0, oCx: 0, oTop: 0, oInT: 0, oInB: 0, fs: 1, scale: 1, bagPx: 1, coinPx: 1, fv: -1, landed: false, tLand: 0, head: null, flapT: -1, flapNext: 0 };
  if (FIN.on) {
    FIN.stage = finEl.querySelector(".fin-stage");
    FIN.word = finEl.querySelector(".fin-word");
    FIN.type = finEl.querySelector(".fin-type");
    FIN.o = finEl.querySelector("[data-fin-o]");
    FIN.b = finEl.querySelector("[data-fin-b]");
    if (!FIN.stage || !FIN.word || !FIN.type || !FIN.o || !FIN.b) FIN.on = false;
  }
  // «o» за пікселями: зовнішній верх, внутрішній верх/низ отвору (від базової лінії)
  function inkO(cs, fs) {
    const S = Math.min(fs, 360), k = fs / S;
    const c = document.createElement("canvas");
    c.width = Math.ceil(S * 1.2); c.height = Math.ceil(S * 1.5);
    if (!(c.width > 0 && c.height > 0)) return null; // v179: шрифт ще 0px (сторінка прихована/не розкладена) — getImageData впав би
    const g = c.getContext("2d", { willReadFrequently: true });
    g.font = `${cs.fontWeight} ${S}px ${cs.fontFamily}`;
    g.fillStyle = "#000";
    const ox = S * 0.1, base = S * 1.2;
    g.fillText("o", ox, base);
    const d = g.getImageData(0, 0, c.width, c.height).data, w = c.width;
    const on = (x, y) => d[(y * w + x) * 4 + 3] > 127;
    const row = Math.round(base - S * 0.26);
    let x0 = -1, x1 = -1;
    for (let x = 0; x < w; x++) if (on(x, row)) { if (x0 < 0) x0 = x; x1 = x; }
    if (x0 < 0) return null;
    const cx = Math.round((x0 + x1) / 2);
    let y = 0;
    while (y < c.height && !on(cx, y)) y++;
    const top = y;
    while (y < c.height && on(cx, y)) y++;
    const inT = y;
    while (y < c.height && !on(cx, y)) y++;
    const inB = y;
    return { cx: (cx - ox) * k, top: (base - top) * k, inT: (base - inT) * k, inB: (base - inB) * k };
  }
  function measureFin() {
    if (!FIN.on) return;
    const s = scrollY();
    FIN.top = finEl.getBoundingClientRect().top + s;
    FIN.h = finEl.offsetHeight;
    const cs = getComputedStyle(FIN.type);
    const fs = parseFloat(cs.fontSize);
    FIN.fs = fs;
    const wx0 = FIN.word.offsetLeft + FIN.type.offsetLeft, wy0 = FIN.word.offsetTop + FIN.type.offsetTop;
    FIN.wl = FIN.stage.getBoundingClientRect().left + wx0;
    FIN.ww = FIN.type.offsetWidth;
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
    const m = ctx.measureText("o");
    const asc = m.fontBoundingBoxAscent || fs * 0.92, desc = m.fontBoundingBoxDescent || fs * 0.24;
    const oL = FIN.stage.getBoundingClientRect().left + FIN.word.offsetLeft + FIN.o.offsetLeft;
    const oT = FIN.word.offsetTop + FIN.o.offsetTop;
    const base = oT + (FIN.o.offsetHeight - (asc + desc)) / 2 + asc;
    const ink = inkO(cs, fs) || { cx: fs * 0.3, top: fs * 0.54, inT: fs * 0.44, inB: fs * 0.1 };
    FIN.oCx = oL + ink.cx;
    FIN.oTop = base - ink.top;      // відносно верху сцени
    FIN.oInT = base - ink.inT;
    FIN.oInB = base - ink.inB;
    FIN.floor = FIN.oTop + fs * 0.01; // верх малих літер
    // v16: кобчик сидить на останній «b» (як у hero): ніжка й верх літери — за пікселями
    const bL = FIN.stage.getBoundingClientRect().left + FIN.word.offsetLeft + FIN.b.offsetLeft;
    const inkB = glyphInk(cs, fs, "b");
    FIN.bX = bL + (inkB ? inkB.stem : fs * 0.12);
    FIN.bTop = base - (inkB ? inkB.asc : fs * 0.74);
    const birdPx = Math.max(fs * 0.52, 60);
    FIN.scale = birdPx / (REST.h * unitPx());
    void wy0;
  }
  // верх липкої сцени у в'юпорті при скролі s
  function finStageTop(s) {
    // v15.2: беремо справжній верх липкої сцени з DOM (а не за innerHeight): на мобільному висота
    // сцени — 100svh, а innerHeight міняється разом із рядком адреси Chrome
    const r = FIN.stage.getBoundingClientRect().top;
    void s;
    return r;
  }
  function setFv(v) {
    const r = Math.round(v * 1000) / 1000;
    if (r === FIN.fv) return;
    FIN.fv = r;
    finEl.style.setProperty("--fv", r);
  }
  function hideFin() {
    bag.visible = coins.visible = false;
  }
  // v17: фінал на часі (не на скролі): після старту (burcob:fin-go) кобчик влітає, зависає з тріпотінням крил,
  // пікірує й сідає на останню «b»; про приземлення повідомляє main.js («burcob:fin-touch»).
  // v176: зависання над «b» коротше (0.7 с замість 1.6 с), пікірування трохи швидше — птах сідає на ~1 с раніше
  const FT = { fly: 2.9, hov: 4.45, swoop: 5.15, land: 5.82 };
  // v21: фаза змаху інтегрується в часі (а не now*rate): раніше при зміні швидкості між польотом/зависанням/пікіруванням фаза
  // стрибала на довільну величину — крило «клацало» посеред змаху
  function wingPhase(now, rate) {
    const dtp = FIN.pn == null ? 0 : Math.min(0.1, Math.max(0, now - FIN.pn));
    FIN.pn = now;
    FIN.ph = (FIN.ph || 0) + dtp * rate;
    return FIN.ph;
  }
  function finBy() {
    // зсув останньої «b» від хвилі (WAAPI в main.js): береш з обчисленого transform, щоб кобчик їхав разом з літерою
    const m = getComputedStyle(FIN.b).transform;
    if (!m || m === "none") return 0;
    const mm = /matrix\(([^)]+)\)/.exec(m);
    if (mm) { const p = mm[1].split(","); return parseFloat(p[5]) || 0; }
    return 0;
  }
  function finPose(s, now) {
    const fr = finEl.getBoundingClientRect();
    const top = finStageTop(s);
    const enter = smooth(seg((H - fr.top) / H, 0.12, 0.6));
    setFv(enter);
    resetPose();
    pose.legs = 1;
    pose.fold = 1;
    const fs = FIN.fs;
    const Lb = [FIN.bX, top + FIN.bTop];
    const waiting = finEl.classList.contains("fin-anim") && !finEl.classList.contains("fin-go");
    const t0 = parseFloat(finEl.dataset.t0);
    let t = (finEl.classList.contains("fin-anim") && t0 > 0) ? now - t0 : 1e9;
    if (waiting || t < FT.fly) { FIN.landed = false; bird.root.visible = false; return 0; }
    bird.root.visible = true;
    pose.scale = FIN.scale;
    let grounded = 0;
    const by = finBy();
    if (t >= FT.land) {
      // сидить на «b»: легке «дихання» й погляд довкола (lifeUpdate додає курсор, кліпання, змах крила)
      if (!FIN.landed) { FIN.landed = true; FIN.tLand = now; document.dispatchEvent(new CustomEvent("burcob:fin-touch")); }
      const u = now - (FIN.tLand || now);
      perchPoseRaw(now);
      pose.scale = FIN.scale;
      // приземлення: коротке «присідання» з затуханням — усе стартує з нуля (без стрибка між польотом і сидінням)
      const ramp = 1 - Math.exp(-u * 30);
      pose.squash *= 1 - 0.06 * Math.exp(-u * 7) * Math.sin(Math.min(u, 0.4) * 14) ;
      pose.pitch += 0.1 * Math.exp(-u * 6) * ramp;
      // голова м'яко переходить від пози пікірування до сидіння (без клацання)
      if (FIN.lastHead && u < 0.45) {
        const q = smooth(u / 0.45), L = FIN.lastHead;
        pose.headPitch = lerp(L.p, pose.headPitch, q); pose.headYaw = lerp(L.y, pose.headYaw, q); pose.headTilt = lerp(L.t, pose.headTilt, q);
        pose.tail = lerp(L.tail, pose.tail, q);
      }
      FIN.head = { x: Lb[0], y: Lb[1] - FIN.scale * REST.above * unitPx() * 0.8 };
      placeFeet(Lb[0], Lb[1] + by);
      return 1;
    }
    FIN.landed = false;
    // висота зависання: над верхівкою «b» на ≈0.42 кегля; зліва — вхід з-за краю слова
    // v20: птах не заходить на заголовок: зависає невисоко над «b», входить з-за лівого краю (повністю поза екраном — без «вискоку»)
    // v176: зависає нижче (0.19 кегля над «b» замість 0.27) і заходить нижчою дугою — менше «висить» над літерою
    const hov = [Lb[0] - fs * 0.04, Lb[1] - fs * 0.19];
    const A = [-Math.max(fs * 0.9, 150), Lb[1] - fs * 0.44];
    const face = Math.PI * 2 + FACE_R, back = perchFace();
    let P;
    if (t < FT.hov) {
      // політ: плавний наліт (швидкий старт, м'яке гальмування) з тріпотінням
      const u = (t - FT.fly) / (FT.hov - FT.fly);
      const k = 0.5 * smooth(u) + 0.5 * (1 - (1 - u) * (1 - u));
      const arch = Math.sin(Math.PI * k) * fs * 0.06;
      P = [lerp(A[0], hov[0], k), lerp(A[1], hov[1], k) - arch];
      pose.yaw = face;
      pose.pitch = 0.5 - 0.25 * k;
      pose.fold = 0; pose.amp = 1; pose.spread = 0;
      pose.phase = wingPhase(now, 22);
      pose.legs = 0; pose.legReach = 0.3;
      pose.tail = 0.1 * (1 - k);
      headWorld(0, 0.1, 0);
    } else if (t < FT.swoop) {
      // зависання на місці: швидкі змахи, легке «погойдування», голова донизу, у кінці розвертається проти «вітру»
      // v20: усі коливання входять і виходять плавно (qi/qo) — без стрибків на стиках політ→зависання→пікірування
      const u = t - FT.hov;
      const qi = smooth(seg(u, 0, 0.4)), qo = 1 - smooth(seg(t, FT.swoop - 0.45, FT.swoop));
      const q = qi * qo;
      const tw = Math.max(FT.hov + 0.05, FT.swoop - 0.75);
      const turn = E.io2 ? E.io2(seg(t, tw, FT.swoop - 0.05)) : smooth(seg(t, tw, FT.swoop - 0.05));
      P = [hov[0] + Math.sin(u * 1.7) * fs * 0.025 * q, hov[1] + (Math.sin(u * 2.6) * fs * 0.02 - Math.abs(Math.sin(u * 11)) * fs * 0.006) * q];
      pose.yaw = lerp(face, back, turn);
      pose.pitch = lerp(0.25, 0.18, qi) * qo + 0.2 * (1 - qo) + 0.05 * Math.sin(u * 3.1) * q;
      pose.fold = 0; pose.amp = 1; pose.spread = 0;
      pose.phase = wingPhase(now, 22 + 4 * q);
      pose.legs = 0; pose.legReach = 0.3;
      pose.tail = lerp(0, 0.25, qi) * qo + 0.25 * (1 - qo) + 0.06 * Math.sin(u * 5) * q;
      pose.squash = 1 + 0.02 * Math.sin(u * 22) * q;
      headWorld(0, lerp(0.1, 0.2, qi), 0.04 * Math.sin(u * 2) * q);
    } else {
      // пікірування: прискорення вниз, крила складаються, лапки опускаються до «b»
      const u = (t - FT.swoop) / (FT.land - FT.swoop);
      const ky = u * u * (1.6 - 0.6 * u);           // повільний початок, швидка середина
      const kx = 1 - Math.pow(1 - u, 2.2);
      const sway = Math.sin(Math.PI * u) * fs * 0.06;
      P = [lerp(hov[0], Lb[0], kx) - sway, lerp(hov[1], Lb[1] + by, ky)];
      pose.yaw = back;
      pose.pitch = lerp(0.2, PERCH_PITCH, E.io2 ? E.io2(seg(u, 0.35, 1)) : smooth(seg(u, 0.35, 1)));
      pose.fold = smooth(seg(u, 0.45, 0.9));
      pose.amp = (1 - 0.5 * seg(u, 0.2, 0.7)) * (1 - smooth(seg(u, 0.7, 1)));
      pose.phase = wingPhase(now, 22);
      pose.legs = smooth(seg(u, 0.55, 0.95));
      pose.legReach = 0.3 * (1 - seg(u, 0.5, 1));
      pose.tail = lerp(0.25, 0, seg(u, 0.3, 1));
      headWorld(0, 0.1, 0);
      grounded = smooth(seg(u, 0.75, 1));
      FIN.lastHead = { p: pose.headPitch, y: pose.headYaw, t: pose.headTilt, tail: pose.tail };
    }
    placeFeet(P[0], P[1]);
    FIN.head = { x: P[0], y: P[1] - FIN.scale * REST.above * unitPx() * 0.8 };
    return grounded;
  }

  // ---------- геометрія екрана ----------
  const svhProbe = document.createElement("div");
  svhProbe.style.cssText = "position:fixed;left:0;top:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none";
  body.appendChild(svhProbe);
  const svhPx = () => svhProbe.offsetHeight || window.innerHeight;
  let W = 1, H = 1, visH = 1, visW = 1, mobile = false, birdScale = 1, storyScale = 1, propScale = 1;
  const M = { perchX: 0, perchY: 0, heroTop: 0, heroH: 1, stageLeft: 0, stageH: 0, tiles: [] };
  const wx = (px) => (px / W - 0.5) * visW;
  const wy = (py) => (0.5 - py / H) * visH;
  const unitPx = () => H / visH;

  function scrollY() {
    if (body.classList.contains("nav-locked")) return -parseFloat(body.style.top || "0") || 0;
    return window.scrollY || docEl.scrollTop || 0;
  }

  // v11: реальні межі «b» — растеризуємо літеру в канвасі тим самим шрифтом і шукаємо чорнило
  // (actualBoundingBoxAscent у Chrome завищує верх на ~1.4% em, а нам треба лапки точно на літері)
  function glyphInk(cs, fs, ch) {
    const S = Math.min(fs, 360), k = fs / S;
    const c = document.createElement("canvas");
    c.width = Math.ceil(S * 1.4); c.height = Math.ceil(S * 1.5);
    if (!(c.width > 0 && c.height > 0)) return null; // v179: шрифт ще 0px (сторінка прихована/не розкладена) — getImageData впав би
    const g = c.getContext("2d", { willReadFrequently: true });
    g.font = `${cs.fontWeight} ${S}px ${cs.fontFamily}`;
    g.fillStyle = "#000";
    const ox = S * 0.2, base = S * 1.2;
    g.fillText(ch, ox, base);
    const d = g.getImageData(0, 0, c.width, c.height).data, w = c.width;
    let top = -1;
    for (let y = 0; y < c.height && top < 0; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 127) { top = y; break; }
    if (top < 0) return null;
    // «ніжка» b: перший відрізок чорнила в рядку трохи нижче верхівки
    const row = Math.round(top + S * 0.1);
    let x0 = -1, x1 = -1;
    for (let x = 0; x < w; x++) {
      const on = d[(row * w + x) * 4 + 3] > 127;
      if (on && x0 < 0) x0 = x;
      if (!on && x0 >= 0) { x1 = x; break; }
    }
    // верх ніжки з урахуванням антиаліасингу (частка покриття верхнього рядка)
    const cov = d[(top * w + Math.round((x0 + x1) / 2)) * 4 + 3] / 255;
    return { asc: (base - top - cov + 1) * k, stem: ((x0 + x1) / 2 - ox) * k };
  }
  function measurePerch() {
    const el = perch;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const fs = parseFloat(cs.fontSize);
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
    const m = ctx.measureText("b");
    const asc = m.fontBoundingBoxAscent || fs * 0.92;
    const contentTop = r.top + (r.height - (asc + (m.fontBoundingBoxDescent || fs * 0.24))) / 2;
    const baseline = contentTop + asc;
    const s = scrollY();
    const ink = glyphInk(cs, fs, "b");
    const glyphAsc = ink ? ink.asc : (m.actualBoundingBoxAscent || fs * 0.72);
    const stemX = ink ? r.left + ink.stem : r.left - (m.actualBoundingBoxLeft || 0) + fs * 0.068;
    M.perchX = SHOW_PERCH ? r.left - (m.actualBoundingBoxLeft || 0) + fs * 0.1 : stemX;
    M.perchY = baseline - glyphAsc + s;
  }

  function textRight() {
    let tr = 0;
    const rg = document.createRange();
    for (const el of hero.querySelectorAll("h1, h1 + p")) {
      rg.selectNodeContents(el);
      for (const r of rg.getClientRects()) tr = Math.max(tr, r.right);
    }
    return tr;
  }
  function measure() {
    W = window.innerWidth;
    // v15.3: висота канваса — 100svh (як у липких сцен), а не innerHeight: рядок адреси Chrome
    // більше не міняє розмір канваса й масштаб птаха під час скролу
    H = svhPx();
    mobile = W < 700;
    perf.dprMax = Math.min(window.devicePixelRatio || 1, mobile ? 2 : 1.75);
    if (!perf.t0) { perf.dpr = perf.dprMax; perf.t0 = 1; }
    perf.dpr = Math.min(perf.dpr, perf.dprMax);
    renderer.setPixelRatio(perf.dpr);
    renderer.setSize(W, H, false);
    if (composer) composer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    visH = 2 * 16 * Math.tan(MathUtils.degToRad(15));
    visW = visH * camera.aspect;
    const s = scrollY();
    const hr = hero.getBoundingClientRect();
    M.heroTop = hr.top + s;
    M.heroH = hr.height;
    measurePerch();
    // v11: напис «burcob» на всю ширину й нерухомий; птах масштабується під місце над «b»
    REST = restFor(perchFace());
    hero.style.removeProperty("--k3d-shift");
    hero.style.removeProperty("--k3d-lift");
    const hdr = $(".site-header");
    const hdrB = hdr ? hdr.getBoundingClientRect().bottom : 72;
    const subEl = $(".k3d-sub", hero);
    const topLimit = mobile && subEl ? subEl.getBoundingClientRect().bottom + 14 : Math.max(84, hdrB + 8);
    const below = Math.max(0.01, REST.h - REST.above);
    const upU = REST.above + BLOCK_H;                 // від літери до маківки (у одиницях моделі)
    const downU = Math.max(0, below - BLOCK_H);       // хвіст нижче літери
    const perchVp = M.perchY - s;
    // k — пікселів на одиницю моделі; обмеження: маківка нижче topLimit, хвіст і постамент — у кадрі
    const kTop = Math.max(120, perchVp - topLimit) / upU;
    const kBot = downU > 0.01 ? Math.max(60, H - perchVp - (mobile ? 8 : 14)) / (downU * 1.1) : Infinity;
    // мобільний: запас більший — у 3/4-ракурсі хвіст ближче до камери й у перспективі виглядає довшим
    // мобільний (v10): трохи зсуваємо постамент ліворуч, щоб птах був більшим і не торкався правого краю
    M.perchShift = 0;
    const px0 = M.perchX + M.perchShift;
    // v13: мобільний теж у профіль — хвіст не наближається до камери, запас як на десктопі
    // v13.1: композиція не ширша за 1440 px — хвіст не виходить за праву межу композиції
    const cR = W - Math.max(0, (W - 1440) / 2);
    const kRight = Math.max(40, cR - px0 - 16) / (REST.right * (mobile ? 1.0 : 1.06));
    const kLeft = Math.max(60, px0 - 8) / (REST.left * 1.06);
    const kMax = (mobile ? H * 0.66 : H * 0.68) / REST.h;
    // десктоп: дзьоб/груди не заходять на заголовок і лід
    const kText = mobile ? Infinity : Math.max(60, M.perchX - textRight() - 20) / (REST.left * 1.04);
    leapCache = null;
    // v14.7: на низьких десктопах напис «burcob» менший — птах не більший за ~0.9 висоти напису, щоб не налазити на список
    const wmFsNow = parseFloat(getComputedStyle(hero.querySelector(".k3d-bigtype")).fontSize) || 0;
    // v15.2: на мобільному птах теж пропорційний напису (≈1.45 висоти шрифту), а не 66% висоти екрана
    const kWm = wmFsNow > 0 ? (wmFsNow * (mobile ? 1.45 : H <= 860 && W >= 981 ? 0.72 : 0.9)) / REST.h : Infinity; // v16.1: на низьких десктопах птах трохи менший — під списком лишається місце
    // v179: невисокі телефони (375×667, 360×740…) — маківка не заходить на список «Було/Стане»;
    // резерв під найдовший список дає scenes.js (data-list-floor, px від верху hero). На звичайних екранах не спрацьовує.
    const lf = mobile ? parseFloat(hero.dataset.listFloor) : NaN;
    const kOther = Math.min(kTop, kBot, kRight, kLeft, kMax, kText, kWm);
    const kList = lf > 0 ? Math.max(kOther * 0.8, (perchVp - (hr.top + lf) - 10) / upU) : Infinity;
    const k = Math.min(kTop, kBot, kRight, kLeft, kMax, kText, kWm, kList, mobile ? Infinity : (W * 0.5) / REST.w);
    M.kinfo = { kTop, kBot, kRight, kLeft, kMax, k };
    const restPx = k * REST.h;
    birdScale = restPx / (REST.h * unitPx());
    const storyPx = mobile ? Math.max(84, H * 0.11) : Math.min(140, Math.max(110, H * 0.15));
    storyScale = storyPx / (REST.h * unitPx());
    const propPx = mobile ? Math.max(70, W * 0.2) : Math.min(170, Math.max(110, W * 0.1));
    propScale = propPx / (bird.LENGTH * unitPx());
    if (stage) {
      const sr = stage.getBoundingClientRect();
      M.stageLeft = sr.left;
      M.stageH = stage.offsetHeight;
      M.tiles = tiles.map((t) => ({ x: t.offsetLeft, y: t.offsetTop, w: t.offsetWidth, h: t.offsetHeight }));
    }
    fitMobilePerch();
    measureFin();
    dirty = true;
  }

  // ---------- поза ----------
  const pose = {};
  const v = new Vector3();
  const FACE_L = Math.PI + 0.18;
  const FACE_R = -0.18;
  const PERCH_PITCH = 0.72;
  // профіль ліворуч із легким поворотом 3/4 — як на референсі (і на мобільному теж)
  const PERCH_L = Math.PI + 0.2;
  // v11: на «b» біля правого краю хвосту мало місця — птах сидить у 3/4 (хвіст іде вглиб), на мобільному — ще більше
  const PERCH_L3 = Math.PI + 0.55, PERCH_M3 = Math.PI + 0.55;
  const perchFace = () => (SHOW_PERCH ? PERCH_L : mobile ? PERCH_M3 : PERCH_L3);

  function resetPose() {
    pose.x = 0; pose.y = 0; pose.z = 0; pose.yaw = 0; pose.pitch = 0; pose.roll = 0;
    pose.scale = 1; pose.squash = 1; pose.fold = 1; pose.phase = 0; pose.amp = 0; pose.legs = 1;
    pose.tail = 0; pose.headPitch = 0; pose.headYaw = 0; pose.headTilt = 0;
    pose.spread = 0; pose.fan = 0; pose.legReach = 0; pose.dihedral = 0.1; pose.peck = 0;
  }
  resetPose();

  // габарити птаха в позі «сидить» (у одиницях моделі)
  function restFor(yaw) {
    perchPoseRaw(0);
    pose.scale = 1;
    pose.yaw = yaw;
    bird.apply(pose);
    const box = new Box3().setFromObject(bird.root, true);
    bird.footWorld(v);
    // right/left — скільки фігура виступає праворуч/ліворуч від лапок (дивиться ліворуч, хвіст праворуч)
    return { h: box.max.y - box.min.y, w: box.max.x - box.min.x, above: box.max.y - v.y, right: box.max.x - v.x, left: v.x - box.min.x };
  }
  let REST = restFor(PERCH_L);

  // Ставить птаха так, щоб лапки були в точці (px, py) екрана
  function placeFeet(px, py) {
    pose.x = 0;
    pose.y = 0;
    bird.apply(pose);
    bird.footWorld(v);
    pose.x = wx(px) - v.x;
    pose.y = wy(py) - v.y;
    bird.apply(pose);
  }

  // голову тримаємо стабільно у світі: компенсуємо нахил/крен тіла (як справжні птахи)
  function headWorld(yaw, pitch, tilt, lock = 0.92) {
    pose.headPitch = -PERCH_PITCH - 0.05 + pitch - (pose.pitch - PERCH_PITCH) * lock;
    pose.headYaw = yaw;
    pose.headTilt = tilt - pose.roll * lock;
  }
  function perchPoseRaw(t) {
    resetPose();
    pose.yaw = perchFace();
    pose.pitch = PERCH_PITCH;
    pose.fold = 1;
    pose.legs = 1;
    const id = idleAt(t);
    // дихання ледь помітне; струшування — короткий «тремор» пір'я; змах хвостом
    pose.squash = 1 + id.breath * 0.006 + 0.035 * id.ruffle;
    pose.roll = 0.05 * id.shake;
    pose.pitch += 0.03 * id.ruffle;
    pose.tail = 0.22 * id.flick + 0.06 * id.shake;
    headWorld(id.head.yaw, id.head.pitch, id.head.tilt + 0.08 * id.shake);
  }
  function perchPose(t) {
    perchPoseRaw(t);
    pose.scale = birdScale;
  }

  function flapPhase(t, rate = 11) {
    return t * rate;
  }

  // ---------- інтро (час) ----------
  const intro = { t: 0, done: !live, lit: false };
  let bulbFired = false;
  function lightUp() {
    if (bulbFired) return;
    bulbFired = true;
    title.classList.add("is-lit");
    hero.classList.add("is-lit");
    // лампа «розігрівається»: м'яке світіння з одним легким мерехтінням (CSS .is-warm)
    if (live) title.classList.add("is-warm");
  }
  // тягнеться до шнурка: голова в профіль ліворуч і трохи вгору — дзьоб хапає шнурок над намистиною
  const REACH_YAW = -0.25, REACH_HP = -0.42;
  function reachPose(k, t) {
    perchPose(t);
    pose.headYaw = lerp(pose.headYaw, REACH_YAW, k);
    pose.headTilt *= 1 - k;
    pose.pitch = PERCH_PITCH + 0.12 * k;
    pose.headPitch = lerp(pose.headPitch, REACH_HP, k);
    pose.squash = 1 + 0.04 * k;
  }
  // місце посадки: на мобільному зсуваємо так, щоб дзьоб дотягувався до шнурка біля правого краю
  function perchSpot(sy) {
    return { x: M.perchX + (M.perchShift || 0), y: M.perchY - sy - blockPx() };
  }
  // шнурок висить у проміжку між текстом і птахом; птах дістає його коротким стрибком уліво-вгору
  // (хапає у верхній точці, вагою тягне шнурок униз і повертається на постамент)
  const LEAP = { c: 0.3, l: 0.3 };   // v10: довший (1.4 с), з довшим присіданням і м'якою посадкою
  function leapHead(k) {
    pose.headYaw = lerp(pose.headYaw, REACH_YAW, k);
    pose.headTilt *= 1 - k;
    pose.headPitch = lerp(pose.headPitch, REACH_HP + 0.1, k);
  }
  let leapCache = null;
  function leapGeom() {
    const sy = scrollY();
    const key = W + "x" + H + ":" + Math.round(sy) + ":" + birdScale.toFixed(4);
    if (leapCache && leapCache.key === key) return leapCache;
    const save = { ...pose };
    const ps = perchSpot(sy);
    perchPose(0);
    leapHead(1);
    placeFeet(ps.x, ps.y);
    bird.beakWorld(v);
    const beakPx = (v.x / visW + 0.5) * W;
    // ціль — ~45% проміжку від правого краю тексту до дзьоба (на мобільному — трохи вліво від дзьоба)
    const target = mobile ? Math.max(beakPx - W * 0.09, W * 0.07) : lerp(textRight() + 24, beakPx, 0.45);
    const D = MathUtils.clamp(beakPx - target, mobile ? 0 : W * 0.03, mobile ? W * 0.14 : W * 0.16);
    const lift = (mobile ? 0.035 : 0.05) * H;
    // поза у верхній точці стрибка
    perchPose(0);
    pose.yaw = lerp(perchFace(), PERCH_L, 0.6);
    const hs = hopShape(LEAP.c + 0.5 * (1 - LEAP.c - LEAP.l), LEAP);
    pose.pitch += hs.pitch; pose.squash = hs.squash; pose.tail = hs.tail; pose.legs = hs.legs; pose.legReach = hs.legReach; pose.balance = hs.balance;
    leapHead(1);
    placeFeet(ps.x - D, ps.y - lift);
    bird.beakWorld(v);
    leapCache = { key, x: v.x, y: v.y, D, lift };
    Object.assign(pose, save);
    bird.apply(pose);
    return leapCache;
  }
  const blockPx = () => BLOCK_H * birdScale * unitPx();
  function fitMobilePerch() {
    return;   // зсув на мобільному рахує measure()
    reachPose(1, 0);
    placeFeet(M.perchX, M.perchY);
    bird.beakWorld(v);
    const target = wx(W - 16);
    const shiftPx = (target - v.x) * unitPx();
    M.perchShift = MathUtils.clamp(shiftPx, -W * 0.5, W * 0.2);
  }

  // ---------- інтро (кінематографічна версія) ----------
  // стрибок 1: з-за правого краю на «підлогу»; стрибок 2 (повільніший): на постамент; оглядається;
  // шнурок падає ліворуч від птаха (між текстом і птахом); крок до лівого краю постаменту, нахил, хап,
  // два смики тілом -> лампа розігрівається, текст змінюється; відпустив, крок назад, задоволений нахил голови.
  const T = {
    hop1: [0.12, 0.82], hop2: [1.08, 2.0],
    cordDrop: [2.4, 2.95], leap: [3.1, 4.5], tug2: [4.62, 5.0], swap: 4.25, release: [5.05, 5.27],
    retract: [6.55, 7.3], end: 7.6,
    // v11: після посадки й падіння шнурка інтро чекає першого скролу (wait), тоді — смик і зміна тексту
    wait: 3.02
  };
  const gate = { waiting: false, pulled: false };
  function introSpots(sy) {
    const ps = perchSpot(sy);
    const k = birdScale * unitPx();
    const floorY = H - (mobile ? 4 : 6);
    const x0 = W + REST.left * k + 30;
    let xA = Math.min(W - REST.left * k * 0.2 - 30, ps.x + Math.max(REST.right * k * 0.75, W * (mobile ? 0.28 : 0.17)));
    // v13: на «підлозі» птах у профіль — хвіст не має виходити за правий край (мобільний)
    if (mobile) xA = Math.max(ps.x - 40, Math.min(xA, W - restFor(PERCH_L).right * k - 18));
    return { px: ps.x, py: ps.y, floorY, x0, xA };
  }
  // голова: м'які повороти (~190 мс) з легким перельотом, між ними — нерухомо
  const INTRO_HEAD = [
    [0, 0.05, 0.02, 0],
    [0.92, -0.18, 0.2, 0.05],      // глянув на постамент
    [2.12, 0.15, 0.0, 0.0],        // сів — у бік глядача
    [2.55, -0.12, 0.22, 0.0],      // помітив шнурок
    [2.95, -0.05, 0.1, 0.22],      // придивляється (нахил)
    [3.3, -0.2, 0.3, 0.0],         // ціль — намистина
    [5.25, -0.05, 0.05, 0.0],      // відпустив
    [5.85, 0.1, 0.02, -0.3],       // задоволений нахил
    [6.5, -0.04, 0.0, 0.0]
  ];
  function introPose(t, now) {
    const sy = scrollY();
    const S = introSpots(sy);
    resetPose();
    pose.yaw = perchFace();
    pose.pitch = PERCH_PITCH;
    pose.fold = 1;
    pose.legs = 1;
    let fx, fy, grounded = 1, hs = null;
    const [a0, a1] = T.hop1, [b0, b1] = T.hop2;
    // v11: заходить у профіль, у другому стрибку розвертається на «b» у 3/4 до глядача;
    // у польоті до шнурка — знову трохи боком (до намистини), сідає вже в 3/4
    const settle = E.io2(seg(t, b0 + 0.25 * (b1 - b0), b1 - 0.05));
    const side = E.io2(seg(t, T.leap[0] + 0.32, T.leap[0] + 0.62)) * (1 - E.io2(seg(t, T.leap[1] - 0.5, T.leap[1] - 0.12)));
    pose.yaw = lerp(lerp(PERCH_L, perchFace(), settle), PERCH_L, 0.6 * side);
    const yawNow = pose.yaw;
    if (t < b0) {
      hs = hopShape(seg(t, a0, a1), { c: 0.14, twitch: 0.4 });
      fx = lerp(S.x0, S.xA, hs.air);
      fy = S.floorY - 4 * 0.045 * H * hs.air * (1 - hs.air) * (hs.phase === 1 ? 1 : 0);
      grounded = hs.phase === 1 ? 0 : 1;
    } else {
      hs = hopShape(seg(t, b0, b1), { c: 0.3, l: 0.28 });
      const rise = S.floorY - S.py;
      const peak = Math.max(0.045 * H, rise * 0.16);
      const k = hs.air;
      fx = lerp(S.xA, S.px, k);
      fy = lerp(S.floorY, S.py, E.o2(k)) - 4 * peak * k * (1 - k) * (hs.phase === 1 ? 1 : 0);
      grounded = hs.phase === 1 ? 0 : 1;
    }
    pose.squash = hs.squash;
    pose.pitch += hs.pitch;
    pose.tail = hs.tail;
    pose.legs = hs.legs;
    pose.legReach = hs.legReach;
    pose.balance = hs.balance;
    if (t > b1) {
      const id = idleAt(now);
      pose.squash *= 1 + id.breath * 0.006;
    }
    const h = saccade(INTRO_HEAD, t);
    if (gate.waiting && t >= T.wait - 0.05) {
      // чекає скролу: розглядає намистину й поглядає на глядача, дихає, зрідка змахує хвостом
      const id = idleAt(now);
      const look = 0.5 + 0.5 * Math.sin(now * 0.55);
      headWorld(lerp(h.yaw, 0.18, look * 0.6) + id.head.yaw * 0.5, h.pitch + id.head.pitch * 0.5, h.tilt * (1 - look) + id.head.tilt * 0.6);
      pose.tail += 0.18 * id.flick;
    } else headWorld(h.yaw, h.pitch, h.tilt);
    // стрибок до шнурка: уліво-вгору, хап у верхній точці, вагою тягне вниз, назад на постамент
    if (t >= T.leap[0] && t <= T.release[1] + 0.3) {
      const G = leapGeom();
      const u = seg(t, T.leap[0], T.leap[1]);
      const g = hopShape(u, { ...LEAP, twitch: 0.7 });
      const k = g.air;
      const out = Math.sin(Math.PI * Math.min(1, k));
      if (u > 0 && u < 1) {
        fx = S.px - G.D * out * (g.phase === 1 ? 1 : 0);
        fy = S.py - 4 * G.lift * k * (1 - k) * (g.phase === 1 ? 1 : 0);
        pose.squash = g.squash; pose.pitch = PERCH_PITCH + g.pitch; pose.tail = g.tail;
        pose.legs = g.legs; pose.legReach = g.legReach; pose.balance = Math.max(g.balance, 0.55 * out * (g.phase === 1 ? 1 : 0));
        grounded = g.phase === 1 ? 0 : 1;
      }
      // голова тягнеться до намистини; після посадки ще один смик тілом
      const reach = E.io2(seg(t, T.leap[0] + 0.1, T.leap[0] + 0.4)) * (1 - E.io2(seg(t, T.release[0], T.release[1] + 0.25)));
      leapHead(reach);
      const tug = E.sio(Math.sin(seg(t, T.tug2[0], T.tug2[1]) * Math.PI));
      pose.pitch += 0.12 * tug;
      pose.headPitch -= 0.22 * tug;
      pose.squash -= 0.06 * tug;
      pose.tail += 0.1 * tug;
    }
    pose.scale = birdScale;
    placeFeet(fx, fy);
    return grounded;
  }

  const subTextEl = $(".k3d-sub", hero);
  function cordTopPx(sy) {
    // v11: мобільний — з-під підзаголовка (шнурок не перетинає текст); десктоп — з-за верхнього краю,
    // верх розчиняється (cordFade) ще до рівня прозорої шапки
    // v15.2: і нижче списку «болів» — шнурок короткий і ніколи не перетинає текст
    if (mobile && subTextEl) {
      const lst = hero.querySelector(".k3d-list");
      const lb = lst ? lst.getBoundingClientRect().bottom : 0;
      return Math.max(subTextEl.getBoundingClientRect().bottom + 10, lb + 12);
    }
    // десктоп: від самого верху вікна; верхня частина розчиняється (cordFade) ще до рівня шапки
    return Math.max(M.heroTop - sy, 0) - 12;
  }
  const tGrab = () => T.leap[0] + (LEAP.c + 0.5 * (1 - LEAP.c - LEAP.l)) * (T.leap[1] - T.leap[0]);
  // v14.2: справжній гнучкий шнурок — ланцюжок Verlet із обмеженнями відстані, TubeGeometry по CatmullRom.
  // Бусина — остання ланка, тож має власну інерцію. Птах тягне — шнурок натягується; відпустив — пружно
  // відскакує, гойдається й затухає, і лише потім шнурок ховається вгору.
  const RN = 18, RSEG = 44, RSIDE = 5;
  const rope = { x: new Float32Array(RN), y: new Float32Array(RN), ox: new Float32Array(RN), oy: new Float32Array(RN),
    last: -1, clock: 0, init: false, wasHeld: false, ax: 0 };
  const ropeCurve = new CatmullRomCurve3(Array.from({ length: RN }, () => new Vector3()), false, "centripetal");
  let ropeAnchorX = null;
  function ropeReset(ax, topY, restY) {
    for (let i = 0; i < RN; i++) {
      const f = i / (RN - 1);
      rope.x[i] = rope.ox[i] = ax;
      rope.y[i] = rope.oy[i] = topY - (topY - restY) * f;
    }
    rope.init = true;
  }
  function ropeBuild() {
    const pts = ropeCurve.points;
    for (let i = 0; i < RN; i++) pts[i].set(rope.x[i], rope.y[i], 0.4);
    const frames = ropeCurve.computeFrenetFrames(RSEG, false);
    const g = cord.geometry, P = g.getAttribute("position"), N = g.getAttribute("normal");
    const nrm = new Vector3();
    for (let i = 0; i <= RSEG; i++) {
      const u = i / RSEG;
      const c = ropeCurve.getPointAt(u, new Vector3());
      const Nv = frames.normals[i], B = frames.binormals[i];
      for (let j = 0; j <= RSIDE; j++) {
        const v = (j / RSIDE) * Math.PI * 2;
        const sn = -Math.sin(v), cs = -Math.cos(v);
        nrm.set(cs * Nv.x + sn * B.x, cs * Nv.y + sn * B.y, cs * Nv.z + sn * B.z).normalize();
        const k = i * (RSIDE + 1) + j;
        P.setXYZ(k, c.x + 0.0085 * nrm.x, c.y + 0.0085 * nrm.y, c.z + 0.0085 * nrm.z);
        N.setXYZ(k, nrm.x, nrm.y, nrm.z);
      }
    }
    P.needsUpdate = true; N.needsUpdate = true;
  }
  function updateCord(t) {
    if (!live || t < T.cordDrop[0] || t > T.retract[1]) {
      cord.visible = bead.visible = false;
      rope.init = false; rope.last = -1;
      return;
    }
    const sy = scrollY();
    const topY = wy(cordTopPx(sy));
    const G = leapGeom();
    const restY = G.y + 0.03 * birdScale;
    const tg = tGrab();
    const held = t >= tg - 0.04 && t < T.release[0];
    const dropping = t < tg - 0.04;
    // цільова довжина: під час падіння росте від 0; далі — з невеликим запасом (легкий вигин),
    // при втягуванні коротшає
    const dropE = ease.o(seg(t, T.cordDrop[0], T.cordDrop[1]));
    let L = (topY - restY) * 1.015;
    if (dropping) L = Math.max(0.02, (topY - restY) * Math.min(1, dropE) * 1.015);
    const retracting = t > T.retract[0];
    if (retracting) L = Math.max(0.0, L * (1 - E.io2(seg(t, T.retract[0], T.retract[1]))));
    if (!rope.init) ropeReset(G.x, topY, dropping ? topY : restY);
    ropeAnchorX = G.x;
    // крок фізики за часом інтро (детерміновано і в capture)
    let dt = rope.last < 0 ? 0 : Math.max(0, Math.min(0.05, t - rope.last));
    rope.last = t;
    if (dropping) {
      // опускання: кінець їде вниз за довжиною, решта — пряма з легким погойдуванням
      const endY = topY - L / 1.015;
      for (let i = 0; i < RN; i++) {
        const f = i / (RN - 1);
        rope.ox[i] = rope.x[i]; rope.oy[i] = rope.y[i];
        rope.x[i] = G.x + Math.sin(f * Math.PI) * 0.012 * Math.sin(t * 9) * (1 - dropE);
        rope.y[i] = topY - (topY - endY) * f;
      }
    } else {
      const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
      const h = dt / steps;
      const damp = rope.wasHeld && !held ? 0.992 : 0.985;
      for (let st = 0; st < steps; st++) {
        for (let i = 1; i < RN; i++) {
          const vx = (rope.x[i] - rope.ox[i]) * damp, vy = (rope.y[i] - rope.oy[i]) * damp;
          rope.ox[i] = rope.x[i]; rope.oy[i] = rope.y[i];
          rope.x[i] += vx; rope.y[i] += vy - 9.0 * h * h * 6;
        }
        // легкий подих повітря, щоб шнурок не завмирав ідеально прямо під час очікування
        if (gate.waiting && !held) rope.x[RN - 1] += Math.sin(t * 1.3) * 0.00002;
        for (let it = 0; it < 14; it++) {
          rope.x[0] = G.x; rope.y[0] = topY;
          if (held) {
            bird.beakWorld(v);
            const g = E.io2(seg(t, tg - 0.04, tg + 0.04));
            rope.x[RN - 1] = lerp(rope.x[RN - 1], v.x, Math.max(g, 0.35));
            rope.y[RN - 1] = lerp(rope.y[RN - 1], v.y - 0.02 * birdScale, Math.max(g, 0.35));
          }
          const segL = L / (RN - 1);
          for (let i = 0; i < RN - 1; i++) {
            const dx = rope.x[i + 1] - rope.x[i], dy = rope.y[i + 1] - rope.y[i];
            const d = Math.hypot(dx, dy) || 1e-6;
            const diff = (d - segL) / d;
            const pinA = i === 0, pinB = held && i + 1 === RN - 1;
            if (pinA && pinB) continue;
            if (pinA) { rope.x[i + 1] -= dx * diff; rope.y[i + 1] -= dy * diff; }
            else if (pinB) { rope.x[i] += dx * diff; rope.y[i] += dy * diff; }
            else { rope.x[i] += dx * diff * 0.5; rope.y[i] += dy * diff * 0.5; rope.x[i + 1] -= dx * diff * 0.5; rope.y[i + 1] -= dy * diff * 0.5; }
          }
          // жорсткість на вигин: сусідні ланки трохи випрямляються (шнурок, а не мотузка-ганчірка), але лишається гнучким
          for (let i = 1; i < RN - 1; i++) {
            if (held && i === RN - 2) continue;
            const mx = (rope.x[i - 1] + rope.x[i + 1]) * 0.5, my = (rope.y[i - 1] + rope.y[i + 1]) * 0.5;
            rope.x[i] += (mx - rope.x[i]) * 0.12; rope.y[i] += (my - rope.y[i]) * 0.12;
          }
        }
        rope.x[0] = G.x; rope.y[0] = topY;
      }
      if (held) { bird.beakWorld(v); }
    }
    rope.wasHeld = held;
    ropeBuild();
    const ex = rope.x[RN - 1], ey = rope.y[RN - 1];
    const px = rope.x[RN - 2], py = rope.y[RN - 2];
    bead.position.set(ex + (ex - px) * 0.0, ey - 0.1, 0.4);
    bead.rotation.z = Math.atan2(ex - px, py - ey);
    bead.rotation.y = t * 2;
    cord.position.set(0, 0, 0);
    cord.rotation.set(0, 0, 0);
    cord.scale.set(1, 1, 1);
    cord.visible = bead.visible = topY - ey > 0.02 && L > 0.03;
  }

  // ---------- камера: легкий «кінематографічний» рух навколо точки постаменту ----------
  // точка постаменту лишається на місці екрана, тож DOM-розкладка (літера, текст) не «пливе»
  const camRig = { dolly: 0, yaw: 0 };
  const camA = new Vector3(), camO = new Vector3();
  function applyCamera() {
    const sy = scrollY();
    const ps = perchSpot(sy);
    camA.set(wx(ps.x), wy(ps.y), 0);
    camO.set(0, 0, 16).sub(camA).multiplyScalar(1 + camRig.dolly);
    camO.applyAxisAngle(AXY, camRig.yaw);
    camera.position.copy(camA).add(camO);
    camera.quaternion.setFromAxisAngle(AXY, camRig.yaw);
    camera.updateMatrixWorld();
  }

  // ---------- скрол-історія ----------
  let st = null;
  const unitH = () => H * (mobile ? 0.45 : 0.6);
  const STEPS = tiles.length;
  const TOTAL = STEPS + 1.6;
  const tileVals = tiles.map(() => ({ in: -1, peck: -1, hit: -1 }));
  let lastFin = -1;
  const stageVals = {};

  function setVar(el, name, val, cache, key) {
    const r = Math.round(val * 1000) / 1000;
    if (cache[key] === r) return;
    cache[key] = r;
    el.style.setProperty(name, r);
  }

  function resetStage() {
    if (!stage) return;
    if (lastFin !== 0) { lastFin = 0; stage.style.setProperty("--fin", "0"); }
    setVar(stage, "--clear", 0, stageVals, "clear");
  }

  function stageTop(s) {
    if (!st) return 0;
    const pinTop = M.stageH > H ? H - M.stageH : 0;
    if (s < st.start) return pinTop + (st.start - s);
    if (s > st.end) return pinTop - (s - st.end);
    return pinTop;
  }

  function tileSpot(i, s) {
    const t = M.tiles[i];
    const top = stageTop(s);
    return { x: M.stageLeft + t.x + t.w * (mobile ? 0.72 : 0.86), y: top + t.y + 1 };
  }

  function storyPose(u, s, now) {
    // u: кроки (0..STEPS) або фінал
    const i = Math.min(STEPS - 1, Math.max(0, Math.floor(u)));
    const l = u - i;
    resetPose();
    pose.scale = storyScale;
    pose.yaw = FACE_L;
    pose.legs = 1;
    const to = tileSpot(i, s);
    const from = i > 0 ? tileSpot(i - 1, s) : to;
    const hop = i > 0 ? seg(l, 0.1, 0.48) : 1;
    if (hop < 1) {
      // короткий стрибок обома лапами між плитками (крила складені)
      const hs = hopShape(hop, { c: 0.22, l: 0.22, twitch: 0.5 });
      const k = hs.air;
      const lift = 4 * (mobile ? 0.035 : 0.045) * H * k * (1 - k) * (hs.phase === 1 ? 1 : 0);
      const right = to.x > from.x + 4;
      // розворот у бік стрибка — різко під час присіду, назад — після посадки
      const turn = right ? E.snapOut(seg(hop, 0.05, 0.24)) * (1 - E.snapOut(seg(hop, 0.84, 1))) : 0;
      pose.yaw = lerp(FACE_L, Math.PI * 2 + FACE_R, turn);
      pose.squash = hs.squash;
      pose.pitch = PERCH_PITCH + hs.pitch;
      pose.tail = hs.tail;
      pose.legs = hs.legs;
      pose.legReach = hs.legReach;
      pose.balance = hs.balance;
      headWorld(0, 0.05, 0);
      placeFeet(lerp(from.x, to.x, k), lerp(from.y, to.y, k) - lift);
      return 0;
    }
    pose.fold = 1;
    // два клювки
    let d = 0;
    if (l >= 0.52 && l < 0.88) {
      const p = (l - 0.52) / 0.18;
      d = Math.pow(Math.sin((p % 1) * Math.PI), 2);
    }
    pose.pitch = PERCH_PITCH - 0.3 * d;
    pose.headPitch = -PERCH_PITCH - 0.05 + 0.3 * d;
    pose.peck = d;
    pose.squash = 1 - 0.04 * d;
    pose.headYaw = (1 - seg(l, 0.45, 0.52)) * (Math.sin(now * 0.8) * 0.3 - 0.3);
    pose.headTilt = (1 - seg(l, 0.45, 0.52)) * Math.sin(now * 0.5) * 0.12;
    placeFeet(to.x, to.y);
    return d;
  }

  function finalePose(f, s, now) {
    const last = tileSpot(STEPS - 1, s);
    const cx = W / 2;
    const cy = H * 0.5;
    const bagY = H * (mobile ? 0.66 : 0.7);
    const bagH = propScale * 1.35 * 1.5 * unitPx();
    resetPose();
    pose.scale = storyScale;
    // мішечок
    bag.visible = f > 0 && f < 0.82;
    if (bag.visible) {
      const k = seg(f, 0, 0.3);
      const y = lerp(-H * 0.15, bagY, ease.bounce(k));
      const bs = propScale * 1.35 * (1 - ease.i(seg(f, 0.62, 0.8)));
      bag.scale.set(bs, bs * (1 - 0.12 * Math.sin(seg(k, 0.36, 0.55) * Math.PI)), bs);
      bag.position.set(wx(cx), wy(y) + 0.78 * bs, 0.2);
      bag.rotation.set(0.12, -0.5 + f * 0.8, Math.sin(f * 30) * 0.04 * (1 - k));
    }
    // монети
    const cf = seg(f, 0.2, 0.62);
    coins.visible = cf > 0 && cf < 1;
    if (coins.visible) {
      for (let i = 0; i < COINS; i++) {
        const a = rnd(i, 1) * Math.PI - Math.PI / 2;
        const sp = 0.7 + rnd(i, 2) * 0.8;
        const tt = cf * 1.6;
        const x = Math.sin(a) * sp * tt * 2.4;
        const y = Math.cos(a * 0.4) * sp * 3.2 * tt - 4.5 * tt * tt;
        dummy.position.set(wx(cx) + x * propScale * 2.4, wy(bagY) + propScale * 1.4 + Math.max(-0.2, y) * propScale * 2.4, 0.3 + rnd(i, 3));
        dummy.rotation.set(tt * 9 * rnd(i, 4), tt * 5, tt * 7 * rnd(i, 5));
        dummy.scale.setScalar(propScale * 2.2 * (1 - seg(cf, 0.75, 1)));
        dummy.updateMatrix();
        coins.setMatrixAt(i, dummy.matrix);
      }
      coins.instanceMatrix.needsUpdate = true;
    }
    // птах: двома стрибками до центру (росте), потім крутиться й складається у вордмарк (крила складені)
    const fly = seg(f, 0.08, 0.34);
    const spin = seg(f, 0.34, 0.62);
    const n2 = fly < 0.5 ? 0 : 1;
    const hu = fly < 0.5 ? fly / 0.5 : (fly - 0.5) / 0.5;
    const hs = hopShape(fly > 0 && fly < 1 ? hu : fly >= 1 ? 1 : 0, { c: 0.22, l: 0.22, twitch: 0.5 });
    const endX = cx, endY = bagY - bagH + 4;
    const sx = lerp(last.x, endX, n2 * 0.5), sy2 = lerp(last.y, endY, n2 * 0.5);
    const ex = lerp(last.x, endX, (n2 + 1) * 0.5), ey = lerp(last.y, endY, (n2 + 1) * 0.5);
    const ka = fly >= 1 ? 1 : hs.air;
    const lift = 4 * 0.06 * H * ka * (1 - ka) * (hs.phase === 1 ? 1 : 0);
    const px = fly >= 1 ? endX : lerp(sx, ex, ka);
    const py = (fly >= 1 ? endY : lerp(sy2, ey, ka)) - lift;
    const toRight = endX > last.x;
    const turn = toRight ? E.snapOut(seg(fly, 0, 0.1)) : 0;
    pose.yaw = lerp(FACE_L, Math.PI * 2 + FACE_R, turn) + spin * Math.PI * 4 * ease.i(spin);
    pose.fold = 1;
    pose.squash = hs.squash * (1 - 0.6 * ease.i(spin));
    pose.pitch = PERCH_PITCH + hs.pitch + 0.3 * spin;
    pose.tail = hs.tail;
    pose.legs = hs.legs;
    pose.legReach = hs.legReach;
    pose.balance = hs.balance + 0.25 * Math.sin(spin * Math.PI);
    headWorld(0, 0.05, 0);
    pose.scale = storyScale * lerp(1, 1.5, E.smooth(fly)) * (1 - ease.i(spin));
    bird.root.visible = pose.scale > 0.001;
    placeFeet(lerp(px, cx, spin), lerp(py, cy, ease.io(spin)));
    // конфеті
    const k = seg(f, 0.56, 0.98);
    confetti.visible = k > 0 && k < 1;
    if (confetti.visible) {
      for (let i = 0; i < CONF; i++) {
        const a = rnd(i, 7) * Math.PI * 2;
        const sp = 0.4 + rnd(i, 8);
        const tt = k * 1.4;
        const r = sp * ease.o(Math.min(1, tt)) * Math.min(W, H) * 0.42;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r * 0.75 + tt * tt * H * 0.12;
        dummy.position.set(wx(x), wy(y), 0.5 + rnd(i, 9));
        dummy.rotation.set(tt * 8 * rnd(i, 10), tt * 6, a + tt * 5);
        dummy.scale.setScalar(propScale * 2.6 * (1 - seg(k, 0.7, 1)));
        dummy.updateMatrix();
        confetti.setMatrixAt(i, dummy.matrix);
      }
      confetti.instanceMatrix.needsUpdate = true;
    }
    if (stage) {
      const fin = smooth(seg(f, 0.55, 0.85));
      if (Math.abs(fin - lastFin) > 0.001) {
        lastFin = fin;
        stage.style.setProperty("--fin", fin.toFixed(3));
      }
      setVar(stage, "--clear", smooth(seg(f, 0, 0.22)), stageVals, "clear");
    }
  }

  function scrollPose(s, now) {
    bag.visible = coins.visible = confetti.visible = false;
    bird.root.visible = true;
    if (FIN.on) {
      // v15.3: межі фіналу — з живого DOM (лінива підвантажка картинок послуг зсуває сторінку після measure)
      const fr = finEl.getBoundingClientRect();
      if (fr.top < H * 1.05 && fr.bottom > -20) return finPose(s, now);
    }
    if (FIN.on && FIN.fv !== 0) setFv(0);
    const ps0 = perchSpot(s);
    const px = ps0.x, py = ps0.y;
    const a0 = M.heroTop + M.heroH * 0.12;
    const pinStart = st ? st.start : Infinity;
    const u = st ? (s - st.start) / unitH() : -Infinity;
    // плитки: поява й «клюнуто»
    let d = 0;
    tiles.forEach((el, i) => {
      const inV = smooth(seg(u, i - 0.55, i - 0.12));
      const peck = smooth(seg(u, i + 0.55, i + 0.62));
      const c = tileVals[i];
      setVar(el, "--in", inV, c, "in");
      setVar(el, "--peck", peck, c, "peck");
    });
    if (!st || s < a0) {
      perchPose(now);
      placeFeet(px, py);
      resetStage();
      tiles.forEach((el, i) => setVar(el, "--hit", 0, tileVals[i], "hit"));
      return 1;
    }
    if (s < pinStart) {
      // із постаменту до першої плитки — трьома стрибками, птах «віддаляється» (меншає)
      const k = seg(s, a0, pinStart);
      const to = tileSpot(0, s);
      resetPose();
      const N = 2;
      const hi = Math.min(N - 1, Math.floor(k * N));
      const hu = k * N - hi;
      const x1 = px + (mobile ? 0.1 : 0.04) * W, y1 = py - 0.38 * H;
      const x2 = to.x + (mobile ? 0.2 : 0.22) * W, y2 = to.y - 0.32 * H;
      const P = (q) => [bez(px, x1, x2, to.x, q), bez(py, y1, y2, to.y, q)];
      const A = P(hi / N), B = P((hi + 1) / N);
      const hs = hopShape(hu, { c: 0.2, l: 0.22, twitch: 0.5 });
      const ka = hs.air;
      const sc = lerp(birdScale, storyScale, E.io2(Math.min(1, (hi + ka) / N)));
      const lift = 4 * 0.05 * H * (sc / birdScale) ** 0.5 * ka * (1 - ka) * (hs.phase === 1 ? 1 : 0);
      pose.scale = sc;
      const goingRight = B[0] > A[0] + 4;
      const turn = goingRight ? E.snapOut(seg(hu, 0.04, 0.22)) * (1 - E.snapOut(seg(hu, 0.86, 1))) : 0;
      // v11: з 3/4 на «b» плавно розвертається в профіль на першому стрибку
      const y0 = hi === 0 ? lerp(perchFace(), FACE_L, E.io2(seg(hu, 0, 0.35))) : FACE_L;
      pose.yaw = lerp(y0, Math.PI * 2 + FACE_R, turn);
      pose.fold = 1;
      pose.squash = hs.squash;
      pose.pitch = PERCH_PITCH + hs.pitch;
      pose.tail = hs.tail;
      pose.legs = hs.legs;
      pose.legReach = hs.legReach;
      pose.balance = hs.balance;
      headWorld(0, 0.05, 0);
      placeFeet(lerp(A[0], B[0], ka), lerp(A[1], B[1], ka) - lift);
      resetStage();
      return 0;
    }
    if (u < STEPS) {
      d = storyPose(u, s, now);
      resetStage();
      const i = Math.min(STEPS - 1, Math.floor(u));
      tiles.forEach((el, j) => setVar(el, "--hit", j === i ? d : 0, tileVals[j], "hit"));
      return 1;
    }
    tiles.forEach((el, j) => setVar(el, "--hit", 0, tileVals[j], "hit"));
    finalePose(seg(u, STEPS, TOTAL), s, now);
    return 0;
  }

  // ---------- кадр ----------
  let visible = true;
  let frames = 0, slowAcc = 0, lastNow = 0;
  let dead = false;

  // ---------- v14.2: «живий» кобчик на «b»: стежить за курсором (голова + трохи шия), кліпає, поправляє крило ----------
  const LIFE = { fine: matchMedia("(pointer: fine)").matches && !isMobileDev, px: 0.5, py: 0.5, seen: false, yaw: 0, pitch: 0, last: 0,
    nextBlink: 3.5, blinkT: -1, nextWing: 9, wingT: -1, lookT: 4, lookYaw: 0, lookPitch: 0, on: false };
  if (live) {
    window.addEventListener("pointermove", (e) => {
      if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      LIFE.px = e.clientX / Math.max(1, W); LIFE.py = e.clientY / Math.max(1, H); LIFE.seen = true;
    }, { passive: true });
    document.addEventListener("pointerleave", () => { LIFE.seen = false; });
  }
  function lifeUpdate(now, s) {
    const dt = LIFE.last ? Math.min(0.1, Math.max(0, now - LIFE.last)) : 1 / 60;
    LIFE.last = now;
    const finOn = FIN.on && FIN.landed && bird.root.visible && !!FIN.head;
    const perched = finOn || (live && (intro.done || gate.waiting) && bird.root.visible && s < M.heroTop + M.heroH * 0.12);
    LIFE.on = perched;
    if (!perched) {
      LIFE.yaw += (0 - LIFE.yaw) * Math.min(1, dt * 4); LIFE.pitch += (0 - LIFE.pitch) * Math.min(1, dt * 4);
      pose.blink = 0; pose.wingAdj = 0;
      if (Math.abs(LIFE.yaw) > 1e-3 || Math.abs(LIFE.pitch) > 1e-3) { pose.headYaw = (pose.headYaw || 0) + LIFE.yaw; pose.headPitch = (pose.headPitch || 0) + LIFE.pitch; bird.apply(pose); }
      return;
    }
    let ty = 0, tp = 0;
    if (LIFE.fine && LIFE.seen) {
      // курсор у частках екрана відносно голови птаха
      const hx = finOn ? FIN.head.x / W : (M.perchX + (M.perchShift || 0)) / W, hy = finOn ? FIN.head.y / H : (M.perchY - s - birdScale * REST.above * 0.8 * unitPx()) / H;
      const dx = LIFE.px - hx, dy = LIFE.py - hy;
      ty = Math.max(-0.62, Math.min(0.62, -dx * 1.15));
      tp = Math.max(-0.26, Math.min(0.3, dy * 0.55));
    } else {
      // без курсора (тач): зрідка повільно озирається
      if (now > LIFE.lookT) {
        const r = Math.sin(now * 12.9898) * 43758.5453; const q = r - Math.floor(r);
        LIFE.lookYaw = (q - 0.5) * 0.9;
        LIFE.lookPitch = (q - 0.5) * 0.2;
        LIFE.lookT = now + 5 + q * 5;
        LIFE.lookHold = now + 1.8 + q * 1.2;
      }
      const hold = now < (LIFE.lookHold || 0);
      ty = hold ? LIFE.lookYaw : 0; tp = hold ? LIFE.lookPitch : 0;
    }
    const k = 1 - Math.exp(-dt * (LIFE.fine ? 3.2 : 1.3));
    LIFE.yaw += (ty - LIFE.yaw) * k;
    LIFE.pitch += (tp - LIFE.pitch) * k;
    pose.headYaw = (pose.headYaw || 0) + LIFE.yaw;
    pose.headPitch = (pose.headPitch || 0) + LIFE.pitch;
    // кліпання: ~0.16 с, інколи подвійне
    let blink = 0;
    if (LIFE.blinkT < 0 && now > LIFE.nextBlink) { LIFE.blinkT = now; }
    if (LIFE.blinkT >= 0) {
      const u = (now - LIFE.blinkT) / 0.17;
      if (u >= 1) { LIFE.blinkT = -1; LIFE.nextBlink = now + 2.6 + Math.random() * 4.5; }
      else blink = Math.sin(Math.PI * u);
    }
    pose.blink = blink;
    // поправити крило: ~1.1 с
    let wing = 0;
    if (LIFE.wingT < 0 && now > LIFE.nextWing) LIFE.wingT = now;
    if (LIFE.wingT >= 0) {
      const u = (now - LIFE.wingT) / 1.1;
      if (u >= 1) { LIFE.wingT = -1; LIFE.nextWing = now + 11 + Math.random() * 9; }
      else wing = Math.sin(Math.PI * u) ** 2 * (0.85 + 0.15 * Math.sin(u * Math.PI * 6));
    }
    pose.wingAdj = wing;
    // v17: фінал — навести курсор на кобчика: він раз змахує крилами й трохи підстрибує
    if (finOn) {
      if (LIFE.fine && LIFE.seen && FIN.flapT < 0 && now > FIN.flapNext) {
        const bw = Math.max(FIN.fs * 0.52, 60), cx = FIN.head.x, cy = FIN.head.y + bw * 0.35;
        const dx = (LIFE.px * W - cx) / (bw * 0.62), dy = (LIFE.py * H - cy) / (bw * 0.62);
        if (dx * dx + dy * dy < 1) FIN.flapT = now;
      }
      if (FIN.flapT >= 0) {
        const u = (now - FIN.flapT) / 0.95;
        if (u >= 1) { FIN.flapT = -1; FIN.flapNext = now + 1.2; }
        else {
          const w = Math.sin(Math.PI * Math.min(1, u * 1.1)) ** 0.7;
          pose.fold = 1 - w; pose.amp = 1; pose.phase = (now - FIN.flapT) * 34;
          pose.legs = 1 - 0.5 * w;
          pose.y += (Math.sin(Math.PI * u) * FIN.fs * 0.05) / H * visH;
        }
      }
    }
    bird.apply(pose);
  }

  function render(now) {
    if (dead) return;
    pose.time = now;
    const s = scrollY();
    let grounded = 1;
    if (live && !intro.done) {
      grounded = introPose(intro.t, now);
      updateCord(intro.t);
    } else if (live) {
      cord.visible = bead.visible = false;
      grounded = scrollPose(s, now);
    } else {
      perchPose(0);
      const ps = perchSpot(s);
      placeFeet(ps.x, ps.y);
    }
    lifeUpdate(now, s);
    // постамент на літері + контактна тінь під ним
    {
      const bs = birdScale;
      const bxp = M.perchX + (M.perchShift || 0), byp = M.perchY - s;
      block.position.set(wx(bxp), wy(byp), 0);
      block.scale.setScalar(bs);
      block.rotation.y = PERCH_L;
      block.visible = SHOW_PERCH && byp > -H * 0.2 && byp < H * 1.4;
      blockShadow.visible = block.visible;
      // м'яка темна контактна тінь під основою постаменту
      blockShadow.position.set(wx(bxp) + BLOCK_R * bs * 0.12, wy(byp) - 0.012 * bs, -0.6);
      blockShadow.scale.set(BLOCK_R * bs * 2.7, BLOCK_R * bs * 0.36, 1);
    }
    // тіні від ключового світла: вікно тіньової камери — довкола птаха
    {
      bird.footWorld(v);
      const r = Math.max(1, pose.scale * 1.7);
      key.target.position.set(v.x, v.y + pose.scale * 0.6, 0);
      // v21: центр тіньової камери прив'язано до сітки текселів у площині світла — тінь крил не «пливе» і не мерехтить, коли птах летить
      {
        const texel = (2 * r) / key.shadow.mapSize.x;
        SN_DIR.copy(KEY_DIR).normalize();
        SN_R.crossVectors(UP_Y, SN_DIR).normalize();
        SN_U.crossVectors(SN_DIR, SN_R).normalize();
        const pa = key.target.position.dot(SN_R), pb = key.target.position.dot(SN_U);
        key.target.position.addScaledVector(SN_R, Math.round(pa / texel) * texel - pa).addScaledVector(SN_U, Math.round(pb / texel) * texel - pb);
      }
      key.position.copy(key.target.position).add(KEY_DIR);
      const c = key.shadow.camera;
      c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 0.5; c.far = 30;
      c.updateProjectionMatrix();
      key.shadow.normalBias = 0.015 * pose.scale;
    }
    // тінь під лапками (коли сидить не на постаменті)
    bird.footWorld(v);
    const onBlock = block.visible && Math.abs(v.y - (block.position.y + BLOCK_H * birdScale)) < 0.12 * birdScale && Math.abs(v.x - block.position.x) < BLOCK_R * birdScale * 1.2;
    if (grounded > 0 && bird.root.visible && !onBlock) {
      const sc = pose.scale * bird.LENGTH * 0.3;
      shadow.visible = true;
      // v12: контактна тінь — пласка й щільніша під самими лапками, центр трохи нижче верху літери
      shadow.position.set(v.x + sc * 0.06, v.y - sc * 0.03, -0.35);
      shadow.scale.set(sc * 0.95, sc * 0.16, 1);
      shadow.material.opacity = 0.85 * grounded;
    } else shadow.visible = false;
    applyCamera();
    if (composer && fxOn) composer.render(); else renderer.render(scene, camera);
  }

  function tick() {
    if (dead || capture) return;
    const now = performance.now() / 1000;
    if (live && lastNow) {
      frames++;
      perfSample((now - lastNow) * 1000);
      if (frames > 30 && frames <= 90) slowAcc += now - lastNow;
      // v15.3: перші кадри (компіляція шейдерів, декодування) не рахуємо; на телефоні поріг м'якший —
      // раніше справжній Android через стартові «гальма» здавався й показував статичний постер
      if (frames === 90 && !forced && slowAcc / 60 > (isMobileDev ? 0.075 : 0.045)) {
        if (fxOn || perf.dpr > dprFloor() + 0.01) {
          fxOn = false; perf.fx = false; setDpr(dprFloor());
          frames = 30; slowAcc = 0;
        } else {
          giveUp();
          return;
        }
      }
    }
    lastNow = now;
    if (!visible) return;
    if (!live && !dirty) return;
    dirty = false;
    render(now);
  }

  function giveUp() {
    dead = true;
    gsap.ticker.remove(tick);
    if (tl) tl.kill();
    if (st) st.kill(true);
    lightUp();
    canvas.remove();
    renderer.dispose();
    docEl.classList.remove("k3d-live", "k3d-static", "k3d-ready");
    docEl.classList.add("k3d-off");
    tiles.forEach((el) => el.removeAttribute("style"));
    if (stage) stage.style.removeProperty("--fin");
    if (skipBtn) skipBtn.hidden = true;
    scrollHold = () => false;
    ScrollTrigger.refresh();
    document.dispatchEvent(new CustomEvent("burcob:k3d-off"));
  }
  document.addEventListener("burcob:anim-off", () => giveUp());

  // ---------- старт ----------
  // v11: літеру міряємо вже фірмовим шрифтом (інакше лапки «висять» над «b»)
  try { await Promise.race([document.fonts.load(`700 100px ${getComputedStyle(perch).fontFamily}`, "b"), new Promise((r) => setTimeout(r, 1500))]); } catch (e) {}
  measure();
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", () => measure());
  let tl = null;

  // ---------- кадрова зйомка (?k3d=capture): віртуальний годинник крок за кроком ----------
  let vt = 0, capBase = 0;
  if (capture) {
    gsap.ticker.remove(gsap.updateRoot);
    capBase = gsap.ticker.time;
  }

  // ---------- плавний скрол: Lenis + ScrollTrigger на одному тікері GSAP ----------
  let lenis = null;
  // v11: «тримання» скролу на час смику шнурка — без lenis.stop() (той ховає смугу прокрутки й зсуває сторінку)
  let scrollHold = () => false;
  if (live) {
    try {
      lenis = new Lenis({ autoRaf: false, lerp: 0.085, smoothWheel: true, anchors: true, allowNestedScroll: true,
        virtualScroll: (d) => !scrollHold(d) });
      lenis.on("scroll", ScrollTrigger.update);
      if (!capture) {
        gsap.ticker.add((t) => lenis.raf(t * 1000));
        gsap.ticker.lagSmoothing(0);
      }
      // меню блокує прокрутку body — тоді зупиняємо Lenis
      new MutationObserver(() => {
        if (body.classList.contains("nav-locked")) lenis.stop(); else lenis.start();
      }).observe(body, { attributes: true, attributeFilter: ["class"] });
    } catch (e) {
      console.warn("[k3d] lenis off", e);
      lenis = null;
    }
  }

  if (live) {
    st = !stage ? null : ScrollTrigger.create({
      trigger: stage,
      start: () => (stage.offsetHeight > window.innerHeight ? "bottom bottom" : "top top"),
      end: () => "+=" + Math.round(TOTAL * unitH()),
      pin: true,
      pinSpacing: true,
      anticipatePin: 1,
      invalidateOnRefresh: true
    });

    // текст: спершу проблема (видно одразу), на смик шнурка лампа блимає й текст змінюється на рішення
    const qEls = [...hero.querySelectorAll("[data-k3d-q]")], aEls = [...hero.querySelectorAll("[data-k3d-a]")];
    let solved = false;
    const solveNow = () => {
      hero.classList.add("is-solved");
      hero.classList.remove("is-swapping");
    };
    // фокус «бокех»: на зміну тексту птах ледь розфокусовується (CSS blur канвасу), потім фокус повертається
    const focus = { blur: 0 };
    const applyFocus = () => { canvas.style.filter = focus.blur > 0.02 ? `blur(${focus.blur.toFixed(2)}px)` : ""; };
    const swapText = () => {
      if (solved) return;
      solved = true;
      lightUp();
      let sq = [], sa = [];
      try {
        sq = qEls.map((el) => SplitText.create(el, { type: "lines" }));
        sa = aEls.map((el) => SplitText.create(el, { type: "words" }));
      } catch (e) { solveNow(); hero.classList.add("is-hl"); return; }
      sa.forEach((sp) => gsap.set(sp.words, { opacity: 0, y: 14, filter: "blur(10px)" }));
      hero.classList.add("is-swapping");
      const tw = gsap.timeline({
        onComplete: () => { solveNow(); sq.concat(sa).forEach((sp) => sp.revert()); }
      });
      // проблема: м'яко розчиняється з розфокусом і легким підйомом, рядок за рядком
      sq.forEach((sp, n) => tw.to(sp.lines, { opacity: 0, y: -10, filter: "blur(8px)", duration: 0.75, ease: "sine.inOut", stagger: 0.12 }, n * 0.1));
      // рішення: з розфокусу в різкість, слово за словом
      sa.forEach((sp, n) => tw.to(sp.words, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.95, ease: "film", stagger: n ? 0.03 : 0.08 }, 0.45 + n * 0.22));
      // підсвітка «простим» домальовується після
      tw.call(() => hero.classList.add("is-hl"), null, ">-0.15");
      if (fxOn || wantFx) {
        gsap.timeline()
          .to(focus, { blur: 1.3, duration: 0.6, ease: "sine.inOut", onUpdate: applyFocus })
          .to(focus, { blur: 0, duration: 1.3, ease: "sine.inOut", onUpdate: applyFocus }, 1.6);
      }
    };

    const finishIntro = () => {
      intro.done = true;
      if (!solved) { solved = true; lightUp(); solveNow(); }
      hero.classList.add("is-hl");
      if (skipBtn) skipBtn.hidden = true;
      removeSkipListeners();
    };
    tl = gsap.timeline({ onComplete: finishIntro });
    tl.to(intro, { t: T.end, duration: T.end, ease: "none" }, 0);
    tl.call(swapText, null, T.swap);
    // камера: безперервний повільний наїзд і паралакс-дрейф через усе інтро, м'який push-in на смик шнурка
    tl.fromTo(camRig, { dolly: 0.08, yaw: 0.045 }, { dolly: 0, yaw: -0.01, duration: T.leap[0] + 0.3, ease: "sine.inOut" }, 0);
    tl.to(camRig, { dolly: -0.03, yaw: 0, duration: 1.0, ease: "sine.inOut" }, T.leap[0] + 0.3);
    tl.to(camRig, { dolly: 0, duration: 1.6, ease: "sine.inOut" }, T.release[1]);

    // v11: інтро стоїть на паузі (T.wait), доки людина не почне скролити; перший скрол — смик шнурка,
    // зміна тексту; на час переходу скрол коротко «тримаємо», далі — звичайний.
    gate.waiting = true;
    tl.addPause(T.wait);
    let locked = false;
    const lockOn = () => { locked = true; };
    const lockOff = () => { locked = false; };
    scrollHold = (d) => locked || (!gate.pulled && !intro.done && (!d || d.deltaY > 0) && scrollY() < 40);
    tl.call(lockOff, null, T.swap + 1.0);
    const pull = () => {
      if (gate.pulled || intro.done) return;
      gate.pulled = true;
      gate.waiting = false;
      hero.classList.add("is-pulled");
      docEl.classList.add("has-scrolled");
      lockOn();
      if (tl.time() < T.wait - 0.01) {
        // ще не сів: не чекаємо паузи й трохи пришвидшуємо посадку
        tl.removePause(T.wait);
        tl.timeScale(1.6);
        tl.call(() => tl.timeScale(1), null, T.leap[0]);
      } else tl.play();
    };
    const skip = () => {
      if (intro.done) return;
      gate.pulled = true; gate.waiting = false;
      hero.classList.add("is-pulled");
      tl.removePause(T.wait);
      tl.progress(1);
      finishIntro();
      lockOff();
    };
    const SCROLL_KEYS = ["ArrowDown", "PageDown", " ", "Spacebar", "End"];
    const onKey = (e) => {
      if (e.key === "Escape") { skip(); return; }
      if (!SCROLL_KEYS.includes(e.key)) return;
      if (e.target && e.target.closest && e.target.closest("input, textarea, select, button, [contenteditable]")) return;
      if (!gate.pulled) { e.preventDefault(); pull(); }
      else if (locked) e.preventDefault();
    };
    const onWheel = (e) => {
      if (!gate.pulled) {
        if (e.deltaY > 0 && scrollY() < 40) { e.preventDefault(); pull(); }
        else if (e.deltaY > 0) skip();
      } else if (locked) e.preventDefault();
    };
    let touchY = null;
    const onTouchStart = (e) => { touchY = e.touches && e.touches[0] ? e.touches[0].clientY : null; };
    // v15.4: на сенсорних екранах скрол не перехоплюємо — шнурок падає й птах смикає його сам
    // (або по дотику до hero); раніше перший свайп одразу «пропускав» інтро, і шнурка не було видно
    const touchUI = isMobileDev;
    const onTouch = (e) => {
      if (touchUI) return;
      const y = e.touches && e.touches[0] ? e.touches[0].clientY : null;
      const up = touchY != null && y != null && touchY - y > 6;   // палець угору = скрол униз
      if (!gate.pulled) {
        if (up && e.cancelable) e.preventDefault();
        if (up) pull();
      } else if (locked && e.cancelable) e.preventDefault();
    };
    const onScroll = () => {
      const y = scrollY();
      if (touchUI) { if (!intro.done && y > M.heroH * 0.6) skip(); return; }
      if (!gate.pulled && y > 2) {
        // скрол без колеса/тачу (смуга прокрутки, якір): далеко — одразу фінал, близько — смик
        if (y > 120) skip(); else pull();
      }
      else if (gate.pulled && !locked && y > 40) skip();   // смик позаду — далі звичайна історія скролу
    };
    const onDown = (e) => {
      if (!gate.pulled) { e.preventDefault(); e.stopPropagation(); pull(); }
    };
    function removeSkipListeners() {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouch);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
      if (downBtn) downBtn.removeEventListener("click", onDown);
      lockOff();
    }
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    if (downBtn) downBtn.addEventListener("click", onDown);
    gate.pull = pull;
    gate.skip = skip;
    if (touchUI) {
      tl.call(() => { setTimeout(() => { if (!gate.pulled && !intro.done) pull(); }, 1800); }, null, T.wait - 0.02);
      hero.addEventListener("click", (e) => {
        if (e.target.closest && e.target.closest("a, button, input, textarea, select, label")) return;
        if (!gate.pulled) pull();
      });
    }
    if (scrollY() > (touchUI ? M.heroH * 0.6 : 40)) skip();
  } else {
    hero.classList.add("is-pulled");
    lightUp();
    window.addEventListener("scroll", () => { dirty = true; }, { passive: true });
  }

  if (capture) {
    const seenA = new WeakSet();
    const freeze = (dtMs) => {
      for (const a of document.getAnimations()) {
        if (!seenA.has(a)) { seenA.add(a); a.pause(); }
        else if (dtMs) a.currentTime = (a.currentTime || 0) + dtMs;
      }
    };
    window.__k3dCap = {
      step(dt = 1 / 30) {
        vt += dt;
        const t = capBase + vt;
        freeze(dt * 1000);
        gsap.updateRoot(t);
        if (lenis) lenis.raf(t * 1000);
        ScrollTrigger.update();
        render(t);
        freeze(0);
        return vt;
      },
      scroll(y) { if (lenis) lenis.scrollTo(y); else window.scrollTo(0, y); },
      jump(y) { if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y); },
      time: () => vt
    };
  }

  // пауза поза кадром
  const watched = [hero, stage ? stage.closest("[data-k3d-story]") || stage : null, FIN.on ? finEl : null].filter(Boolean);
  const seen = new Map();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => seen.set(e.target, e.isIntersecting));
    const any = [...seen.values()].some(Boolean) || (st && st.isActive);
    visible = !!any;
    canvas.style.visibility = visible ? "visible" : "hidden";
    dirty = true;
  });
  watched.forEach((el) => io.observe(el));

  // v15.3: на сенсорних пристроях зміна лише висоти (рядок адреси) — не привід перебудовувати сцену
  let lastRW = window.innerWidth;
  window.addEventListener("resize", () => {
    const w = window.innerWidth;
    if (isMobileDev && w === lastRW && Math.abs(svhPx() - H) < 1) return;
    lastRW = w;
    measure();
  }, { passive: true });
  // v179: scenes.js переклав список — оновлюємо масштаб птаха (лише мобільний, лише якщо резерв змінився)
  document.addEventListener("burcob:list-floor", () => { if (mobile) measure(); });
  ScrollTrigger.config({ ignoreMobileResize: true });
  ScrollTrigger.addEventListener("refresh", () => { measure(); });
  document.addEventListener("burcob:theme", () => { dirty = true; });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());

  gsap.ticker.add(tick);
  docEl.classList.add("k3d-ready");
  document.dispatchEvent(new CustomEvent("burcob:k3d-ready"));
  // v14.3: екранні рамки птаха й шнурка для розкладки карток «болів»
  const heroBoxes = () => {
    const W2 = window.innerWidth, H2 = window.innerHeight;
    const out = { bird: null, cord: null };
    try {
      if (bird.root.visible) {
        bird.root.updateMatrixWorld(true);
        let mesh = null; bird.root.traverse((o) => { if (!mesh && o.isSkinnedMesh) mesh = o; });
        if (mesh) {
          mesh.computeBoundingBox();
          const bb = mesh.boundingBox; const pts = [];
          for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) {
            const v = new Vector3(x, y, z); mesh.applyBoneTransform(0, v); mesh.localToWorld(v); v.project(camera);
            pts.push([(v.x + 1) / 2 * W2, (1 - v.y) / 2 * H2]);
          }
          // applyBoneTransform зі сталою вершиною неточний для скінінгу — беремо всі вершини з кроком
          const pos = mesh.geometry.getAttribute("position");
          let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
          const v = new Vector3();
          for (let i = 0; i < pos.count; i += 2) {
            mesh.getVertexPosition(i, v); mesh.localToWorld(v); v.project(camera);
            const sx = (v.x + 1) / 2 * W2, sy = (1 - v.y) / 2 * H2;
            if (sx < x0) x0 = sx; if (sx > x1) x1 = sx; if (sy < y0) y0 = sy; if (sy > y1) y1 = sy;
          }
          out.bird = [x0, y0, x1, y1];
        }
      }
      if (cord.visible && rope.init) {
        let x0 = Infinity, x1 = -Infinity, y1 = -Infinity, y0 = Infinity;
        for (let i = 0; i < RN; i++) {
          const v = new Vector3(rope.x[i], rope.y[i], 0.4).project(camera);
          const sx = (v.x + 1) / 2 * W2, sy = (1 - v.y) / 2 * H2;
          x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
        }
        out.cord = [x0 - 14, 0, x1 + 14, y1 + 30];
      }
    } catch (e) { /* noop */ }
    return out;
  };
  // v20: де птах СЯДЕ (передбачений бокс у координатах вʼюпорта) — розкладка списку рахує від нього з першого кадру, а не від польоту
  const perchBox = () => {
    const k = birdScale * unitPx(), px = M.perchX + (M.perchShift || 0), py = M.perchY - scrollY();
    return [px - REST.left * k, py - REST.above * k, px + REST.right * k, py + (REST.h - REST.above) * k];
  };
  window.__k3d = { heroBoxes, perchBox, LIFE, cordX: () => ((ropeAnchorX != null ? ropeAnchorX : leapGeom().x) / visW + 0.5) * W, FIN, st, tl, intro, pose, M, REST, bird, camera, perf, lenis, camRig, skip: () => gate.skip && gate.skip(), pull: () => gate.pull && gate.pull(), gate, restFor, birdScale: () => birdScale, shadow, lights: { hemi, key, fill, rim, rim2 }, renderer };
}

boot().catch((err) => {
  console.error("[k3d]", err);
  document.dispatchEvent(new CustomEvent("burcob:k3d-error"));
});
