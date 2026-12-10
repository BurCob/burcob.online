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

export function addRim(mat, strength = 0.32) {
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
