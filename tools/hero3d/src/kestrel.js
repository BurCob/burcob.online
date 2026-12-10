// Боривітер із GLB: AI-модель (TRELLIS) з референсу, риг і кліпи — tools/kestrel/rig_ai_kestrel.py.
// Тримає той самий інтерфейс пози, що й процедурний птах v2:
// apply(pose) -> корінь (x, y, yaw, pitch, roll, scale, squash) + ваги кліпів і кістки.
import {
  Group, Object3D, Vector3, Quaternion, Matrix4, AnimationMixer, LoopRepeat,
  MeshStandardMaterial, MeshPhysicalMaterial, DoubleSide, Box3, Color
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { addRim } from "./paper.js";

const PB = 0.72; // нахил тіла, коли сидить (== PB у rig_ai_kestrel.py)
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (t) => t * t * (3 - 2 * t);
const AX = new Vector3(1, 0, 0), AY = new Vector3(0, 1, 0), AZ = new Vector3(0, 0, 1);
const HEAD_FWD = new Vector3(Math.cos(PB), -Math.sin(PB), 0);
const HEAD_UP = new Vector3(Math.sin(PB), Math.cos(PB), 0);

export async function loadKestrel(url, opts = {}) {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(url);
  const model = gltf.scene;
  const root = new Group();
  root.rotation.order = "YZX";
  root.add(model);

  let mesh = null, perchMesh = null;
  const bones = {};
  const pts = {};
  model.traverse((o) => {
    if (o.isSkinnedMesh) mesh = o;
    else if (o.isMesh && o.name === "perch") perchMesh = o;
    if (o.isBone) bones[o.name] = o;
  });
  if (!mesh) throw new Error("kestrel: no skinned mesh");
  mesh.frustumCulled = false;
  // оригінальна текстура моделі; папір матовий, крила — тонкі листи (DoubleSide)
  const map = mesh.material.map;
  // v10: «преміальний папір» — м'який sheen (оксамитовий відблиск на скоса) і теплий контровий обідок
  map.anisotropy = 8;
  // на слабких пристроях (мобільний) sheen вимкнено: стандартний матеріал дешевший, обідок лишається
  const base = { map, roughness: 0.82, metalness: 0, side: DoubleSide, envMapIntensity: 0.8 };
  const mat = addRim(opts.sheen === false ? new MeshStandardMaterial(base)
    : new MeshPhysicalMaterial({ ...base, sheen: 0.22, sheenRoughness: 0.38, sheenColor: new Color(0xfff4e6) }), 0.08, true, 1.18);
  mesh.material = mat;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  // постамент — окремо (його ставить hero3d), низ у y=0, центр під лапками
  let perch = null;
  if (perchMesh) {
    // вузол несе масштаб/зсув деквантизації (meshopt quantize) — трансформацію не чіпаємо
    perchMesh.removeFromParent();
    perchMesh.material = new MeshStandardMaterial({ map, roughness: 0.92, metalness: 0, envMapIntensity: 0.8 });
    perchMesh.castShadow = false;
    perchMesh.receiveShadow = true;
    perch = new Group();
    perch.add(perchMesh);
    const pb = new Box3().setFromObject(perchMesh);
    perch.userData.h = pb.max.y - pb.min.y;
    perch.userData.r = Math.max(pb.max.x - pb.min.x, pb.max.z - pb.min.z) / 2;
  }

  // bind-орієнтація кожної кістки в осях моделі (для поворотів «в осях моделі»)
  root.updateMatrixWorld(true);
  const invModel = new Matrix4().copy(model.matrixWorld).invert();
  const R0 = {}, R0i = {}, Q0 = {};
  const m4 = new Matrix4(), tq = new Quaternion(), ts = new Vector3(), tp = new Vector3();
  for (const [n, b] of Object.entries(bones)) {
    m4.multiplyMatrices(invModel, b.matrixWorld).decompose(tp, tq, ts);
    R0[n] = tq.clone();
    R0i[n] = tq.clone().invert();
    Q0[n] = b.quaternion.clone();
  }
  // службові точки (дзьоб, лапки) з extras вузла rig
  let extras = null;
  model.traverse((o) => { if (!extras && o.userData && o.userData.k3dPoints) extras = o.userData.k3dPoints; });
  const ptsDef = typeof extras === "string" ? JSON.parse(extras) : extras || {};
  for (const [name, [bn, pos]] of Object.entries(ptsDef)) {
    const b = bones[bn.replace(/[.\[\]:\/]/g, "")];
    if (!b) continue;
    // позиція в осях моделі -> локальна для кістки (bind)
    m4.multiplyMatrices(invModel, b.matrixWorld).invert();
    const o = new Object3D();
    o.position.set(pos[0], pos[1], pos[2]).applyMatrix4(m4);
    b.add(o);
    pts[name] = o;
  }
  const S0 = {};
  for (const [n, b] of Object.entries(bones)) S0[n] = b.scale.clone();

  const mixer = new AnimationMixer(model);
  const act = {};
  for (const clip of gltf.animations) {
    const a = mixer.clipAction(clip);
    a.setLoop(LoopRepeat, Infinity);
    a.play();
    a.paused = true;
    a.setEffectiveWeight(0);
    act[clip.name] = a;
  }
  // PropertyMixer пише в кістку лише коли результат кліпу змінився; на статичних кадрах
  // (сидить, fold=1) кістка лишається з минулого кадру разом із нашими addRot, і вони
  // накопичуються (хвіст «відпливав»). Тому зберігаємо «чисту» позу кліпу й відновлюємо її.
  const boneList = Object.entries(bones);
  const baseQ = {}, lastQ = {};
  for (const [n, b] of boneList) { baseQ[n] = b.quaternion.clone(); lastQ[n] = b.quaternion.clone(); }
  const dur = Object.fromEntries(Object.entries(act).map(([k, a]) => [k, a.getClip().duration]));
  const setA = (name, w, t) => {
    const a = act[name];
    if (!a) return;
    a.setEffectiveWeight(w);
    if (w > 0) a.time = t;
  };

  const qa = new Quaternion(), qb = new Quaternion(), qc = new Quaternion();
  // q_local *= R0^-1 * qModel * R0  (поворот навколо осей моделі в bind-позі)
  function addRot(name, qModel) {
    const b = bones[name];
    if (!b) return;
    qc.copy(R0i[name]).multiply(qModel).multiply(R0[name]);
    b.quaternion.multiply(qc);
  }
  function setRot(name, qModel) {
    const b = bones[name];
    if (!b) return;
    b.quaternion.copy(Q0[name]);
    addRot(name, qModel);
  }

  function apply(p) {
    root.position.set(p.x, p.y, p.z || 0);
    root.rotation.set(p.roll || 0, p.yaw, p.pitch);
    const s = p.scale;
    // v10.1: «сквош» приглушено вдвічі — паперовий птах не має тягнутися, як гума
    root.scale.set(s, s * (1 + ((p.squash || 1) - 1) * 0.5), s);

    const f = clamp01(p.fold);
    const A = clamp01(p.amp || 0);
    const sp = clamp01(p.spread || 0);
    const open = 1 - f;
    const ph = p.phase || 0;
    const flapT = (((ph / (Math.PI * 2)) % 1) + 1) % 1;
    const now = p.time != null ? p.time : performance.now() / 1000;
    const bal = clamp01(p.balance || 0);
    setA("flare", open * sp, ((now * 1.6) % 1) * dur.flare);
    setA("flap", open * (1 - sp) * A, flapT * dur.flap);
    setA("glide", open * (1 - sp) * (1 - A), (now * 0.5 % 1) * dur.glide);
    setA("fold", f * (1 - bal), Math.min(f, 0.999) * dur.fold);
    setA("balance", f * bal, ((now * 2.4) % 1) * (dur.balance || 1));
    const pk = clamp01(p.peck || 0);
    setA("idle", 1 - pk, (now % dur.idle));
    setA("peck", pk, 0.5 * dur.peck);
    mixer.update(0);
    for (const [n, b] of boneList) {
      if (b.quaternion.equals(lastQ[n])) b.quaternion.copy(baseQ[n]);
      else baseQ[n].copy(b.quaternion);
    }

    // голова: bind-голова вже «рівна» для тіла з нахилом PB
    const hp = (p.headPitch || 0) + PB;
    // v11: поворот розподілено по двох кістках шиї й голові (раніше вся «яв» — лише на голові -> складки);
    // кут обмежено, щоб шия не перекручувалась
    const yaw = Math.max(-0.95, Math.min(0.95, p.headYaw || 0));
    const two = !!bones.neck2;
    const NK = two ? [["neck", 0.3, 0.25], ["neck2", 0.3, 0.35]] : [["neck", 0.55, 0]];
    for (const [n, fp, fy] of NK) {
      qa.setFromAxisAngle(AZ, hp * fp);
      qb.setFromAxisAngle(HEAD_UP, yaw * fy);
      addRot(n, qa.multiply(qb));
    }
    qa.setFromAxisAngle(AZ, hp * (two ? 0.4 : 0.45));
    qb.setFromAxisAngle(HEAD_UP, yaw * (two ? 0.4 : 1));
    qa.multiply(qb);
    qb.setFromAxisAngle(HEAD_FWD, p.headTilt || 0);
    qa.multiply(qb);
    addRot("head", qa);
    // хвіст: нахил і віяло
    addRot("tail", qa.setFromAxisAngle(AZ, p.tail || 0));
    // лапки: вертикально у світі, коли сидить; підібрані в польоті
    const lg = clamp01(p.legs == null ? 1 : p.legs);
    const legA = lg * (PB - (p.pitch || 0)) + (1 - lg) * -0.62 + (p.legReach || 0);
    for (const side of ["L", "R"]) {
      setRot("leg" + side, qa.setFromAxisAngle(AZ, legA));
      const lb = bones["leg" + side];
      if (lb) lb.scale.copy(S0["leg" + side]).multiplyScalar(0.62 + 0.38 * lg);
      setRot("foot" + side, qa.setFromAxisAngle(AZ, -0.5 * (1 - lg) + 0.25 * (p.legReach || 0)));
    }
    for (const [n, b] of boneList) lastQ[n].copy(b.quaternion);
    root.updateMatrixWorld(true);
  }

  const tmp = new Vector3();
  function footWorld(out) {
    pts.footL.getWorldPosition(out);
    pts.footR.getWorldPosition(tmp);
    return out.add(tmp).multiplyScalar(0.5);
  }
  function beakWorld(out) {
    return pts.beakTip.getWorldPosition(out);
  }
  return { root, mesh, perch, apply, footWorld, beakWorld, materials: [mat], LENGTH: 2.7 };
}
