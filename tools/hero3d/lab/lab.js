// Лабораторія поз кобчика: /lab.html?set=fold|flight|flare|top|close|closeR (зібрати в js/lab.js + тимчасовий lab.html; їх не комітимо).
import { Scene, PerspectiveCamera, WebGLRenderer, HemisphereLight, DirectionalLight, TextureLoader, RepeatWrapping, NoColorSpace, Color } from "three";
import { loadKestrel } from "../src/kestrel.js";
const params = new URLSearchParams(location.search);
const set = params.get("set") || "fold";
const W = 1600, H = 900;
const r = new WebGLRenderer({ antialias: true });
r.setPixelRatio(1);
r.setSize(W, H);
document.body.style.margin = "0";
document.body.appendChild(r.domElement);
const scene = new Scene();
scene.background = new Color("#f4caa0");
const cam = new PerspectiveCamera(30, W / H, 0.1, 100);
cam.position.set(0, 0, 16);
scene.add(new HemisphereLight(0xfff1e0, 0x6a3d26, 0.95));
const key = new DirectionalLight(0xfff0dc, 3.0); key.position.set(-4, 6, 8); scene.add(key);
const fill = new DirectionalLight(0xffc89a, 0.8); fill.position.set(6, -2, 4); scene.add(fill);
const rim = new DirectionalLight(0xfff4e0, 1.6); rim.position.set(3, 4, -6); scene.add(rim);
const tex = new TextureLoader().load("/assets/k3d/paper.webp");
tex.wrapS = tex.wrapT = RepeatWrapping; tex.colorSpace = NoColorSpace;
const FL = Math.PI + 0.18;
const P = (o) => ({ x: 0, y: 0, yaw: -0.18, pitch: 0, roll: 0, scale: 1, fold: 0, amp: 0, phase: 0, legs: 0, headPitch: 0, ...o });
let poses = [];
if (set === "fold") {
  [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].forEach((f, i) => poses.push(P({ x: -5.4 + (i % 4) * 3.6, y: i < 4 ? 1.9 : -2.0, fold: f, pitch: 0.72 * f, headPitch: -0.77 * f, legs: f, yaw: FL, scale: 0.9 })));
} else if (set === "flight") {
  [0, 0.8, 1.6, 2.4, 3.2, 4.0, 4.8, 5.6].forEach((ph, i) => poses.push(P({ x: -5.4 + (i % 4) * 3.6, y: i < 4 ? 1.9 : -2.0, amp: 1, phase: ph, roll: 0.62, scale: 0.75, headPitch: 0 })));
} else if (set === "flare") {
  poses = [P({ x: -3.5, y: 0, spread: 1, fan: 1, pitch: 0.75, legs: 1, legReach: 0.6, yaw: FL, scale: 1.4, headPitch: -0.6 }),
    P({ x: 3.5, y: 0, amp: 0, roll: 0.0, pitch: 0.0, scale: 1.4, yaw: 0.3, fan: 0.6 })];
} else if (set === "top") {
  poses = [P({ x: 0, y: 0, amp: 0, roll: 1.45, scale: 1.25, headPitch: 0 })];
} else if (set === "closeR") {
  poses = [P({ x: 0, y: 0.3, yaw: -0.18, pitch: 0.72, fold: 1, legs: 1, scale: 2.0, headPitch: -0.77, headYaw: 0.35 })];
} else {
  poses = [P({ x: 0, y: -2.3, yaw: FL - 0.35, pitch: 0.72, fold: 1, legs: 1, scale: 2.9, headPitch: -0.77, headYaw: -0.35 })];
}
Promise.all(poses.map(() => loadKestrel("/assets/k3d/kestrel.glb?" + Date.now(), tex))).then((birds) => {
  birds.forEach((b, i) => { scene.add(b.root); b.apply(poses[i]); });
  setTimeout(() => { birds.forEach((b, i) => b.apply(poses[i])); r.render(scene, cam); window.__done = true; }, 300);
});
