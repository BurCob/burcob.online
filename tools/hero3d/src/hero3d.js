// BurCob 3D-hero: орігамі-кобчик (Three.js + GSAP ScrollTrigger).
import {
  Scene, PerspectiveCamera, WebGLRenderer, HemisphereLight, DirectionalLight,
  TextureLoader, RepeatWrapping, NoColorSpace, Vector3, Mesh, Group, PlaneGeometry,
  CylinderGeometry, OctahedronGeometry, MeshStandardMaterial, MeshBasicMaterial,
  CanvasTexture, InstancedMesh, Object3D, Color, DoubleSide, MathUtils, Box3,
  PMREMGenerator, NeutralToneMapping, PCFShadowMap, SRGBColorSpace, Vector2
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Builder, PAL, makePaperTextures } from "./paper.js";
import { loadKestrel } from "./kestrel.js";

gsap.registerPlugin(ScrollTrigger);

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
  const forced = params.get("k3d") === "force";

  const title = $("[data-bulb]", hero);
  const skipBtn = $("[data-k3d-skip]", hero);
  const perch = $(".k3d-perch", hero);
  const stage = $(".k3d-story-stage");
  const tiles = [...document.querySelectorAll("[data-k3d-tile]")];
  const finale = $("[data-k3d-finale]");
  const body = document.body;

  // ---------- рендер ----------
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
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
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  {
    const pm = new PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.55;
    pm.dispose();
  }
  const hemi = new HemisphereLight(0xfff4ea, 0x8a6a58, 0.55);
  const key = new DirectionalLight(0xfff3e6, 2.3);
  key.position.set(-5, 7, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 4;
  key.shadow.bias = -0.0004;
  const fill = new DirectionalLight(0xffe2cc, 0.55);
  fill.position.set(6, 1, 5);
  const rim = new DirectionalLight(0xfff6ec, 1.1);
  rim.position.set(3, 5, -7);
  scene.add(hemi, key, key.target, fill, rim);
  const KEY_DIR = key.position.clone().normalize().multiplyScalar(12);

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
  const bird = await loadKestrel("/assets/k3d/kestrel.glb?v=6");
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
    map: radialTexture([[0, "rgba(60,30,15,0.55)"], [0.55, "rgba(60,30,15,0.18)"], [1, "rgba(60,30,15,0)"]]),
    transparent: true, depthWrite: false
  }));
  scene.add(shadow);
  const blockShadow = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({
    map: radialTexture([[0, "rgba(70,40,25,0.5)"], [0.5, "rgba(70,40,25,0.2)"], [1, "rgba(70,40,25,0)"]]),
    transparent: true, depthWrite: false, toneMapped: false
  }));
  scene.add(blockShadow);

  // шнурок-вимикач
  const cordMat = new MeshStandardMaterial({ color: "#3b2a20", roughness: 0.7 });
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75));
    renderer.setSize(W, H, false);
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
    const kRight = Math.max(80, W - M.perchX - (mobile ? 8 : 16)) / (REST.right * 1.06);
    const kLeft = Math.max(60, M.perchX - 8) / (REST.left * 1.06);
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

  function perchPoseRaw(t) {
    resetPose();
    pose.yaw = perchFace();
    pose.pitch = PERCH_PITCH;
    pose.fold = 1;
    pose.legs = 1;
    pose.squash = 1 + Math.sin(t * 2.1) * 0.01;
    pose.headPitch = -PERCH_PITCH - 0.05 + Math.sin(t * 0.9 + 0.5) * 0.05;
    pose.headYaw = Math.sin(t * 0.6) * 0.1 + Math.sin(t * 1.7) * 0.03;
    pose.headTilt = Math.sin(t * 0.47 + 1) * 0.08;
    pose.tail = Math.sin(t * 1.1) * 0.03;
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
    if (live) {
      title.classList.add("is-flicker");
      setTimeout(() => title.classList.remove("is-flicker"), 800);
    }
  }
  function reachPose(k, t) {
    perchPose(t);
    pose.headYaw *= 1 - k;
    pose.headTilt *= 1 - k;
    pose.pitch = PERCH_PITCH + 0.22 * k;
    pose.headPitch = lerp(pose.headPitch, -0.15, k);
    pose.squash = 1 + 0.05 * k;
  }
  // місце посадки: на мобільному зсуваємо так, щоб дзьоб дотягувався до шнурка біля правого краю
  function perchSpot(sy) {
    return { x: M.perchX + (M.perchShift || 0), y: M.perchY - sy - blockPx() };
  }
  function cordGeom() {
    const save = { ...pose };
    reachPose(1, 0);
    const ps = perchSpot(scrollY());
    placeFeet(ps.x, ps.y);
    bird.beakWorld(v);
    const out = { x: v.x, y: v.y };
    Object.assign(pose, save);
    bird.apply(pose);
    return out;
  }
  const blockPx = () => BLOCK_H * birdScale * unitPx();
  function fitMobilePerch() {
    M.perchShift = 0;
    return;
    reachPose(1, 0);
    placeFeet(M.perchX, M.perchY);
    bird.beakWorld(v);
    const target = wx(W - 16);
    const shiftPx = (target - v.x) * unitPx();
    M.perchShift = MathUtils.clamp(shiftPx, -W * 0.5, W * 0.2);
  }

  // траєкторія тримається нижче тексту й CTA, щоб не перекривати їх
  const PATH = () => (mobile
    ? { s: [-0.35 * W, 0.86 * H], c1: [0.25 * W, 1.0 * H], c2: [0.55 * W, 0.86 * H] }
    : { s: [-0.2 * W, 0.82 * H], c1: [0.3 * W, 1.0 * H], c2: [0.66 * W, 0.72 * H] });
  function introPose(t, now) {
    const sy = scrollY();
    const ps = perchSpot(sy);
    const px = ps.x, py = ps.y;
    const appX = px - (mobile ? 0.18 : 0.05) * W, appY = py - (mobile ? 0.05 : 0.2) * H;
    const fScale = birdScale * (mobile ? 0.42 : 0.46);
    // 0–2.0 політ: помахи -> ковзання -> помахи
    if (t < 2.0) {
      const k = ease.io(seg(t, 0, 2.0));
      const P = PATH();
      const ax = bez(P.s[0], P.c1[0], P.c2[0], appX, k);
      const ay = bez(P.s[1], P.c1[1], P.c2[1], appY, k);
      const ay2 = bez(P.s[1], P.c1[1], P.c2[1], appY, Math.min(1, k + 0.01));
      resetPose();
      pose.scale = fScale;
      pose.yaw = FACE_R + 0.08 * Math.sin(t * 1.3);
      pose.roll = 0.62 + 0.1 * Math.sin(t * 2.0);
      pose.pitch = MathUtils.clamp((ay - ay2) / (H * 0.012), -0.35, 0.45);
      pose.fold = 1 - seg(t, 0, 0.22);
      const glide = seg(t, 0.85, 1.05) * (1 - seg(t, 1.45, 1.65));
      pose.amp = 1 - 0.9 * glide;
      pose.phase = flapPhase(now, 10.5);
      pose.dihedral = 0.1 + 0.12 * glide;
      pose.legs = 0;
      pose.tail = -0.05;
      pose.headPitch = -pose.pitch * 0.7;
      pose.headTilt = -0.3;
      placeFeet(ax, ay);
      return;
    }
    // 2.0–2.8 гальмування: крила широко, хвіст віялом, лапки вперед; розворот і посадка
    if (t < 2.8) {
      const k = seg(t, 2.0, 2.8);
      const kk = ease.o(k);
      resetPose();
      pose.scale = lerp(fScale, birdScale, ease.i(k));
      pose.yaw = lerp(FACE_R, perchFace() - Math.PI * 2, ease.io(seg(k, 0.0, 0.7)));
      pose.roll = lerp(0.62, 0, ease.io(seg(k, 0, 0.5)));
      pose.pitch = lerp(0.2, PERCH_PITCH, ease.o(seg(k, 0, 0.45))) + 0.25 * Math.sin(seg(k, 0.1, 0.8) * Math.PI);
      const fl = Math.sin(seg(k, 0, 0.85) * Math.PI);
      pose.spread = fl;
      pose.fan = Math.sin(seg(k, 0, 0.95) * Math.PI);
      pose.fold = ease.io(seg(k, 0.68, 1));
      pose.amp = 0.45 * (1 - seg(k, 0.5, 0.75));
      pose.phase = flapPhase(now, 15);
      pose.dihedral = 0.35 * fl;
      pose.legs = seg(k, 0.05, 0.4);
      pose.legReach = 0.6 * (1 - seg(k, 0.6, 0.95));
      pose.tail = -0.25 * fl;
      pose.headPitch = -pose.pitch * 0.85;
      pose.squash = 1 - 0.06 * Math.sin(seg(k, 0.82, 1) * Math.PI);
      placeFeet(lerp(appX, px, kk), lerp(appY, py, kk));
      return;
    }
    // 2.8–4.6 сидить, тягнеться до шнурка, смикає, відпускає
    perchPose(now);
    const reach = seg(t, 3.0, 3.25) * (1 - seg(t, 3.6, 3.9));
    const tug = Math.sin(seg(t, 3.3, 3.6) * Math.PI);
    if (reach > 0) {
      reachPose(ease.io(reach), now);
      pose.pitch -= 0.12 * tug;
      pose.headPitch -= 0.35 * tug;
      pose.squash -= 0.06 * tug;
    }
    placeFeet(px, py);
  }

  function updateCord(t) {
    if (!live || t < 2.55 || t > 4.6) {
      cord.visible = bead.visible = false;
      return;
    }
    cord.visible = bead.visible = true;
    const sy = scrollY();
    const topY = wy(M.heroTop - sy) + 0.2;
    const cg = cordGeom();
    const restY = cg.y + 0.05 * birdScale;
    let beadY;
    if (t < 3.05) beadY = lerp(topY + 0.3, restY, ease.bounce(seg(t, 2.55, 3.05)));
    else if (t < 3.6) {
      bird.beakWorld(v);
      const grab = seg(t, 3.05, 3.28);
      beadY = lerp(restY, v.y + 0.04, grab);
    } else if (t < 4.05) beadY = lerp(restY - 0.12 * birdScale, restY, ease.el(seg(t, 3.6, 4.05)));
    else beadY = lerp(restY, topY + 0.3, ease.i(seg(t, 4.05, 4.6)));
    const bx = cg.x;
    cord.position.set(bx, topY, 0.4);
    cord.scale.y = Math.max(0.001, topY - beadY);
    bead.position.set(bx, beadY - 0.1, 0.4);
    bead.rotation.y = t * 2;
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
    const hop = i > 0 ? seg(l, 0.12, 0.5) : 1;
    if (hop < 1) {
      const k = ease.io(hop);
      const lift = Math.sin(k * Math.PI) * (mobile ? 0.05 : 0.07) * H;
      pose.yaw = to.x < from.x ? FACE_L : lerp(FACE_L, Math.PI * 2 + FACE_R, Math.sin(k * Math.PI) * 0.9);
      const fl = Math.sin(k * Math.PI);
      pose.fold = 1 - smooth(seg(k, 0, 0.14)) * (1 - smooth(seg(k, 0.86, 1)));
      pose.amp = 1;
      pose.phase = flapPhase(now, 14);
      pose.pitch = lerp(PERCH_PITCH, 0.15, Math.min(1, fl * 1.3));
      pose.roll = 0.45 * fl;
      pose.headPitch = -pose.pitch * 0.85;
      pose.fan = 0.6 * fl;
      pose.legs = 1 - 0.6 * fl;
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
    // птах: летить до центру, кружляє й складається у вордмарк
    const fly = ease.io(seg(f, 0.08, 0.34));
    const spin = seg(f, 0.34, 0.62);
    const px = lerp(last.x, cx, fly);
    const py = lerp(last.y, bagY - bagH + 4, fly) - Math.sin(fly * Math.PI) * 0.12 * H;
    pose.yaw = fly < 1 ? lerp(FACE_L, Math.PI * 2 + FACE_R, fly) + spin * Math.PI * 4 : FACE_R + spin * Math.PI * 4 * ease.i(spin);
    pose.fold = fly > 0 && fly < 1 ? 1 - Math.sin(fly * Math.PI) : spin > 0 ? 1 - Math.sin(spin * Math.PI) * 0.8 : 1;
    pose.amp = 1;
    pose.phase = flapPhase(now, 13);
    pose.roll = 0.4 * Math.sin(fly * Math.PI);
    pose.pitch = lerp(0.85, 0.25, Math.sin(fly * Math.PI)) + 0.3 * spin;
    pose.headPitch = -pose.pitch * 0.8;
    pose.legs = 1 - Math.sin(fly * Math.PI) * 0.8;
    pose.scale = storyScale * lerp(1, 1.5, fly) * (1 - ease.i(spin));
    pose.squash = 1 - 0.6 * ease.i(spin);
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
      // переліт із «b» до першої плитки: злітає вгору-вбік, швидко меншає, потім знижується
      const k = seg(s, a0, pinStart);
      const to = tileSpot(0, s);
      const kk = ease.io(k);
      resetPose();
      pose.scale = lerp(birdScale, storyScale, ease.o(seg(k, 0, 0.5)));
      const fl = Math.sin(Math.min(1, k * 1.02) * Math.PI);
      const goingLeft = to.x < px;
      pose.yaw = goingLeft ? FACE_L : lerp(FACE_L, Math.PI * 2 + FACE_R, fl);
      pose.fold = 1 - smooth(seg(k, 0, 0.1)) * (1 - smooth(seg(k, 0.88, 1)));
      pose.amp = 1 - 0.7 * smooth(seg(k, 0.35, 0.5)) * (1 - smooth(seg(k, 0.62, 0.75)));
      pose.phase = flapPhase(now, 11);
      pose.pitch = lerp(PERCH_PITCH, 0.12, Math.min(1, fl * 2.2));
      pose.roll = 0.45 * fl;
      pose.headPitch = -pose.pitch * 0.85;
      pose.fan = 0.5 * fl;
      pose.legs = 1 - Math.min(1, fl * 2);
      const x1 = px + (mobile ? 0.1 : 0.04) * W, y1 = py - 0.38 * H;
      const x2 = to.x + (mobile ? 0.2 : 0.22) * W, y2 = to.y - 0.32 * H;
      placeFeet(bez(px, x1, x2, to.x, kk), bez(py, y1, y2, to.y, kk));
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
    const s = scrollY();
    let grounded = 1;
    if (live && !intro.done) {
      introPose(intro.t, now);
      grounded = intro.t > 2.6 ? 1 : 0;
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
      blockShadow.position.set(wx(bxp) + BLOCK_R * bs * 0.25, wy(byp) + 0.01 * bs, -0.6);
      blockShadow.scale.set(BLOCK_R * bs * 3.4, BLOCK_R * bs * 0.55, 1);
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
    renderer.render(scene, camera);
  }

  function tick() {
    if (dead) return;
    const now = performance.now() / 1000;
    if (live && lastNow) {
      frames++;
      if (frames > 8 && frames <= 40) slowAcc += now - lastNow;
      if (frames === 40 && !forced && slowAcc / 32 > 0.045) {
        giveUp();
        return;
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

    const finishIntro = () => {
      intro.done = true;
      lightUp();
      if (skipBtn) skipBtn.hidden = true;
      removeSkipListeners();
    };
    tl = gsap.timeline({ onComplete: finishIntro });
    tl.to(intro, { t: 4.6, duration: 4.6, ease: "none" });
    tl.call(lightUp, null, 3.45);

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
  window.__k3d = { st, tl, intro, pose, M, REST, bird, camera, skip: () => tl && tl.progress(1) };
}

boot().catch((err) => {
  console.error("[k3d]", err);
  document.dispatchEvent(new CustomEvent("burcob:k3d-error"));
});
