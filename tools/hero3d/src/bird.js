// Процедурний орігамі-кобчик v2: стрункий силует, довгі загострені крила,
// довгий хвіст із темною смугою, чисті паперові грані.
import {
  BufferGeometry, Float32BufferAttribute, Color, Mesh, Group, Object3D,
  MeshStandardMaterial, DoubleSide, Quaternion, Matrix4, Vector3, Euler,
  EdgesGeometry, LineSegments, LineBasicMaterial, OctahedronGeometry
} from "three";

export const PAL = {
  cream: "#f3e6d2",
  creamWarm: "#ecd6b4",
  buff: "#e3c193",
  spotBuff: "#9a5a36",
  rufous: "#c8643a",
  rufous2: "#b9572f",
  rufousLight: "#d67a4a",
  spot: "#4a2f24",
  slate: "#7d8792",
  slate2: "#6c7681",
  slateLight: "#97a0a8",
  dark: "#2f2824",
  dark2: "#3d332e",
  darkEdge: "#5a4a42",
  secondary: "#a04a2a",
  beak: "#3f4048",
  cere: "#efb23e",
  leg: "#eaa53a",
  eye: "#17110f",
  rust: "#c4502b",
  orange: "#ea7631",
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
  constructor(seed = 7, uvScale = 1.3) {
    this.pos = [];
    this.col = [];
    this.uv = [];
    this.rand = mulberry(seed);
    this.uvScale = uvScale;
    this.c = new Color();
  }
  tri(a, b, c, hex, jit = 0.025) {
    this.c.set(hex);
    const k = 1 + (this.rand() - 0.5) * 2 * jit;
    const r = this.c.r * k, g = this.c.g * k, bl = this.c.b * k;
    for (const p of [a, b, c]) {
      this.pos.push(p[0], p[1], p[2]);
      this.col.push(r, g, bl);
    }
    const s = this.uvScale;
    for (const p of [a, b, c]) this.uv.push((p[0] + p[2] * 0.7) * s, (p[1] + p[2] * 0.3) * s);
  }
  quad(a, b, c, d, hex, jit) {
    this.tri(a, b, c, hex, jit);
    this.tri(a, c, d, hex, jit);
  }
  loft(rings, apexStart, apexEnd, colorFn) {
    const n = rings[0].length;
    const cen = (a, b, c) => [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
    if (apexStart) {
      for (let j = 0; j < n; j++) {
        const a = apexStart, b = rings[0][(j + 1) % n], c = rings[0][j];
        this.tri(a, b, c, colorFn(cen(a, b, c), -1, j));
      }
    }
    for (let i = 0; i < rings.length - 1; i++) {
      for (let j = 0; j < n; j++) {
        const a = rings[i][j], b = rings[i][(j + 1) % n], c = rings[i + 1][(j + 1) % n], d = rings[i + 1][j];
        this.tri(a, b, c, colorFn(cen(a, b, c), i, j));
        this.tri(a, c, d, colorFn(cen(a, c, d), i, j));
      }
    }
    if (apexEnd) {
      const last = rings[rings.length - 1];
      for (let j = 0; j < n; j++) {
        const a = apexEnd, b = last[j], c = last[(j + 1) % n];
        this.tri(a, b, c, colorFn(cen(a, b, c), rings.length, j));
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

// Переріз навколо осі x (6 точок, гребінь зверху = паперовий згин)
function ring6(x, top, usY, usZ, lsY, lsZ, bot) {
  return [[x, top, 0], [x, usY, usZ], [x, lsY, lsZ], [x, bot, 0], [x, lsY, -lsZ], [x, usY, -usZ]];
}

function ring8(x, top, uh, mid, low, bot) {
  return [[x, top, 0], [x, uh[0], uh[1]], [x, mid[0], mid[1]], [x, low[0], low[1]], [x, bot, 0],
    [x, low[0], -low[1]], [x, mid[0], -mid[1]], [x, uh[0], -uh[1]]];
}

const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// Смуга крила: ряд «ліній» (кожна — масив точок уздовж розмаху) -> грані
function strips(b, lines, colors) {
  for (let s = 0; s < lines.length - 1; s++) {
    const A = lines[s], B = lines[s + 1];
    for (let i = 0; i < A.length - 1; i++) {
      const hex = typeof colors[s] === "function" ? colors[s](i) : colors[s];
      b.tri(A[i], B[i], B[i + 1], hex);
      b.tri(A[i], B[i + 1], A[i + 1], hex);
    }
  }
}

function profileY(prof, x) {
  for (let i = 0; i < prof.length - 1; i++) {
    const [x0, y0] = prof[i], [x1, y1] = prof[i + 1];
    if (x <= x0 && x >= x1) return y0 + (y1 - y0) * ((x0 - x) / (x0 - x1));
  }
  return 0;
}

function spots(b, list, hex, prof) {
  for (const [x, z, w, h] of list) {
    const y = profileY(prof, x) + 0.007;
    b.quad([x + w, y + (profileY(prof, x + w) - profileY(prof, x)), z], [x, y, z + h], [x - w, y + (profileY(prof, x - w) - profileY(prof, x)), z], [x, y, z - h], hex, 0.02);
  }
}

function addRim(mat, strength = 0.32) {
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float rimK = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 2.6);
       outgoingLight += vec3(1.0, 0.93, 0.82) * rimK * ${strength.toFixed(2)};
       #include <opaque_fragment>`
    );
  };
  return mat;
}

export function createBird(paperTex) {
  const mat = addRim(new MeshStandardMaterial({
    vertexColors: true, flatShading: true, roughness: 0.9, metalness: 0,
    side: DoubleSide, map: paperTex || null
  }));
  const eyeMat = new MeshStandardMaterial({ color: PAL.eye, roughness: 0.2, metalness: 0.1, flatShading: true });
  const glintMat = new MeshStandardMaterial({ color: "#fff6e8", emissive: "#fff6e8", emissiveIntensity: 0.8 });
  const lineMat = new LineBasicMaterial({ color: "#fff3e2", transparent: true, opacity: 0.22, depthWrite: false });
  const materials = [mat, eyeMat, glintMat, lineMat];

  const mesh = (b, parent) => {
    const g = b.geometry();
    const m = new Mesh(g, mat);
    const e = new LineSegments(new EdgesGeometry(g, 28), lineMat);
    m.add(e);
    parent.add(m);
    return m;
  };

  const root = new Group();
  root.rotation.order = "YZX";
  const body = new Group();
  root.add(body);

  // ---- тіло: стрункий «веретеноподібний» корпус
  {
    const b = new Builder(3);
    const rings = [
      ring6(0.6, 0.13, 0.08, 0.085, -0.08, 0.085, -0.15),
      ring6(0.4, 0.17, 0.105, 0.125, -0.12, 0.12, -0.22),
      ring6(0.12, 0.185, 0.11, 0.14, -0.13, 0.13, -0.23),
      ring6(-0.2, 0.15, 0.08, 0.12, -0.1, 0.105, -0.16),
      ring6(-0.46, 0.085, 0.05, 0.075, -0.04, 0.065, -0.065)
    ];
    const rnd = mulberry(5);
    b.loft(rings, [0.68, 0.0, 0], [-0.58, 0.03, 0], (c, i, j) => {
      if (j === 0 || j === 5) return rnd() < 0.18 ? PAL.rufous2 : PAL.rufous;
      if (c[1] > 0.06) return PAL.rufous2;
      if (c[1] > -0.12) return c[0] > 0.3 ? PAL.cream : rnd() < 0.3 ? PAL.buff : PAL.creamWarm;
      return c[0] > 0.2 ? PAL.cream : PAL.creamWarm;
    });
    // крапчасті груди (дрібні ромби, трохи над поверхнею)
    const r2 = mulberry(9);
    for (let k = 0; k < 22; k++) {
      const x = -0.05 + r2() * 0.5, s = r2() < 0.5 ? 1 : -1;
      const y = -0.04 - r2() * 0.12, z = (0.13 + (y + 0.06) * 0.1) * s + 0.006 * s;
      b.quad([x + 0.022, y, z], [x, y + 0.013, z], [x - 0.022, y, z], [x, y - 0.013, z], PAL.spotBuff, 0.05);
    }
    // темні плямки на спині
    for (let k = 0; k < 6; k++) {
      const x = -0.3 + r2() * 0.6, s = r2() < 0.5 ? 1 : -1;
      const z = (0.05 + r2() * 0.06) * s, y = 0.185 - Math.abs(z) * 0.55 + 0.008;
      b.quad([x + 0.03, y, z], [x, y + 0.004, z + 0.016], [x - 0.03, y, z], [x, y + 0.004, z - 0.016], PAL.spot, 0.03);
    }
    mesh(b, body);
  }

  // ---- голова (компактна) + шия-комірець
  const neck = new Group();
  neck.position.set(0.58, 0.1, 0);
  body.add(neck);
  const head = new Group();
  head.scale.setScalar(0.92);
  neck.add(head);
  const beakTip = new Object3D();
  {
    const b = new Builder(13);
    const collar = [
      ring8(-0.22, 0.08, [0.05, 0.08], [-0.02, 0.115], [-0.1, 0.11], -0.2),
      ring8(0.02, 0.17, [0.13, 0.08], [0.05, 0.105], [-0.04, 0.09], -0.1)
    ];
    b.loft(collar, null, null, (c, i, j) => (j <= 2 || j >= 5 ? PAL.slate2 : PAL.cream));
    mesh(b, neck);
  }
  {
    const b = new Builder(17);
    const rings = [
      ring8(0.02, 0.17, [0.13, 0.08], [0.05, 0.105], [-0.04, 0.09], -0.1),
      ring8(0.15, 0.215, [0.17, 0.095], [0.07, 0.125], [-0.02, 0.11], -0.085),
      ring8(0.28, 0.185, [0.15, 0.075], [0.07, 0.095], [0.0, 0.08], -0.045)
    ];
    b.loft(rings, null, [0.355, 0.085, 0], (c, i, j) => {
      if (j === 0 || j === 7) return PAL.slate;
      if (j === 1 || j === 6) return c[0] > 0.27 ? PAL.slateLight : PAL.slate2;
      if ((j === 2 || j === 5) && c[0] < 0.13) return PAL.slate2;
      return PAL.cream;
    });
    // «вуса» — темна смужка під оком і над щокою
    for (const s of [1, -1]) {
      b.tri([0.19, 0.095, 0.124 * s], [0.235, 0.09, 0.118 * s], [0.2, -0.035, 0.104 * s], PAL.dark, 0.02);
      b.tri([0.235, 0.09, 0.118 * s], [0.225, -0.02, 0.1 * s], [0.2, -0.035, 0.104 * s], PAL.dark2, 0.02);
      // світла «брова» над оком
      b.tri([0.17, 0.17, 0.124 * s], [0.29, 0.155, 0.095 * s], [0.22, 0.185, 0.11 * s], PAL.slateLight, 0.02);
    }
    // восковиця + гачкуватий дзьоб
    const cR = [[0.33, 0.125, 0], [0.33, 0.09, 0.04], [0.33, 0.05, 0], [0.33, 0.09, -0.04]];
    const bR = [[0.385, 0.115, 0], [0.385, 0.085, 0.028], [0.385, 0.058, 0], [0.385, 0.085, -0.028]];
    for (let j = 0; j < 4; j++) {
      const a = cR[j], bb = cR[(j + 1) % 4], c = bR[(j + 1) % 4], d = bR[j];
      b.tri(a, bb, c, PAL.cere, 0.02);
      b.tri(a, c, d, PAL.cere, 0.02);
    }
    const tip = [0.45, 0.06, 0], hook = [0.425, 0.022, 0];
    b.tri(bR[0], bR[1], tip, PAL.beak, 0.02);
    b.tri(bR[0], tip, bR[3], PAL.beak, 0.02);
    b.tri(bR[1], hook, tip, "#2c2d33", 0.02);
    b.tri(bR[3], tip, hook, "#2c2d33", 0.02);
    b.tri(bR[1], bR[2], hook, PAL.beak, 0.02);
    b.tri(bR[2], bR[3], hook, PAL.beak, 0.02);
    mesh(b, head);
    beakTip.position.set(0.44, 0.04, 0);
    head.add(beakTip);
    // око: темне + жовте кільце + відблиск
    for (const s of [1, -1]) {
      const rb = new Builder(23);
      const cx = 0.215, cy = 0.122, cz = 0.121 * s;
      const n = 6;
      for (let k = 0; k < n; k++) {
        const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2;
        const p = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz + 0.004 * s];
        rb.quad(p(a0, 0.032), p(a1, 0.032), p(a1, 0.044), p(a0, 0.044), PAL.cere, 0.02);
      }
      head.add(new Mesh(rb.geometry(), mat));
      const eye = new Mesh(new OctahedronGeometry(0.03), eyeMat);
      eye.position.set(cx, cy, cz);
      eye.scale.set(1, 1, 0.5);
      head.add(eye);
      const gl = new Mesh(new OctahedronGeometry(0.008), glintMat);
      gl.position.set(cx + 0.01, cy + 0.012, cz + 0.016 * s);
      head.add(gl);
    }
  }

  // ---- хвіст: довгий вузький, сіро-блакитний, темна смуга + кремовий кінчик
  const tail = new Group();
  tail.position.set(-0.5, 0.03, 0);
  body.add(tail);
  const tailFan = new Group();
  tail.add(tailFan);
  {
    const b = new Builder(29);
    const L = 1.12;
    const xs = [0, -0.45, -0.86, -0.99, -1.08, -L];
    const half = (x) => 0.085 + (-x / L) * 0.07;
    const crease = (x) => 0.06 - (-x / L) * 0.02;
    const col = (i, side) => (i >= 4 ? PAL.cream : i >= 2 ? (i === 2 ? PAL.dark : PAL.dark2) : side > 0 ? PAL.slate : PAL.slate2);
    for (let i = 0; i < xs.length - 1; i++) {
      const x0 = xs[i], x1 = xs[i + 1];
      const r0 = i === xs.length - 2 ? 0.75 : 1;
      for (const s of [1, -1]) {
        const a = [x0, crease(x0), 0], bb = [x1, crease(x1), 0];
        const c = [x1, -0.035, half(x1) * s * (i === xs.length - 2 ? 0.8 : 1)], d = [x0, -0.035, half(x0) * s * (i === xs.length - 1 ? r0 : 1)];
        b.quad(a, bb, c, d, col(i, s), 0.03);
      }
    }
    // закруглений торець
    b.tri([-L, 0.038, 0], [-L - 0.035, -0.035, 0.1], [-L - 0.035, -0.035, -0.1], PAL.cream, 0.02);
    mesh(b, tailFan);
  }

  // ---- крила
  const wings = [];
  const ARM = 0.64, HAND = 0.46, PRIM = 1.45;
  function wingGeo(seed) {
    const arm = new Builder(seed);
    {
      const zs = [0, 0.37, ARM];
      const line = (x, y, dz = 0) => zs.map((z, i) => [x + dz * (z / ARM), y + (i === 1 ? 0.012 : 0), z]);
      const LE = line(0.15, 0.01, 0.05), C = line(-0.02, 0.05, 0.02), D = line(-0.19, 0.035, 0.0), TE = line(-0.42, 0, 0.02);
      strips(arm, [LE, C, D, TE], [(i) => (i ? PAL.rufousLight : PAL.rufous), PAL.rufous2, PAL.secondary]);
      const r = mulberry(seed + 1);
      const list = [];
      for (let k = 0; k < 7; k++) list.push([0.05 - r() * 0.2, 0.08 + r() * 0.6, 0.026, 0.018]);
      spots(arm, list, PAL.spot, [[0.2, 0.01], [-0.02, 0.05], [-0.17, 0.035], [-0.4, 0]]);
    }
    const hand = new Builder(seed + 3);
    {
      const zs = [0, HAND];
      const LE = [[0.2, 0.01, 0], [0.15, 0.008, HAND]];
      const C = [[-0.02, 0.045, 0], [-0.03, 0.035, HAND]];
      const TE = [[-0.4, 0, 0], [-0.3, 0, HAND]];
      strips(hand, [LE, C, TE], [PAL.rufous, PAL.secondary]);
      const r = mulberry(seed + 4);
      const list = [];
      for (let k = 0; k < 4; k++) list.push([0.06 - r() * 0.1, 0.08 + r() * 0.4, 0.022, 0.016]);
      spots(hand, list, PAL.spot, [[0.2, 0.01], [-0.02, 0.045], [-0.4, 0]]);
      void zs;
    }
    const prim = new Builder(seed + 7);
    {
      // 5 махових пер, що щільно перекриваються -> загострене «лезо»
      const F = 5;
      for (let k = F - 1; k >= 0; k--) {
        const rx = 0.07 - k * 0.075, rz = 0.0 + k * 0.012;
        const tx = -0.42 - k * 0.07, tz = PRIM - k * 0.095;
        const w = 0.085 + k * 0.012;
        const yy = 0.003 * (F - k);
        const R1 = [rx + w, yy, rz], R2 = [rx - w, yy, rz];
        const mid = lerp3([rx, 0, rz], [tx, 0, tz], 0.55);
        const M1 = [mid[0] + w * 1.15, yy, mid[2] + 0.03];
        const M2 = [mid[0] - w * 1.25, yy, mid[2] - 0.04];
        const Cr = [mid[0], yy + 0.02, mid[2]];
        const T = [tx, yy, tz];
        const cA = k % 2 ? PAL.dark : PAL.dark2;
        prim.tri(R1, Cr, M1, k === 0 ? PAL.darkEdge : cA);
        prim.tri(R1, R2, Cr, cA);
        prim.tri(R2, M2, Cr, PAL.dark);
        prim.tri(M1, Cr, T, k === 0 ? PAL.darkEdge : cA);
        prim.tri(Cr, M2, T, PAL.dark);
      }
      // покривні пера кисті (руді) біля зап'ястка
      prim.quad([0.15, 0.022, 0], [0.02, 0.035, 0.34], [-0.14, 0.028, 0.26], [-0.22, 0.022, 0], PAL.rufous2);
    }
    return { arm, hand, prim };
  }

  for (const side of [1, -1]) {
    const mount = new Group();
    mount.position.set(0.22, 0.1, 0.12 * side);
    mount.scale.z = side;
    body.add(mount);
    const sh = new Group();
    mount.add(sh);
    const g = wingGeo(side > 0 ? 31 : 41);
    const armM = mesh(g.arm, sh);
    const elbow = new Group();
    sh.add(elbow);
    const handM = mesh(g.hand, elbow);
    const wrist = new Group();
    elbow.add(wrist);
    const primM = mesh(g.prim, wrist);
    wings.push({ sh, elbow, wrist, armM, handM, primM, mount, side });
  }

  // ---- складене крило (окрема чиста форма для пози «сидить»)
  const folded = [];
  for (const side of [1, -1]) {
    const g = new Group();
    g.scale.z = side;
    body.add(g);
    const b = new Builder(61);
    const xs = [0.27, -0.12, -0.5, -0.92, -1.36];
    const zU = [0.14, 0.155, 0.14, 0.1, 0.055];
    const U = xs.map((x, i) => [x, [0.14, 0.16, 0.11, 0.055, 0.0][i], zU[i]]);
    const C = xs.map((x, i) => [x, [0.03, 0.035, 0.025, 0.012, 0.0][i], zU[i] + (i < 4 ? 0.035 : 0)]);
    const D = xs.map((x, i) => [x, [-0.1, -0.135, -0.07, -0.03, 0.0][i], zU[i] - 0.005]);
    const cu = [PAL.rufous, PAL.rufousLight, PAL.dark2, PAL.dark];
    const cl = [PAL.rufous2, PAL.secondary, PAL.dark, PAL.dark2];
    for (let i = 0; i < 4; i++) {
      if (i < 3) {
        b.tri(U[i], C[i], C[i + 1], cu[i]);
        b.tri(U[i], C[i + 1], U[i + 1], cu[i]);
        b.tri(C[i], D[i], D[i + 1], cl[i]);
        b.tri(C[i], D[i + 1], C[i + 1], cl[i]);
      } else {
        b.tri(U[i], C[i], U[i + 1], cu[i]);
        b.tri(C[i], D[i], D[i + 1], cl[i]);
      }
    }
    // переднє закруглення плеча
    b.tri([0.33, 0.02, 0.12], U[0], C[0], PAL.rufous);
    b.tri([0.33, 0.02, 0.12], C[0], D[0], PAL.rufous2);
    // темні плямки на покривних
    const r = mulberry(side > 0 ? 71 : 73);
    for (let k = 0; k < 9; k++) {
      const x = 0.18 - r() * 0.62, y = 0.02 + r() * 0.1;
      const t = (0.27 - x) / 0.39;
      const z = 0.17 + 0.03 * (1 - Math.abs(y - 0.03) / 0.12) - Math.max(0, t - 1) * 0.02;
      b.quad([x + 0.026, y, z], [x, y + 0.014, z], [x - 0.026, y, z], [x, y - 0.014, z], PAL.spot, 0.02);
    }
    mesh(b, g);
    folded.push(g);
  }

  // ---- лапки
  const legs = [];
  for (const s of [1, -1]) {
    const hip = new Group();
    hip.position.set(0.06, -0.17, 0.065 * s);
    body.add(hip);
    const leg = new Group();
    hip.add(leg);
    const b = new Builder(51);
    // «штанці» з пір'я
    b.tri([0.06, 0.04, 0.02 * s], [-0.05, 0.04, 0.03 * s], [0.0, -0.09, 0.02 * s], PAL.creamWarm);
    b.tri([0.06, 0.04, -0.01 * s], [-0.05, 0.04, 0.0], [0.0, -0.09, 0.0], PAL.cream);
    const w = 0.016;
    const t0 = -0.07, t1 = -0.27;
    b.quad([w, t0, w], [w, t1, w], [-w, t1, w], [-w, t0, w], PAL.leg);
    b.quad([-w, t0, -w], [-w, t1, -w], [w, t1, -w], [w, t0, -w], PAL.leg);
    b.quad([w, t0, -w], [w, t1, -w], [w, t1, w], [w, t0, w], PAL.leg);
    b.quad([-w, t0, w], [-w, t1, w], [-w, t1, -w], [-w, t0, -w], PAL.leg);
    for (const [dx, dz] of [[0.1, 0.035], [0.115, 0], [0.1, -0.035], [-0.07, 0]]) {
      b.tri([0, t1 + 0.012, 0.012], [0, t1 - 0.004, -0.012], [dx, t1 - 0.01, dz], PAL.leg);
      b.tri([dx * 0.85, t1 - 0.004, dz * 0.85], [dx * 0.85, t1 - 0.016, dz * 0.85], [dx * 1.12, t1 - 0.02, dz * 1.1], PAL.dark);
    }
    mesh(b, leg);
    const footPt = new Object3D();
    footPt.position.set(0.02, t1 - 0.018, 0);
    leg.add(footPt);
    legs.push({ leg, footPt });
  }

  root.traverse((o) => {
    if (o.isMesh || o.isLineSegments) o.frustumCulled = false;
  });

  // ---- пози
  const qShFold = (() => {
    const span = new Vector3(-0.97, -0.1, 0.12).normalize();
    let chord = new Vector3(0.22, 0.97, 0.0);
    chord.sub(span.clone().multiplyScalar(chord.dot(span))).normalize();
    const y = new Vector3().crossVectors(span, chord);
    return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(chord, y, span));
  })();
  const qElFold = new Quaternion().setFromEuler(new Euler(0.03, 0.04, 0));
  const qWrFold = new Quaternion().setFromEuler(new Euler(-0.1, -0.06, 0.05));
  const eul = new Euler(0, 0, 0, "XYZ");
  const qa = new Quaternion();
  const tmpV = new Vector3();
  const L = (a, b, t) => a + (b - a) * t;

  function apply(p) {
    root.position.set(p.x, p.y, p.z || 0);
    root.rotation.set(p.roll || 0, p.yaw, p.pitch);
    const s = p.scale;
    root.scale.set(s, s * (p.squash || 1), s);
    const f = Math.min(1, Math.max(0, p.fold));
    const ph = p.phase || 0;
    const A = p.amp || 0;
    const up = Math.max(0, Math.cos(ph)) * A;
    const glideElev = p.dihedral == null ? 0.1 : p.dihedral;
    const spread = p.spread || 0; // посадка: крила вперед і широко
    const showFolded = f >= 0.72;
    for (const g of folded) {
      g.visible = showFolded;
      const k = Math.min(1, (f - 0.72) / 0.28);
      g.scale.x = 0.85 + 0.15 * k;
    }
    for (const w of wings) {
      w.mount.visible = !showFolded;
      w.mount.position.z = (0.12 + 0.05 * f) * w.side;
      w.mount.position.y = 0.1 + 0.03 * f;
      // плече
      const e1 = glideElev + 0.82 * Math.sin(ph) * A;
      const sw1 = 0.12 - 0.22 * up + 0.3 * spread;
      const tw1 = 0.28 * A * Math.cos(ph) + 0.25 * spread;
      eul.set(-e1, sw1, tw1);
      qa.setFromEuler(eul);
      w.sh.quaternion.slerpQuaternions(qa, qShFold, f);
      // лікоть
      const e2 = 0.42 * Math.sin(ph - 0.55) * A - 0.04;
      eul.set(-e2, 0.12 + 0.42 * up - 0.05 * spread, 0.1 * A * Math.cos(ph - 0.4));
      qa.setFromEuler(eul);
      w.elbow.quaternion.slerpQuaternions(qa, qElFold, f);
      // зап'ясток
      const e3 = 0.38 * Math.sin(ph - 1.05) * A - 0.06 - 0.12 * spread;
      eul.set(-e3, -0.42 - 0.95 * up + 0.25 * spread, 0.22 * A * Math.cos(ph - 0.8));
      qa.setFromEuler(eul);
      w.wrist.quaternion.slerpQuaternions(qa, qWrFold, f);
      // «телескопічне» складання паперу
      const sa = L(1, 0.32, f), sh2 = L(1, 0.38, f), sc = L(1, 0.72, f);
      w.armM.scale.set(sc, 1, sa);
      w.handM.scale.set(L(1, 0.62, f), 1, sh2);
      w.primM.scale.set(L(1, 0.38, f), 1, L(1, 0.84, f));
      w.elbow.position.set(0, 0, ARM * sa);
      w.wrist.position.set(0, 0, HAND * sh2);
    }
    const lg = p.legs;
    for (const l of legs) {
      l.leg.rotation.z = -1.45 * (1 - lg) + (-(p.pitch || 0) + 0.05) * lg + (p.legReach || 0);
      l.leg.scale.setScalar(0.6 + 0.4 * lg);
    }
    tail.rotation.z = (p.tail || 0);
    const fan = Math.min(1, Math.max(0, p.fan || 0));
    tailFan.scale.set(1 - 0.12 * fan, 1, 1 + 1.4 * fan);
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
      const tr = o < 0.999 || m === lineMat;
      if (m.transparent !== tr) {
        m.transparent = tr;
        m.needsUpdate = true;
      }
      m.opacity = m === lineMat ? 0.22 * o : o;
    }
  }

  return { root, apply, footWorld, beakWorld, setOpacity, materials, LENGTH: 2.7, REST_H: 2.05 };
}

