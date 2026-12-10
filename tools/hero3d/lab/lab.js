import { Scene, PerspectiveCamera, WebGLRenderer, HemisphereLight, DirectionalLight, TextureLoader, RepeatWrapping, NoColorSpace, Color } from "three";
import { createBird } from "../src/bird.js";
const params = new URLSearchParams(location.search);
const close = params.get("close");
const W = 1600, H = 900;
const r = new WebGLRenderer({ antialias: true });
r.setPixelRatio(1);
r.setSize(W, H);
document.body.appendChild(r.domElement);
const scene = new Scene();
scene.background = new Color("#f4caa0");
const cam = new PerspectiveCamera(30, W / H, 0.1, 100);
cam.position.set(0, 0, 16);
scene.add(new HemisphereLight(0xfff1e0, 0x6a3d26, 0.95));
const key = new DirectionalLight(0xfff0dc, 3.0); key.position.set(-4, 6, 8); scene.add(key);
const fill = new DirectionalLight(0xffc89a, 0.8); fill.position.set(6, -2, 4); scene.add(fill);
const rim = new DirectionalLight(0xfff4e0, 1.6); rim.position.set(3, 4, -6); scene.add(rim);
const tex = new TextureLoader().load("/assets/k3d/paper.webp", () => draw());
tex.wrapS = tex.wrapT = RepeatWrapping; tex.colorSpace = NoColorSpace;
const FL = Math.PI + 0.35;
const base = { fold: 0, amp: 1, legs: 0, scale: 1.0, pitch: 0.05, yaw: -0.3, roll: 0.65 };
let poses = [
  { ...base, x: -4.6, y: 2.0, phase: Math.PI / 2 },
  { ...base, x: 0, y: 2.0, phase: Math.PI },
  { ...base, x: 4.6, y: 2.0, phase: 3 * Math.PI / 2 },
  { ...base, x: -4.6, y: -1.6, phase: 0.2 },
  { ...base, x: 0, y: -1.6, amp: 0, phase: 0, yaw: -0.2, roll: -0.15 },
  { x: 4.6, y: -2.6, yaw: Math.PI + 0.15, pitch: 0.85, fold: 1, amp: 0, legs: 1, scale: 1.25, headPitch: -0.72 }
];
if (close === "1") poses = [{ x: 0, y: -2.3, yaw: Math.PI + 0.15, pitch: 0.85, fold: 1, amp: 0, legs: 1, scale: 2.9, headPitch: -0.72, headYaw: -0.35 }];
if (close === "2") poses = [{ x: 0, y: -0.6, yaw: Math.PI + 0.5, pitch: 0.75, fold: 0, amp: 0.25, phase: 1.2, spread: 1, fan: 1, legs: 1, legReach: 0.7, scale: 2.0, headPitch: -0.6 }];
if (close === "3") poses = [{ x: 0, y: 0, yaw: -0.25, pitch: 0.05, roll: 0.75, fold: 0, amp: 0, legs: 0, scale: 1.9 }];
const birds = poses.map(() => { const b = createBird(tex); scene.add(b.root); return b; });
function draw() { birds.forEach((b, i) => b.apply(poses[i])); r.render(scene, cam); window.__done = true; }
draw();
