import { Scene, PerspectiveCamera, WebGLRenderer, HemisphereLight, DirectionalLight, TextureLoader, RepeatWrapping, NoColorSpace, Color } from "three";
import { createBird } from "../src/bird.js";
const W = 1600, H = 900;
const r = new WebGLRenderer({ antialias: true });
r.setSize(W, H);
document.body.appendChild(r.domElement);
const scene = new Scene();
scene.background = new Color("#f4caa0");
const cam = new PerspectiveCamera(30, W / H, 0.1, 100);
cam.position.set(0, 0, 16);
scene.add(new HemisphereLight(0xfff1e0, 0x6a3d26, 0.85));
const key = new DirectionalLight(0xfff0dc, 3.4); key.position.set(-4, 6, 8); scene.add(key);
const fill = new DirectionalLight(0xffc89a, 0.9); fill.position.set(6, -2, 4); scene.add(fill);
const tex = new TextureLoader().load("/assets/k3d/paper.webp", () => draw());
tex.wrapS = tex.wrapT = RepeatWrapping; tex.colorSpace = NoColorSpace;
const params = new URLSearchParams(location.search);
const poses = [
  { x: -4.2, y: 1.2, yaw: -0.35, pitch: -0.05, fold: 0, phase: Number(params.get("ph") || 1.2), amp: 1, legs: 0, scale: 1.25 },
  { x: 0, y: 1.2, yaw: -0.35, pitch: -0.05, fold: 0, phase: Number(params.get("ph2") || 4.4), amp: 1, legs: 0, scale: 1.25 },
  { x: 4.2, y: 0.6, yaw: Math.PI + 0.35, pitch: 0.42, fold: 1, phase: 0, amp: 0, legs: 1, scale: 1.35, headPitch: 0.05 },
  { x: -3, y: -2.3, yaw: Math.PI / 2 - 0.2, pitch: 0.1, fold: 0, phase: 0.8, amp: 1, legs: 0, scale: 1.1, roll: 0.2 },
  { x: 2.6, y: -2.4, yaw: Math.PI + 0.9, pitch: 0.42, fold: 0.5, phase: 1, amp: 0.6, legs: 1, scale: 1.1 }
];
const birds = poses.map(() => { const b = createBird(tex); scene.add(b.root); return b; });
function draw() { birds.forEach((b, i) => b.apply(poses[i])); r.render(scene, cam); window.__done = true; }
draw();
