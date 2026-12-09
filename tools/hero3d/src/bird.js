// Процедурний орігамі-кобчик: плоскі грані, «паперові» згини крил.
import {
  BufferGeometry, Float32BufferAttribute, Color, Mesh, Group, Object3D,
  MeshStandardMaterial, DoubleSide, Quaternion, Matrix4, Vector3, Euler,
  CanvasTexture, SRGBColorSpace, OctahedronGeometry
} from "three";

export const PAL = {
  cream: "#f3e6d2",
  chest: "#efd3ad",
  tan: "#d8ad7f",
  back: "#b0855e",
  taupe: "#7d6a5b",
  taupeDark: "#5e4f45",
  orange: "#ea7631",
  orange2: "#e2652a",
  rust: "#c4502b",
  rufous: "#c47c46",
  dark: "#3a2d27",
  beak: "#33292a",
  cere: "#f2a03c",
  leg: "#e3713b",
  teal: "#1f6f6b",
  gold: "#d9a441"
};

function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Builder {
  constructor(seed = 7, uvScale = 1.6) {
    this.pos = [];
    this.col = [];
    this.uv = [];
    this.rand = mulberry(seed);
    this.uvScale = uvScale;
    this.c = new Color();
  }
  tri(a, b, c, hex, jit = 0.07, uvs = null) {
    this.c.set(hex);
    const k = 1 + (this.rand() - 0.5) * 2 * jit;
    const r = this.c.r * k, g = this.c.g * k, bl = this.c.b * k;
    for (const p of [a, b, c]) {
      this.pos.push(p[0], p[1], p[2]);
      this.col.push(r, g, bl);
    }
    if (uvs) {
      for (const u of uvs) this.uv.push(u[0], u[1]);
    } else {
      const s = this.uvScale;
      for (const p of [a, b, c]) this.uv.push((p[0] + p[2] * 0.7) * s, p[1] * s);
    }
  }
  quad(a, b, c, d, hex, jit) {
    this.tri(a, b, c, hex, jit);
    this.tri(a, c, d, hex, jit);
  }
  // Кільця перерізів -> грані; colorFn(центр, iКільця) повертає колір
  loft(rings, apexStart, apexEnd, colorFn) {
    const n = rings[0].length;
    const cen = (a, b, c) => [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
    if (apexStart) {
      for (let j = 0; j < n; j++) {
        const a = apexStart, b = rings[0][(j + 1) % n], c = rings[0][j];
        this.tri(a, b, c, colorFn(cen(a, b, c), -1));
      }
    }
    for (let i = 0; i < rings.length - 1; i++) {
      for (let j = 0; j < n; j++) {
        const a = rings[i][j], b = rings[i][(j + 1) % n], c = rings[i + 1][(j + 1) % n], d = rings[i + 1][j];
        this.tri(a, b, c, colorFn(cen(a, b, c), i));
        this.tri(a, c, d, colorFn(cen(a, c, d), i));
      }
    }
    if (apexEnd) {
      const last = rings[rings.length - 1];
      for (let j = 0; j < n; j++) {
        const a = apexEnd, b = last[j], c = last[(j + 1) % n];
        this.tri(a, b, c, colorFn(cen(a, b, c), rings.length));
      }
    }
  }
  geometry() {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.pos, 3));
    g.setAttribute("color", new Float32BufferAttribute(this.col, 3));
    g.setAttribute("uv", new Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    return g;
  }
}

// Переріз тіла навколо осі x: 6 точок
function ring6(x, top, usY, usZ, lsY, lsZ, bot) {
  return [[x, top, 0], [x, usY, usZ], [x, lsY, lsZ], [x, bot, 0], [x, lsY, -lsZ], [x, usY, -usZ]];
}

function circuitTexture() {
  const s = 256;
  const cv = document.createElement("canvas");
  cv.width = cv.height = s;
  const x = cv.getContext("2d");
  const g = x.createLinearGradient(0, 0, s, s);
  g.addColorStop(0, "#857163");
  g.addColorStop(1, "#6f5d50");
  x.fillStyle = g;
  x.fillRect(0, 0, s, s);
  const rnd = mulberry(11);
  x.lineWidth = 2.2;
  x.lineCap = "round";
  x.lineJoin = "round";
  const nodes = [];
  for (let i = 0; i < 11; i++) {
    let px = 20 + rnd() * 120, py = 18 + i * 21;
    x.strokeStyle = "rgba(232, 184, 98, 0.9)";
    x.beginPath();
    x.moveTo(px, py);
    for (let k = 0; k < 3; k++) {
      const nx = px + 30 + rnd() * 60;
      const ny = py + (rnd() < 0.5 ? 0 : (rnd() - 0.5) * 30);
      x.lineTo(nx, py);
      x.lineTo(nx + Math.abs(ny - py), ny);
      px = nx + Math.abs(ny - py);
      py = ny;
    }
    x.stroke();
    nodes.push([px, py]);
  }
  nodes.forEach(([px, py], i) => {
    x.beginPath();
    x.arc(px, py, 4.2, 0, Math.PI * 2);
    x.fillStyle = i % 4 === 1 ? "#2b8a83" : "#e8b862";
    x.fill();
    x.beginPath();
    x.arc(px, py, 1.8, 0, Math.PI * 2);
    x.fillStyle = "#6f5d50";
    x.fill();
  });
  const t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function createBird(paperTex) {
  const mat = new MeshStandardMaterial({
    vertexColors: true, flatShading: true, roughness: 0.88, metalness: 0,
    side: DoubleSide, map: paperTex || null
  });
  const circuitMat = new MeshStandardMaterial({
    flatShading: true, roughness: 0.85, metalness: 0, side: DoubleSide, map: circuitTexture()
  });
  const eyeMat = new MeshStandardMaterial({ color: "#1b1412", roughness: 0.25, metalness: 0.1, flatShading: true });
  const glintMat = new MeshStandardMaterial({ color: "#fff6e8", emissive: "#fff6e8", emissiveIntensity: 0.6, flatShading: true });
  const materials = [mat, circuitMat, eyeMat, glintMat];

  const root = new Group();
  root.rotation.order = "YZX";
  const body = new Group();
  root.add(body);

  // ---- тіло
  {
    const b = new Builder(3);
    const rings = [
      ring6(0.42, 0.40, 0.27, 0.25, -0.06, 0.23, -0.2),
      ring6(0.05, 0.41, 0.25, 0.28, -0.12, 0.23, -0.25),
      ring6(-0.35, 0.31, 0.2, 0.19, -0.03, 0.15, -0.11)
    ];
    b.loft(rings, [0.66, 0.13, 0], [-0.68, 0.15, 0], (c) => {
      if (c[1] > 0.3) return c[0] > 0.2 ? PAL.tan : PAL.back;
      if (c[1] > 0.08) return c[0] > 0.25 ? PAL.chest : PAL.tan;
      if (c[1] > -0.12) return c[0] > 0.1 ? PAL.orange : PAL.orange2;
      return PAL.rust;
    });
    body.add(new Mesh(b.geometry(), mat));
  }

  // ---- голова
  const neck = new Group();
  neck.position.set(0.47, 0.36, 0);
  body.add(neck);
  const head = new Group();
  head.scale.setScalar(1.14);
  neck.add(head);
  // шия-«комірець»: ховає щілину між головою та тілом
  {
    const b = new Builder(13);
    const k = 1.14;
    const rings = [
      ring6(-0.2, 0.1, 0.02, 0.22, -0.2, 0.21, -0.3),
      ring6(0.12 * k, 0.29 * k, 0.19 * k, 0.16 * k, 0.0, 0.13 * k, -0.07 * k)
    ];
    b.loft(rings, null, null, (c) => (c[1] > 0.12 ? PAL.tan : c[1] > -0.05 ? PAL.chest : PAL.cream));
    neck.add(new Mesh(b.geometry(), mat));
  }
  const beakTip = new Object3D();
  {
    const b = new Builder(5);
    const rings = [
      ring6(0.08, 0.31, 0.2, 0.165, 0.0, 0.135, -0.07),
      ring6(0.3, 0.28, 0.18, 0.13, 0.02, 0.1, -0.02)
    ];
    b.loft(rings, [-0.1, 0.1, 0], [0.42, 0.13, 0], (c) => {
      if (c[1] > 0.22) return PAL.taupe;
      if (c[1] > 0.1) return c[0] > 0.15 ? PAL.cream : PAL.chest;
      return PAL.chest;
    });
    // «вуса» кобчика
    for (const s of [1, -1]) {
      b.tri([0.2, 0.115, 0.139 * s], [0.27, 0.11, 0.122 * s], [0.2, -0.03, 0.105 * s], PAL.dark, 0.02);
      // темна смужка над оком
      b.tri([0.16, 0.24, 0.15 * s], [0.33, 0.22, 0.12 * s], [0.24, 0.27, 0.12 * s], PAL.taupeDark, 0.02);
    }
    // дзьоб: восковиця + гачок
    const bRings = [
      [[0.4, 0.175, 0], [0.4, 0.115, 0.052], [0.4, 0.06, 0], [0.4, 0.115, -0.052]],
      [[0.47, 0.155, 0], [0.47, 0.105, 0.036], [0.47, 0.07, 0], [0.47, 0.105, -0.036]]
    ];
    b.loft(bRings, null, null, () => PAL.cere);
    const tip = [0.565, 0.07, 0], hook = [0.535, 0.0, 0];
    const r2 = bRings[1];
    b.tri(r2[0], r2[1], tip, PAL.beak, 0.03);
    b.tri(r2[0], tip, r2[3], PAL.beak, 0.03);
    b.tri(r2[1], hook, tip, PAL.beak, 0.03);
    b.tri(r2[3], tip, hook, PAL.beak, 0.03);
    b.tri(r2[1], r2[2], hook, PAL.beak, 0.03);
    b.tri(r2[2], r2[3], hook, PAL.beak, 0.03);
    head.add(new Mesh(b.geometry(), mat));
    beakTip.position.set(0.55, 0.03, 0);
    head.add(beakTip);
    const eyeG = new OctahedronGeometry(0.038, 0);
    const glG = new OctahedronGeometry(0.012, 0);
    for (const s of [1, -1]) {
      const e = new Mesh(eyeG, eyeMat);
      e.position.set(0.275, 0.18, 0.128 * s);
      e.scale.set(1, 1.1, 0.55);
      head.add(e);
      const gl = new Mesh(glG, glintMat);
      gl.position.set(0.29, 0.195, 0.148 * s);
      head.add(gl);
    }
  }

  // ---- хвіст: складений «змій» з паперу
  const tail = new Group();
  tail.position.set(-0.6, 0.16, 0);
  body.add(tail);
  {
    const b = new Builder(9);
    const R1 = [0.04, 0.06, 0], R2 = [0.04, -0.07, 0];
    const U = [-0.52, 0.1, 0.07], Dn = [-0.56, -0.14, -0.05];
    const T = [-1.0, -0.06, 0];
    const Um = [-0.82, 0.01, 0.04], Dm = [-0.84, -0.1, -0.03];
    b.tri(R1, U, [-0.5, -0.02, 0], PAL.rufous);
    b.tri(R1, [-0.5, -0.02, 0], R2, PAL.back);
    b.tri(R2, [-0.5, -0.02, 0], Dn, PAL.rust);
    b.tri(U, Um, [-0.5, -0.02, 0], PAL.rufous);
    b.tri(Dn, [-0.5, -0.02, 0], Dm, PAL.rust);
    b.tri([-0.5, -0.02, 0], Um, Dm, PAL.back);
    b.tri(Um, T, Dm, PAL.dark, 0.02);
    b.tri(Um, [-0.92, 0.0, 0.03], T, PAL.cream, 0.02);
    tail.add(new Mesh(b.geometry(), mat));
  }

  // ---- крила: плече -> лікоть -> кисть (три паперові панелі на «шарнірах»)
  const wings = [];
  for (const side of [1, -1]) {
    const mirror = new Group();
    mirror.scale.z = side;
    body.add(mirror);
    const sh = new Group();
    sh.position.set(0.12, 0.34, 0.24);
    mirror.add(sh);
    // панель 1 з «схемою», як на логотипі
    {
      const A = [0.3, 0, 0], B = [-0.32, 0, 0], C = [-0.4, 0, 0.58], D = [0.16, 0, 0.6], M = [-0.05, -0.07, 0.3];
      const uv = (p) => [(p[0] + 0.45) / 0.8, p[2] / 0.62];
      const b = new Builder(13);
      for (const [p, q] of [[A, B], [B, C], [C, D], [D, A]]) b.tri(p, q, M, "#ffffff", 0.05, [uv(p), uv(q), uv(M)]);
      sh.add(new Mesh(b.geometry(), circuitMat));
      const e = new Builder(17);
      const A1 = [0.3, 0.012, 0], D1 = [0.16, 0.012, 0.6], A2 = [0.16, 0.014, 0], D2 = [0.05, 0.014, 0.6];
      e.quad(A1, D1, D2, A2, PAL.orange, 0.04);
      const C1 = [-0.4, 0.008, 0.58], B1 = [-0.32, 0.008, 0], C2 = [-0.3, 0.01, 0.42], B2 = [-0.2, 0.01, 0.05];
      e.quad(B1, C1, C2, B2, PAL.rust, 0.04);
      sh.add(new Mesh(e.geometry(), mat));
    }
    const elbow = new Group();
    elbow.position.set(0, 0, 0.59);
    sh.add(elbow);
    {
      const b = new Builder(19);
      const A = [0.16, 0, 0], B = [-0.4, 0, 0], C = [-0.8, 0, 0.5], D = [-0.02, 0, 0.47], M = [-0.28, -0.05, 0.24];
      b.tri(A, B, M, PAL.rust);
      b.tri(B, C, M, PAL.orange2);
      b.tri(C, D, M, PAL.orange);
      b.tri(D, A, M, PAL.rufous);
      elbow.add(new Mesh(b.geometry(), mat));
    }
    const wrist = new Group();
    wrist.position.set(0, 0, 0.47);
    elbow.add(wrist);
    {
      const b = new Builder(23);
      const A = [-0.02, 0, 0], B = [-0.64, 0, 0], F1 = [-0.98, 0, 0.4], F2 = [-0.64, -0.01, 0.39], D = [-0.24, 0, 0.3];
      b.tri(A, B, F1, PAL.dark, 0.05);
      b.tri(A, F1, F2, PAL.taupeDark, 0.05);
      b.tri(A, F2, D, PAL.dark, 0.05);
      wrist.add(new Mesh(b.geometry(), mat));
    }
    wings.push({ sh, elbow, wrist, side });
  }

  // ---- лапи
  const legs = [];
  for (const s of [1, -1]) {
    const leg = new Group();
    leg.position.set(0.04, -0.15, 0.1 * s);
    body.add(leg);
    const b = new Builder(29 + s);
    // «штани»
    b.tri([-0.09, 0.05, 0.05], [0.09, 0.05, 0.05], [0.01, -0.15, 0], PAL.chest);
    b.tri([0.09, 0.05, 0.05], [0.09, 0.05, -0.05], [0.01, -0.15, 0], PAL.tan);
    b.tri([0.09, 0.05, -0.05], [-0.09, 0.05, -0.05], [0.01, -0.15, 0], PAL.chest);
    b.tri([-0.09, 0.05, -0.05], [-0.09, 0.05, 0.05], [0.01, -0.15, 0], PAL.tan);
    // цівка
    const w = 0.018;
    b.quad([-w, -0.1, w], [w, -0.1, w], [0.02 + w, -0.34, w], [0.02 - w, -0.34, w], PAL.leg, 0.03);
    b.quad([w, -0.1, -w], [-w, -0.1, -w], [0.02 - w, -0.34, -w], [0.02 + w, -0.34, -w], PAL.leg, 0.03);
    b.quad([w, -0.1, w], [w, -0.1, -w], [0.02 + w, -0.34, -w], [0.02 + w, -0.34, w], PAL.leg, 0.03);
    // пальці + кігті
    const foot = [0.02, -0.345, 0];
    const toes = [[0.15, -0.37, 0.05], [0.16, -0.37, 0], [0.15, -0.37, -0.05], [-0.1, -0.36, 0]];
    for (const t of toes) {
      const dz = 0.014;
      b.tri([foot[0], foot[1] + 0.012, foot[2] - dz], [foot[0], foot[1] + 0.012, foot[2] + dz], t, PAL.leg, 0.03);
      b.tri([foot[0], foot[1] - 0.012, foot[2]], [foot[0], foot[1] + 0.012, foot[2] + dz], t, PAL.leg, 0.03);
      const dir = Math.sign(t[0] - foot[0]);
      b.tri([t[0], t[1] + 0.012, t[2] - 0.01], [t[0], t[1] + 0.012, t[2] + 0.01], [t[0] + 0.045 * dir, t[1] - 0.03, t[2]], PAL.dark, 0.02);
    }
    leg.add(new Mesh(b.geometry(), mat));
    const footPt = new Object3D();
    footPt.position.set(0.04, -0.375, 0);
    leg.add(footPt);
    legs.push({ leg, footPt });
  }

  root.traverse((o) => {
    if (o.isMesh) o.frustumCulled = false;
  });

  // ---- пози
  const qFold = (() => {
    const span = new Vector3(-0.98, 0.02, 0.06).normalize();
    let chord = new Vector3(0.16, 0.98, 0.04);
    chord.sub(span.clone().multiplyScalar(chord.dot(span))).normalize();
    const y = new Vector3().crossVectors(span, chord);
    const m = new Matrix4().makeBasis(chord, y, span);
    return new Quaternion().setFromRotationMatrix(m);
  })();
  const qOpen = new Quaternion();
  const eul = new Euler(0, 0, 0, "YXZ");
  const FOLD2 = Math.PI * 0.93;
  const tmpV = new Vector3();

  function apply(p) {
    root.position.set(p.x, p.y, p.z || 0);
    root.rotation.set(p.roll || 0, p.yaw, p.pitch);
    const s = p.scale;
    root.scale.set(s, s * (p.squash || 1), s);
    const f = Math.min(1, Math.max(0, p.fold));
    const ph = p.phase;
    const amp = p.amp;
    for (const w of wings) {
      const a1 = -(0.12 + 0.78 * Math.sin(ph)) * amp - 0.05;
      const a2 = -0.42 * Math.sin(ph - 0.75) * amp - 0.06;
      const a3 = -0.38 * Math.sin(ph - 1.35) * amp - 0.05;
      eul.set(a1, -0.12 + 0.12 * Math.cos(ph) * amp, 0);
      qOpen.setFromEuler(eul);
      w.sh.quaternion.slerpQuaternions(qOpen, qFold, f);
      w.sh.position.z = 0.24 + 0.05 * f;
      w.sh.scale.x = 1 - 0.32 * f;
      w.elbow.rotation.x = a2 * (1 - f) - 0.1 * f;
      w.wrist.rotation.x = a3 * (1 - f) - 0.16 * f;
    }
    const lg = p.legs;
    for (const l of legs) {
      l.leg.rotation.z = (-1.25 * (1 - lg)) - p.pitch * lg;
      l.leg.scale.setScalar(0.75 + 0.25 * lg);
    }
    tail.rotation.z = (p.tail || 0) + 0.06 * (1 - f);
    tail.scale.z = 1 + 0.8 * (1 - f);
    neck.rotation.set(p.headTilt || 0, p.headYaw || 0, p.headPitch || 0);
    root.updateMatrixWorld(true);
  }

  function footWorld(out) {
    legs[0].footPt.getWorldPosition(out);
    legs[1].footPt.getWorldPosition(tmpV);
    return out.add(tmpV).multiplyScalar(0.5);
  }

  function beakWorld(out) {
    return beakTip.getWorldPosition(out);
  }

  function setOpacity(o) {
    for (const m of materials) {
      const tr = o < 0.999;
      if (m.transparent !== tr) {
        m.transparent = tr;
        m.needsUpdate = true;
      }
      m.opacity = o;
    }
  }

  return { root, apply, footWorld, beakWorld, setOpacity, materials, LENGTH: 2.6 };
}
