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


// v21: ваги скіна крил у GLB (TRELLIS-меш: крила асиметричні, праве має лише 16/29 вершин на лікоть/кисть) дають розтягнуті грані й «відірвані»
// смужки пір'я при змаху. Рантайм-виправлення без перебудови GLB: (1) вершини в одній точці (шви UV) отримують ОДНАКОВІ ваги — шов не рветься;
// (2) ваги крил згладжуються по графу меша (кілька проходів), тож перехід плече→лікоть→кисть розподілений по всьому крилу, а не по 1–2 гранях.
function smoothSkin(mesh) {
  const g = mesh.geometry, P = g.getAttribute("position"), J = g.getAttribute("skinIndex"), W = g.getAttribute("skinWeight"), idx = g.getIndex();
  if (!P || !J || !W || !idx) return;
  const names = mesh.skeleton.bones.map((b) => b.name);
  const isWing = names.map((n) => /^(sh|fa|hd)[LR.]?/.test(n) && !/^head/.test(n));
  const n = P.count;
  // зварювання за позицією
  const key = new Map(), grp = new Int32Array(n);
  let ng = 0;
  for (let i = 0; i < n; i++) {
    const kk = Math.round(P.getX(i) * 2000) + "," + Math.round(P.getY(i) * 2000) + "," + Math.round(P.getZ(i) * 2000);
    let id = key.get(kk);
    if (id === undefined) { id = ng++; key.set(kk, id); }
    grp[i] = id;
  }
  const nb = Array.from({ length: ng }, () => new Set());
  for (let f = 0; f < idx.count; f += 3) {
    const a = grp[idx.getX(f)], b = grp[idx.getX(f + 1)], c = grp[idx.getX(f + 2)];
    nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b);
  }
  const nbn = names.length;
  let cur = Array.from({ length: ng }, () => new Float32Array(nbn)), cnt = new Int32Array(ng);
  for (let i = 0; i < n; i++) {
    const v = cur[grp[i]]; cnt[grp[i]]++;
    for (let j = 0; j < 4; j++) v[J.getComponent(i, j)] += W.getComponent(i, j);
  }
  for (let q = 0; q < ng; q++) for (let j = 0; j < nbn; j++) cur[q][j] /= Math.max(1, cnt[q]);
  const wingG = new Uint8Array(ng);
  for (let q = 0; q < ng; q++) for (let j = 0; j < nbn; j++) if (isWing[j] && cur[q][j] > 0.02) wingG[q] = 1;
  for (let it = 0; it < 4; it++) {
    const nx = cur.map((v) => v.slice());
    for (let q = 0; q < ng; q++) {
      if (!wingG[q] || !nb[q].size) continue;
      const v = nx[q];
      for (let j = 0; j < nbn; j++) {
        let s = 0; nb[q].forEach((r) => { s += cur[r][j]; });
        v[j] = cur[q][j] * 0.5 + (s / nb[q].size) * 0.5;
      }
    }
    cur = nx;
  }
  for (let i = 0; i < n; i++) {
    const v = cur[grp[i]];
    const top = [];
    for (let j = 0; j < nbn; j++) if (v[j] > 0.02) top.push([j, v[j]]);
    top.sort((x, y) => y[1] - x[1]);
    const t4 = top.slice(0, 4); let tot = 0; t4.forEach((x) => { tot += x[1]; });
    for (let j = 0; j < 4; j++) {
      const e = t4[j];
      J.setComponent(i, j, e ? e[0] : 0);
      W.setComponent(i, j, e ? e[1] / tot : 0);
    }
  }
  J.needsUpdate = true; W.needsUpdate = true;
}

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
  try { smoothSkin(mesh); } catch (e) { console.warn("[k3d] skin smoothing skipped", e); }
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
  // v14.2: вершини ока — окремі восьмикутні диски з власними вершинами, жорстко на кістці голови
  let eyeAttr = null, eyeIdx = [], eyeZ0 = [], eyeC = new Vector3(), eyeLast = 1;
  {
    const g = mesh.geometry, pos = g.getAttribute("position"), uv = g.getAttribute("uv"), J = g.getAttribute("skinIndex"), Wt = g.getAttribute("skinWeight");
    const hi = bones.head ? mesh.skeleton.bones.indexOf(bones.head) : -1;
    const idx = [];
    if (pos && uv && J && Wt && hi >= 0) {
      for (let i = 0; i < pos.count; i++) {
        if (uv.getY(i) > 0.03) continue; // v14.2: свотчі ока в GLB мають v ≈ 0.01 (V перевернуто відносно Blender)
        const u = uv.getX(i);
        if (!((u > 0.17 && u < 0.235) || (u > 0.365 && u < 0.435))) continue;
        idx.push(i); // вершини ока в моделі зважені на body/neck, але координати локальні
      }
    }
    if (idx.length >= 8) {
      eyeAttr = pos; eyeIdx = idx; eyeZ0 = idx.map((i) => pos.getY(i));
      eyeC.set(0, 0, 0);
      for (const i of idx) eyeC.x += pos.getX(i), eyeC.y += pos.getY(i), eyeC.z += pos.getZ(i);
      eyeC.multiplyScalar(1 / idx.length);
    }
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

  const sm = { A: 0, t: null, init: false };
  function apply(p) {
    root.position.set(p.x, p.y, p.z || 0);
    root.rotation.set(p.roll || 0, p.yaw, p.pitch);
    const s = p.scale;
    // v10.1: «сквош» приглушено вдвічі — паперовий птах не має тягнутися, як гума
    root.scale.set(s, s * (1 + ((p.squash || 1) - 1) * 0.5), s);

    const f = clamp01(p.fold);
    // v21: амплітуда змаху обмежена (0.6): TRELLIS-крило не рихтоване під повний хід — на піках загиналося й просікало спину/хвіст.
    // Вага згладжується в часі, щоб різка зміна amp/fold не «клацала» крилом.
    const dtw = p.time != null && sm.t != null ? Math.min(0.1, Math.max(0, p.time - sm.t)) : 0;
    if (p.time != null) sm.t = p.time;
    const kw = dtw > 0 ? 1 - Math.exp(-dtw * 18) : 0;
    sm.A += (clamp01(p.amp || 0) - sm.A) * (sm.init ? kw : 1);
    sm.init = true;
    const A = sm.A * 0.6;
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
    // v14.2: «поправити крило» — коротко відводить складене крило вбік (оберт навколо осі вглиб спини)
    if (p.wingAdj) {
      const w = p.wingAdj;
      // AY піднімає складене крило вгору-назад; оберт навколо AX — лише скручування вздовж крила, його майже не видно
      addRot("sh.L", qa.setFromAxisAngle(AY, 0.34 * w));
      addRot("fa.L", qa.setFromAxisAngle(AY, 0.22 * w));
    }
    // v14.2: кліпання — око стискається по вертикалі до тонкої смужки (лише вершини ока, жорстко прив'язані до голови)
    if (eyeAttr) {
      const bl = Math.max(0.06, 1 - (p.blink || 0));
      if (Math.abs(bl - eyeLast) > 1e-3) {
        eyeLast = bl;
        for (let k = 0; k < eyeIdx.length; k++) {
          const i = eyeIdx[k];
          eyeAttr.setY(i, eyeC.y + (eyeZ0[k] - eyeC.y) * bl);
        }
        eyeAttr.needsUpdate = true;
      }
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
