// BurCob 3D-hero: орігамі-кобчик (Three.js + GSAP ScrollTrigger).
import {
  Scene, PerspectiveCamera, WebGLRenderer, HemisphereLight, DirectionalLight,
  TextureLoader, RepeatWrapping, NoColorSpace, Vector3, Mesh, Group, PlaneGeometry,
  CylinderGeometry, OctahedronGeometry, MeshStandardMaterial, MeshBasicMaterial,
  CanvasTexture, InstancedMesh, Object3D, Color, DoubleSide, MathUtils, Box3,
  PMREMGenerator, NeutralToneMapping, PCFShadowMap, SRGBColorSpace, Vector2, HalfFloatType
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
  const gold = ["#d9a441", "#c98f32", "#e6b65a", "#b97f2a"];
  b.loft(rings, [0, -0.78, 0], [0, 0.72, 0], (c, i) => {
    if (i === 4) return "#a8442a";
    if (i >= 5) return c[0] > 0 ? "#e2b25a" : "#c89236";
    const k = Math.abs(Math.round((c[0] * 3 + c[2] * 5 + i) * 1.7)) % gold.length;
    return gold[k];
  });
  g.add(new Mesh(b.geometry(), mat));
  // бирка (teal)
  const t = new Builder(5);
  t.quad([0.05, 0.5, 0.2], [0.42, 0.36, 0.34], [0.36, 0.12, 0.36], [0.02, 0.28, 0.22], PAL.teal, 0.04);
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
  const hemi = new HemisphereLight(0xfff4ea, 0x806050, 0.38);
  const key = new DirectionalLight(0xfff1e2, 3.0);
  key.position.set(-5, 7, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 4;
  key.shadow.bias = -0.0004;
  const fill = new DirectionalLight(0xffe2cc, 0.55);
  fill.position.set(6, 1, 5);
  const rim = new DirectionalLight(0xffe9d2, 1.6);
  rim.position.set(3, 5, -7);
  scene.add(hemi, key, key.target, fill, rim);
  const KEY_DIR = key.position.clone().normalize().multiplyScalar(12);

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
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    if (composer) composer.setSize(window.innerWidth, window.innerHeight, false);
  }
  let perfCool = 0;
  function perfSample(dtMs) {
    if (capture || dtMs <= 0 || dtMs > 250) return;
    perf.ft += (dtMs - perf.ft) * 0.05;
    if (perf.log.length < 600) perf.log.push(Math.round(dtMs * 10) / 10);
    if (--perfCool > 0) return;
    if (perf.ft > 24) {
      // повільно: спершу знижуємо DPR, потім вимикаємо постобробку
      if (perf.dpr > 1.01) setDpr(Math.max(1, perf.dpr - 0.25));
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
  const bird = await loadKestrel("/assets/k3d/kestrel.glb?v=10.1", { sheen: window.innerWidth >= 700 && !/[?&]fx=0/.test(location.search) });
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
  const BLOCK_H = block.userData.h, BLOCK_R = block.userData.r;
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
  const cord = new Mesh(cordGeo, cordMat);
  const bead = new Mesh(new OctahedronGeometry(0.11), new MeshStandardMaterial({ color: PAL.teal, roughness: 0.45, flatShading: true }));
  bead.scale.set(1, 1.45, 1);
  scene.add(cord, bead);
  cord.visible = bead.visible = false;

  // мішечок із золотом + монети + конфеті
  const paperMat = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.6, metalness: 0.15, side: DoubleSide, map: paper });
  const bag = makeBag(paperMat);
  bag.visible = false;
  scene.add(bag);
  const COINS = 14;
  const coins = new InstancedMesh(new CylinderGeometry(0.17, 0.17, 0.045, 9), new MeshStandardMaterial({ color: "#e8b24a", emissive: "#5a3a08", roughness: 0.4, metalness: 0.05, flatShading: true }), COINS);
  coins.visible = false;
  scene.add(coins);
  const CONF = 70;
  const confetti = new InstancedMesh(new PlaneGeometry(0.16, 0.09), new MeshBasicMaterial({ side: DoubleSide, toneMapped: false }), CONF);
  const confCols = [PAL.rust, PAL.orange, PAL.teal, PAL.cream, PAL.gold, PAL.rufous];
  const cc = new Color();
  for (let i = 0; i < CONF; i++) confetti.setColorAt(i, cc.set(confCols[i % confCols.length]));
  confetti.visible = false;
  scene.add(confetti);
  const dummy = new Object3D();
  const rnd = (i, k) => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };

  // ---------- геометрія екрана ----------
  let W = 1, H = 1, visH = 1, visW = 1, mobile = false, birdScale = 1, storyScale = 1, propScale = 1;
  const M = { perchX: 0, perchY: 0, heroTop: 0, heroH: 1, stageLeft: 0, stageH: 0, tiles: [] };
  const wx = (px) => (px / W - 0.5) * visW;
  const wy = (py) => (0.5 - py / H) * visH;
  const unitPx = () => H / visH;

  function scrollY() {
    if (body.classList.contains("nav-locked")) return -parseFloat(body.style.top || "0") || 0;
    return window.scrollY || docEl.scrollTop || 0;
  }

  function measurePerch() {
    const alt = mobile && $(".k3d-perch-m", hero);
    const el = alt || perch;
    const ch = alt ? "c" : "b";
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const fs = parseFloat(cs.fontSize);
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
    const m = ctx.measureText(ch);
    const asc = m.fontBoundingBoxAscent || fs * 0.92;
    const glyphTop = asc - (m.actualBoundingBoxAscent || fs * (alt ? 0.53 : 0.72));
    const contentTop = r.top + (r.height - (asc + (m.fontBoundingBoxDescent || fs * 0.24))) / 2;
    const s = scrollY();
    const inkLeft = r.left - (m.actualBoundingBoxLeft || 0);
    const inkW = (m.actualBoundingBoxRight || m.width) + (m.actualBoundingBoxLeft || 0);
    M.perchX = alt ? inkLeft + inkW * 0.42 : inkLeft + fs * 0.1;
    M.perchY = contentTop + glyphTop + s;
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
    H = window.innerHeight;
    mobile = W < 700;
    perf.dprMax = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75);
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
    // розмір птаха в спокої: висока «продуктова» фігура
    const act = $(".k3d-actions", hero);
    const topLimit = mobile && act ? act.getBoundingClientRect().bottom + 18 : 84;
    const below = Math.max(0.01, REST.h - REST.above);
    const upU = REST.above + BLOCK_H;                 // від літери до маківки (у одиницях моделі)
    const downU = Math.max(0, below - BLOCK_H);       // хвіст нижче літери
    if (mobile) {
      // піднімаємо великий напис так, щоб птах на постаменті займав вільне місце під CTA
      hero.style.setProperty("--k3d-lift", "0px");
      measurePerch();
      const a = upU / (upU + downU);
      const want = topLimit + a * (H - 10 - topLimit);
      const lift = Math.max(0, Math.min(H * 0.3, M.perchY - s - want));
      hero.style.setProperty("--k3d-lift", lift.toFixed(1) + "px");
      measurePerch();
    } else {
      hero.style.removeProperty("--k3d-lift");
      // десктоп: хвіст іде праворуч від лапок — за потреби зсуваємо великий напис ліворуч,
      // щоб птах у спокої був ~0.68 висоти екрана й хвіст не обрізався
      hero.style.setProperty("--k3d-shift", "0px");
      measurePerch();
      // ставимо лапки так, щоб птах ~0.66H стояв між текстом і правим краєм
      const kW = (H * 0.66) / REST.h;
      const tr = textRight();
      const lo = tr + 20 + kW * REST.left * 1.04;
      const hi = W - 16 - kW * REST.right * 1.06;
      const want = hi >= lo ? Math.min(hi, Math.max(lo, (lo + hi) / 2)) : (lo + hi) / 2;
      const shift = Math.max(-W * 0.3, Math.min(W * 0.14, M.perchX - want));
      hero.style.setProperty("--k3d-shift", shift.toFixed(1) + "px");
      measurePerch();
    }
    if (mobile) hero.style.removeProperty("--k3d-shift");
    const perchVp = M.perchY - s;
    // k — пікселів на одиницю моделі; обмеження: маківка нижче topLimit, хвіст і постамент — у кадрі
    const kTop = Math.max(120, perchVp - topLimit) / upU;
    const kBot = downU > 0.01 ? Math.max(60, H - perchVp - (mobile ? 8 : 14)) / (downU * 1.1) : Infinity;
    // мобільний: запас більший — у 3/4-ракурсі хвіст ближче до камери й у перспективі виглядає довшим
    // мобільний (v10): трохи зсуваємо постамент ліворуч, щоб птах був більшим і не торкався правого краю
    M.perchShift = 0;
    if (mobile) {
      const kW = (W - 22) / (REST.left * 1.06 + REST.right * 1.2);
      M.perchShift = MathUtils.clamp(11 + REST.left * 1.06 * kW - M.perchX, -W * 0.1, 0);
    }
    const px0 = M.perchX + M.perchShift;
    const kRight = Math.max(80, W - px0 - (mobile ? 12 : 16)) / (REST.right * (mobile ? 1.2 : 1.06));
    const kLeft = Math.max(60, px0 - 8) / (REST.left * 1.06);
    const kMax = (mobile ? H * 0.66 : H * 0.68) / REST.h;
    // десктоп: дзьоб/груди не заходять на заголовок і лід
    const kText = mobile ? Infinity : Math.max(60, M.perchX - textRight() - 20) / (REST.left * 1.04);
    const k = Math.min(kTop, kBot, kRight, kLeft, kMax, kText, mobile ? Infinity : (W * 0.5) / REST.w);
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
  const perchFace = () => PERCH_L;

  function resetPose() {
    pose.x = 0; pose.y = 0; pose.z = 0; pose.yaw = 0; pose.pitch = 0; pose.roll = 0;
    pose.scale = 1; pose.squash = 1; pose.fold = 1; pose.phase = 0; pose.amp = 0; pose.legs = 1;
    pose.tail = 0; pose.headPitch = 0; pose.headYaw = 0; pose.headTilt = 0;
    pose.spread = 0; pose.fan = 0; pose.legReach = 0; pose.dihedral = 0.1; pose.peck = 0;
  }
  resetPose();

  // габарити птаха в позі «сидить» (у одиницях моделі)
  const REST = (() => {
    perchPoseRaw(0);
    pose.scale = 1;
    pose.yaw = PERCH_L;
    bird.apply(pose);
    const box = new Box3().setFromObject(bird.root, true);
    bird.footWorld(v);
    // right/left — скільки фігура виступає праворуч/ліворуч від лапок (дивиться ліворуч, хвіст праворуч)
    return { h: box.max.y - box.min.y, w: box.max.x - box.min.x, above: box.max.y - v.y, right: box.max.x - v.x, left: v.x - box.min.x };
  })();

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
    retract: [5.15, 5.9], end: 7.0
  };
  function introSpots(sy) {
    const ps = perchSpot(sy);
    const k = birdScale * unitPx();
    const floorY = H - (mobile ? 4 : 6);
    const x0 = W + REST.left * k + 30;
    const xA = Math.min(W - REST.left * k * 0.2 - 30, ps.x + Math.max(REST.right * k * 0.75, W * (mobile ? 0.28 : 0.17)));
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
    headWorld(h.yaw, h.pitch, h.tilt);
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

  const actionsEl = $(".k3d-actions", hero);
  function cordTopPx(sy) {
    // десктоп — з-під шапки; мобільний — з-під кнопок, щоб шнурок не перетинав текст і CTA
    if (mobile && actionsEl) return actionsEl.getBoundingClientRect().bottom + 10;
    // десктоп: від самого верху вікна; верхня частина розчиняється (cordFade) ще до рівня шапки
    return Math.max(M.heroTop - sy, 0) - 12;
  }
  const tGrab = () => T.leap[0] + (LEAP.c + 0.5 * (1 - LEAP.c - LEAP.l)) * (T.leap[1] - T.leap[0]);
  function updateCord(t) {
    if (!live || t < T.cordDrop[0] || t > T.retract[1]) {
      cord.visible = bead.visible = false;
      return;
    }
    const sy = scrollY();
    const topY = wy(cordTopPx(sy));
    const G = leapGeom();
    const restY = G.y + 0.03 * birdScale;
    const tg = tGrab();
    let beadY = restY, bx = G.x;
    if (t < tg - 0.04) beadY = lerp(topY, restY, ease.bounce(seg(t, T.cordDrop[0], T.cordDrop[1])));
    else if (t < T.release[0]) {
      // у дзьобі: намистина йде за дзьобом (вагою птаха шнурок тягнеться вниз)
      bird.beakWorld(v);
      const g = E.io2(seg(t, tg - 0.04, tg + 0.04));
      beadY = lerp(restY, v.y - 0.02 * birdScale, g);
      bx = lerp(G.x, v.x, g);
    } else {
      // відпустив: пружно повертається, потім ховається вгору
      bird.beakWorld(v);
      const r = seg(t, T.release[0], T.retract[0] + 0.25);
      const fromY = v.y - 0.02 * birdScale, fromX = v.x;
      const e = ease.el(r);
      beadY = lerp(fromY, restY, e);
      bx = lerp(fromX, G.x, Math.min(1, e));
      if (t > T.retract[0] + 0.25) beadY = lerp(restY, topY, E.io2(seg(t, T.retract[0] + 0.25, T.retract[1])));
    }
    const dx = bx - G.x, dy = Math.max(0.001, topY - beadY);
    cord.position.set(G.x, topY, 0.4);
    cord.rotation.z = Math.atan2(dx, dy);
    cord.scale.y = Math.hypot(dx, dy);
    bead.position.set(bx, beadY - 0.1, 0.4);
    bead.rotation.y = t * 2;
    cord.visible = bead.visible = topY - beadY > 0.02;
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
      pose.yaw = lerp(FACE_L, Math.PI * 2 + FACE_R, turn);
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
    // постамент на літері + контактна тінь під ним
    {
      const bs = birdScale;
      const bxp = M.perchX + (M.perchShift || 0), byp = M.perchY - s;
      block.position.set(wx(bxp), wy(byp), 0);
      block.scale.setScalar(bs);
      block.rotation.y = PERCH_L;
      block.visible = byp > -H * 0.2 && byp < H * 1.4;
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
      shadow.position.set(v.x + sc * 0.08, v.y + 0.005, -0.35);
      shadow.scale.set(sc, sc * 0.18, 1);
      shadow.material.opacity = 0.7 * grounded;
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
      if (frames > 8 && frames <= 40) slowAcc += now - lastNow;
      if (frames === 40 && !forced && slowAcc / 32 > 0.045) {
        // спершу пробуємо без постобробки й з DPR 1, і лише потім — статичний постер
        if (fxOn || perf.dpr > 1) {
          fxOn = false; perf.fx = false; setDpr(1);
          frames = 8; slowAcc = 0;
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
    ScrollTrigger.refresh();
  }

  // ---------- старт ----------
  measure();
  let tl = null;

  // ---------- кадрова зйомка (?k3d=capture): віртуальний годинник крок за кроком ----------
  let vt = 0, capBase = 0;
  if (capture) {
    gsap.ticker.remove(gsap.updateRoot);
    capBase = gsap.ticker.time;
  }

  // ---------- плавний скрол: Lenis + ScrollTrigger на одному тікері GSAP ----------
  let lenis = null;
  if (live) {
    try {
      lenis = new Lenis({ autoRaf: false, lerp: 0.085, smoothWheel: true, anchors: true, allowNestedScroll: true });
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
    st = ScrollTrigger.create({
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

    const skip = () => {
      if (intro.done) return;
      tl.progress(1);
      finishIntro();
    };
    const onKey = (e) => {
      if (["Tab", "Shift", "Alt", "Control", "Meta"].includes(e.key)) return;
      skip();
    };
    const onWheel = () => skip();
    const onScroll = () => { if (scrollY() > 40) skip(); };
    function removeSkipListeners() {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchmove", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
    }
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchmove", onWheel, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    if (skipBtn) {
      skipBtn.hidden = false;
      skipBtn.addEventListener("click", skip);
    }
    if (scrollY() > 40) skip();
  } else {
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
      time: () => vt
    };
  }

  // пауза поза кадром
  const watched = [hero, stage ? stage.closest("[data-k3d-story]") || stage : null].filter(Boolean);
  const seen = new Map();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => seen.set(e.target, e.isIntersecting));
    const any = [...seen.values()].some(Boolean) || (st && st.isActive);
    visible = !!any;
    canvas.style.visibility = visible ? "visible" : "hidden";
    dirty = true;
  });
  watched.forEach((el) => io.observe(el));

  window.addEventListener("resize", () => { measure(); });
  ScrollTrigger.addEventListener("refresh", () => { measure(); });
  document.addEventListener("burcob:theme", () => { dirty = true; });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());

  gsap.ticker.add(tick);
  docEl.classList.add("k3d-ready");
  document.dispatchEvent(new CustomEvent("burcob:k3d-ready"));
  window.__k3d = { st, tl, intro, pose, M, REST, bird, camera, perf, lenis, camRig, skip: () => tl && tl.progress(1) };
}

boot().catch((err) => {
  console.error("[k3d]", err);
  document.dispatchEvent(new CustomEvent("burcob:k3d-error"));
});
