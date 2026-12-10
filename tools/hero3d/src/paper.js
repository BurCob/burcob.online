// Спільне для 3D-hero: палітра, будівник паперових граней (мішечок, бирка), rim-світло.
import { BufferGeometry, Float32BufferAttribute, Color } from "three";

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

export function addRim(mat, strength = 0.32, lit = false, sat = 1) {
  // lit: обідок сильніший згори (світло «з-за спини» падає на верхні краї пір'я), знизу майже нуль
  // sat: насиченість кольору текстури (v10.1: птах «блідий» -> трохи насиченіше, темні плями глибші)
  mat.onBeforeCompile = (sh) => {
    if (sat !== 1) {
      sh.fragmentShader = sh.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
         float lumK = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
         diffuseColor.rgb = max(mix(vec3(lumK), diffuseColor.rgb, ${sat.toFixed(2)}), 0.0);
         diffuseColor.rgb *= mix(0.8, 1.0, smoothstep(0.015, 0.09, lumK));`
      );
    }
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float rimK = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 2.6);
       ${lit ? "rimK *= 0.35 + 0.65 * clamp(normal.y * 0.5 + 0.5, 0.0, 1.0);" : ""}
       outgoingLight += vec3(1.0, 0.93, 0.82) * rimK * ${strength.toFixed(2)};
       #include <opaque_fragment>`
    );
  };
  return mat;
}

// Процедурна фактура паперу (без завантажень): світла карта кольору з волокнами
// і карта нормалей для ледь помітного рельєфу. Плитка безшовна.
export function makePaperTextures(size = 256, seed = 5) {
  const rnd = mulberry(seed);
  const N = size;
  const h = new Float32Array(N * N);
  const at = (x, y) => ((y + N) % N) * N + ((x + N) % N);
  // низькочастотна «хмарність» паперу
  for (const [cell, amp] of [[32, 0.5], [16, 0.3], [8, 0.18]]) {
    const g = N / cell;
    const grid = [];
    for (let i = 0; i < g * g; i++) grid.push(rnd());
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const fx = x / cell, fy = y / cell;
        const x0 = Math.floor(fx), y0 = Math.floor(fy);
        const tx = fx - x0, ty = fy - y0;
        const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
        const v = (gx, gy) => grid[((gy % g + g) % g) * g + ((gx % g + g) % g)];
        const a = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * sx;
        const b = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * sx;
        h[y * N + x] += (a + (b - a) * sy) * amp;
      }
    }
  }
  // волокна
  for (let i = 0; i < 1400; i++) {
    let x = rnd() * N, y = rnd() * N;
    const ang = rnd() * Math.PI * 2, len = 4 + rnd() * 22, k = (rnd() < 0.5 ? 1 : -1) * (0.25 + rnd() * 0.5);
    const dx = Math.cos(ang), dy = Math.sin(ang);
    for (let s = 0; s < len; s++) {
      h[at(Math.round(x), Math.round(y))] += k;
      x += dx; y += dy;
    }
  }
  // легке розмиття
  const b = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let s = 0;
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) s += h[at(x + ox, y + oy)] * (ox || oy ? 1 : 2);
    b[y * N + x] = s / 10;
  }
  let lo = Infinity, hi = -Infinity;
  for (const v of b) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const mk = () => { const c = document.createElement("canvas"); c.width = c.height = N; return c; };
  const cm = mk(), cn = mk();
  const im = cm.getContext("2d").createImageData(N, N), inn = cn.getContext("2d").createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, t = (b[i] - lo) / (hi - lo);
    const c = Math.round(255 * (0.93 + 0.07 * t));
    im.data[i * 4] = c; im.data[i * 4 + 1] = c; im.data[i * 4 + 2] = Math.round(c * 0.995); im.data[i * 4 + 3] = 255;
    const gx = (b[at(x + 1, y)] - b[at(x - 1, y)]) / (hi - lo), gy = (b[at(x, y + 1)] - b[at(x, y - 1)]) / (hi - lo);
    let nx = -gx * 6, ny = -gy * 6, nz = 1;
    const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    inn.data[i * 4] = Math.round((nx * 0.5 + 0.5) * 255);
    inn.data[i * 4 + 1] = Math.round((ny * 0.5 + 0.5) * 255);
    inn.data[i * 4 + 2] = Math.round((nz * 0.5 + 0.5) * 255);
    inn.data[i * 4 + 3] = 255;
  }
  cm.getContext("2d").putImageData(im, 0, 0);
  cn.getContext("2d").putImageData(inn, 0, 0);
  return { mapCanvas: cm, normalCanvas: cn };
}
