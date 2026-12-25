// Lembah 3D "cuma kode": 10 teknik render yang bisa dinyalakan bertahap. Waktu dikendalikan dari luar (window.frame(t)) supaya render deterministik.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { Water } from 'three/addons/objects/Water.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { TIMELINE, STEPS } from './timeline.js';

const W = window.RENDER_W || 720, H_ = window.RENDER_H || 1280;

// ---------- noise & util ----------
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
function fbm(x, y, o = 4) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= 0.5; } return s; }
function ridged(x, y, o = 5) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { const n = 1 - Math.abs(vnoise(x * f, y * f)); s += a * n * n; f *= 2.1; a *= 0.5; } return s; }
const sstep = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const lakeD = (x, z) => (x / 50) ** 2 + ((z + 12) / 34) ** 2; // <1 = danau

// Tinggi terrain. detail=false -> bentuk halus (low-poly dasar), true -> displacement.
function height(x, z, detail) {
  const back = sstep(-85, -185, z), side = sstep(58, 130, Math.abs(x));
  const m = Math.max(back, side * 0.85);
  let h = 1.2 + m * (120 + 60 * fbm(x * 0.006 + 3, z * 0.006, 3)) + sstep(35, 90, Math.abs(x)) * (1 - back) * 14;
  if (detail) h += m * (ridged(x * 0.022, z * 0.022, 6) - 0.45) * 55 + (1 - m) * fbm(x * 0.09, z * 0.09, 3) * 1.6;
  return mix(h, -5, sstep(1.25, 0.8, lakeD(x, z)));
}

function canvasTex(size, draw, repeat = 1) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function noiseTex(size, cols, scale, repeat, seed = 1) {
  return canvasTex(size, (g, s) => {
    const img = g.createImageData(s, s);
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      // tileable: sampling noise di torus
      const n = (fbm(x / s * scale + seed, y / s * scale, 5) + 1) / 2, k = Math.min(cols.length - 1, Math.floor(n * cols.length));
      const c = cols[k], j = (hash(x + seed, y) - 0.5) * 18, i = (y * s + x) * 4;
      img.data[i] = c[0] + j; img.data[i + 1] = c[1] + j; img.data[i + 2] = c[2] + j; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, repeat);
}

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H_);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(48, W / H_, 0.5, 4000);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H_), 0.9, 0.6, 0.82);
composer.addPass(bloom); composer.addPass(new OutputPass());

const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x4a5a3a, 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 1, far: 500 });
sun.shadow.bias = -0.0006; sun.shadow.radius = 4;
sun.target.position.set(0, 0, -20); scene.add(sun, sun.target);

const sky = new Sky(); sky.scale.setScalar(3000); scene.add(sky);
const skyU = sky.material.uniforms;
Object.assign(skyU.turbidity, { value: 6 }); skyU.rayleigh.value = 2; skyU.mieCoefficient.value = 0.006; skyU.mieDirectionalG.value = 0.85;

// ---------- terrain ----------
function buildTerrain(detail) {
  const g = new THREE.PlaneGeometry(760, 500, detail ? 340 : 56, detail ? 240 : 40);
  g.rotateX(-Math.PI / 2); g.translate(0, 0, -150);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i), detail));
  g.computeVertexNormals(); return g;
}
function colorize(g, procedural) {
  const p = g.attributes.position, n = g.attributes.normal, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const grass = new THREE.Color(0x3f7a2a), moss = new THREE.Color(0x4b6b2c), rock = new THREE.Color(0x6e6a66), snow = new THREE.Color(0xf4f7fb), dirt = new THREE.Color(0x6b5a3e), flatM = new THREE.Color(0xe9eef5);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), up = n.getY(i);
    if (!procedural) { c.copy(y > 22 ? flatM : y < -0.5 ? dirt : grass); }
    else {
      const nn = fbm(x * 0.05, z * 0.05, 3);
      const slope = 1 - up; // 0 datar, 1 tegak
      c.copy(grass).lerp(moss, sstep(-0.3, 0.5, nn));
      c.lerp(rock, sstep(0.18, 0.42, slope + nn * 0.08) * sstep(4, 14, y));
      c.lerp(rock, sstep(20, 40, y) * 0.85);
      c.lerp(snow, sstep(62 + nn * 14, 78 + nn * 14, y) * sstep(0.55, 0.25, slope));
      if (y < 0.3) c.lerp(dirt, 0.8);
    }
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  return new THREE.BufferAttribute(col, 3);
}
const geoSmooth = buildTerrain(false), geoDisp = buildTerrain(true);
geoSmooth.setAttribute('color', colorize(geoSmooth, false));
const colFlatDisp = colorize(geoDisp, false), colProcDisp = colorize(geoDisp, true);
const detailTex = noiseTex(256, [[150, 150, 150], [190, 190, 190], [225, 225, 225], [255, 255, 255]], 8, 90, 3);
const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true });
const terrain = new THREE.Mesh(geoSmooth, terrainMat); terrain.receiveShadow = true; terrain.castShadow = true; scene.add(terrain);

// ---------- tebing + air terjun ----------
const rockTex = noiseTex(512, [[70, 68, 66], [92, 89, 86], [112, 108, 104], [134, 130, 125], [160, 156, 150]], 14, 2, 7);
function pillar(x, z, sx, sy, sz, seed, detail) {
  const g = new THREE.CylinderGeometry(0.85, 1.1, 2, detail ? 40 : 7, detail ? 60 : 2), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const a = Math.atan2(v.z, v.x), r = Math.hypot(v.x, v.z);
    const d = detail ? 1 + 0.18 * fbm(Math.cos(a) * 2 + seed, v.y * 1.6 + Math.sin(a) * 2, 5) + 0.07 * ridged(a * 3 + seed, v.y * 5, 3) : 1;
    p.setXYZ(i, v.x * d * sx, v.y * sy, v.z * d * sz);
  }
  g.computeVertexNormals();
  const n = g.attributes.normal, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const top = sstep(0.55, 0.85, n.getY(i)) * sstep(sy * 0.3, sy * 0.7, p.getY(i)), m = detail ? top : 0;
    col[i * 3] = mix(1, 0.42, m); col[i * 3 + 1] = mix(1, 0.62, m); col[i * 3 + 2] = mix(1, 0.3, m);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(g); mesh.position.set(x, sy * 0.92, z); mesh.castShadow = mesh.receiveShadow = true; return mesh;
}
const cliffFlatMat = new THREE.MeshStandardMaterial({ color: 0xd9dde3, roughness: 0.9, flatShading: true });
const cliffMat = new THREE.MeshStandardMaterial({ map: rockTex, vertexColors: true, roughness: 0.92 });
const cliffLo = new THREE.Group(), cliffHi = new THREE.Group();
for (const [x, z, s] of [[8.5, -48, 1], [22.5, -49, 7]]) { cliffLo.add(pillar(x, z, 6, 15, 6.5, s, false)); cliffHi.add(pillar(x, z, 6, 15, 6.5, s, true)); }
cliffLo.children.forEach(m => m.material = cliffFlatMat); cliffHi.children.forEach(m => m.material = cliffMat);
scene.add(cliffLo, cliffHi);

const fallFlatMat = new THREE.MeshBasicMaterial({ color: 0x7fb6e6 });
const fallTex = canvasTex(256, (g, s) => {
  g.fillStyle = '#9fc4dd'; g.fillRect(0, 0, s, s); const r = rng(5);
  for (let i = 0; i < 260; i++) { const x = r() * s, w = 1 + r() * 5, a = 0.25 + r() * 0.7; g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(x, r() * s, w, s * (0.2 + r() * 0.8)); }
});
fallTex.repeat.set(1, 1);
const fallMat = new THREE.MeshStandardMaterial({ map: fallTex, transparent: true, opacity: 0.93, roughness: 0.3, emissive: 0x334455 });
const fall = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 29, 1, 1), fallFlatMat); fall.position.set(15.5, 13.5, -44); scene.add(fall);
const foamTex = canvasTex(128, (g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, s, s); });
const foam = new THREE.Group();
for (let i = 0; i < 10; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: foamTex, transparent: true, opacity: 0.55, depthWrite: false })); foam.add(sp); }
scene.add(foam);

// ---------- air danau: 3 versi ----------
const waterGeo = new THREE.PlaneGeometry(220, 160);
const waterFlat = new THREE.Mesh(waterGeo, new THREE.MeshStandardMaterial({ color: 0x2f7fd0, roughness: 0.6 }));
const mirror = new Reflector(waterGeo, { textureWidth: W / 2, textureHeight: H_ / 2, color: 0xa8b8c8, clipBias: 0.003 });
const normTex = canvasTex(256, (g, s) => {
  const img = g.createImageData(s, s), f = (x, y) => fbm(x / s * 8, y / s * 8, 4);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const dx = f(x + 1, y) - f(x - 1, y), dy = f(x, y + 1) - f(x, y - 1), i = (y * s + x) * 4;
    img.data[i] = 128 + dx * 600; img.data[i + 1] = 128 + dy * 600; img.data[i + 2] = 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
});
normTex.colorSpace = THREE.NoColorSpace;
const water = new Water(waterGeo, { textureWidth: W / 2, textureHeight: H_ / 2, waterNormals: normTex, sunDirection: new THREE.Vector3(), sunColor: 0xffffff, waterColor: 0x0e3440, distortionScale: 0.7, fog: true });
for (const m of [waterFlat, mirror, water]) { m.rotation.x = -Math.PI / 2; m.position.set(0, 0, -14); scene.add(m); }
waterFlat.receiveShadow = true;

// ---------- pohon (cone low-poly vs kartu alpha-cut) ----------
const needleTex = canvasTex(256, (g, s) => {
  const r = rng(11); g.clearRect(0, 0, s, s); g.fillStyle = '#4a3420'; g.fillRect(s / 2 - 3, s * 0.15, 6, s * 0.85);
  for (let row = 0; row < 26; row++) {
    const y = s * (0.06 + row * 0.034), half = s * 0.46 * (0.12 + row / 26);
    for (let k = 0; k < 60; k++) {
      const side = r() < 0.5 ? -1 : 1, len = half * (0.4 + r() * 0.6), x0 = s / 2;
      const sh = 0.75 + r() * 0.5; g.strokeStyle = `rgb(${32 * sh | 0},${78 * sh | 0},${38 * sh | 0})`; g.lineWidth = 1.2 + r() * 1.5;
      g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + side * len, y + len * (0.25 + r() * 0.3)); g.stroke();
    }
  }
});
needleTex.repeat.set(1, 1); needleTex.wrapS = needleTex.wrapT = THREE.ClampToEdgeWrapping;
function cardTreeGeo() {
  const parts = [];
  for (let i = 0; i < 3; i++) { const p = new THREE.PlaneGeometry(1, 1); p.translate(0, 0.5, 0); p.rotateY(i * Math.PI / 3); parts.push(p); }
  return mergeGeos(parts);
}
function mergeGeos(list) {
  const pos = [], nor = [], uv = [], idx = []; let off = 0;
  for (const g of list) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); idx.push(...Array.from(g.index.array, i => i + off)); off += g.attributes.position.count; }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); m.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); m.setIndex(idx); return m;
}
const coneGeo = new THREE.ConeGeometry(0.32, 1, 7); coneGeo.translate(0, 0.5, 0);
const coneMat = new THREE.MeshStandardMaterial({ color: 0x1f6b2a, flatShading: true, roughness: 0.9 });
const cardMat = new THREE.MeshStandardMaterial({ map: needleTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.85 });

function scatterTrees(count, seed) {
  const r = rng(seed), out = [];
  for (let tries = 0; out.length < count && tries < count * 60; tries++) {
    const x = -170 + r() * 340, z = -170 + r() * 195, h = height(x, z, true);
    if (h < 1.5 || h > 30 || lakeD(x, z) < 1.45 || z > 18) continue;
    if (Math.hypot(x - 15, z + 48) < 20 || Math.hypot(x + 40, z - 16) < 12) continue;
    const s = 7 + r() * 9; out.push([x, h - 0.5, z, s, r() * 6.28]);
  }
  return out;
}
const treePts = scatterTrees(3200, 21);
function treeMesh(geo, mat, pts, wScale) {
  const m = new THREE.InstancedMesh(geo, mat, pts.length), o = new THREE.Object3D();
  pts.forEach(([x, y, z, s, ry], i) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(s * wScale, s, s * wScale); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.castShadow = m.receiveShadow = true; return m;
}
const FEW = 260;
const treesConeFew = treeMesh(coneGeo, coneMat, treePts.slice(0, FEW), 1);
const treesCardFew = treeMesh(cardTreeGeo(), cardMat, treePts.slice(0, FEW), 0.62);
const treesCardMany = treeMesh(cardTreeGeo(), cardMat, treePts, 0.62);
scene.add(treesConeFew, treesCardFew, treesCardMany);

// ---------- rumput & bunga (instancing) ----------
const grassTex = canvasTex(128, (g, s) => {
  const r = rng(3); g.clearRect(0, 0, s, s);
  for (let i = 0; i < 40; i++) { const x = s * (0.1 + r() * 0.8), bend = (r() - 0.5) * 30, sh = 0.7 + r() * 0.6; g.strokeStyle = `rgb(${70 * sh | 0},${125 * sh | 0},${45 * sh | 0})`; g.lineWidth = 2 + r() * 2; g.beginPath(); g.moveTo(x, s); g.quadraticCurveTo(x + bend * 0.5, s * 0.5, x + bend, s * (0.05 + r() * 0.4)); g.stroke(); }
  for (let i = 0; i < 3; i++) { const x = s * (0.2 + r() * 0.6), y = s * (0.3 + r() * 0.4); g.fillStyle = '#ffffff'; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + Math.cos(k) * 4, y + Math.sin(k) * 4, 2.5, 0, 7); g.fill(); } g.fillStyle = '#f2c230'; g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); }
});
grassTex.wrapS = grassTex.wrapT = THREE.ClampToEdgeWrapping; grassTex.repeat.set(1, 1);
const lupineTex = canvasTex(128, (g, s) => {
  const r = rng(9); g.clearRect(0, 0, s, s); g.fillStyle = '#3d6b2a'; g.fillRect(s / 2 - 2, s * 0.3, 4, s * 0.7);
  for (let i = 0; i < 70; i++) { const t = r(), y = s * (0.05 + t * 0.55), w = s * 0.16 * (0.4 + t), x = s / 2 + (r() - 0.5) * w * 2; const l = 0.75 + r() * 0.4; g.fillStyle = `rgb(${120 * l | 0},${80 * l | 0},${200 * l | 0})`; g.beginPath(); g.ellipse(x, y, 4, 3, 0, 0, 7); g.fill(); }
});
lupineTex.wrapS = lupineTex.wrapT = THREE.ClampToEdgeWrapping; lupineTex.repeat.set(1, 1);
const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 });
const lupineMat = new THREE.MeshStandardMaterial({ map: lupineTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 });
function scatterGround(count, seed, area, s0, s1) {
  const r = rng(seed), out = [];
  for (let t = 0; out.length < count && t < count * 20; t++) {
    const x = area[0] + r() * (area[1] - area[0]), z = area[2] + r() * (area[3] - area[2]), h = height(x, z, true);
    if (lakeD(x, z) < 1.25 || h < 0.2) continue; out.push([x, h - 0.1, z, s0 + r() * (s1 - s0), r() * 6.28]);
  }
  return out;
}
const grassPts = scatterGround(30000, 4, [-55, 55, 22, 88], 0.4, 0.8);
const lupinePts = [...scatterGround(700, 6, [2, 26, 34, 62], 0.8, 1.5), ...scatterGround(200, 8, [-52, -28, 8, 30], 0.7, 1.3)];
const grass = treeMesh(cardTreeGeo(), grassMat, grassPts, 1.4); grass.castShadow = false;
const lupines = treeMesh(cardTreeGeo(), lupineMat, lupinePts, 0.55);
scene.add(grass, lupines);

// ---------- kabin + dermaga + lampu ----------
const cabin = new THREE.Group();
const logTex = canvasTex(256, (g, s) => { for (let i = 0; i < 16; i++) { const l = 0.8 + hash(i, 2) * 0.4; g.fillStyle = `rgb(${92 * l | 0},${58 * l | 0},${34 * l | 0})`; g.fillRect(0, i * s / 16, s, s / 16 - 2); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, (i + 1) * s / 16 - 2, s, 2); } }, 1);
const wallMat = new THREE.MeshStandardMaterial({ map: logTex, roughness: 0.9 });
const roofMat = new THREE.MeshStandardMaterial({ color: 0x3a2a22, roughness: 0.8, flatShading: true });
const walls = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 7), wallMat); walls.position.y = 2.5;
const roofShape = new THREE.Shape(); roofShape.moveTo(-6, 0); roofShape.lineTo(0, 4); roofShape.lineTo(6, 0); roofShape.lineTo(-6, 0);
const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(roofShape, { depth: 8.4, bevelEnabled: false }), roofMat); roof.position.set(0, 5, -4.2);
const winMat = new THREE.MeshStandardMaterial({ color: 0x9fb4c8, roughness: 0.3, emissive: 0x000000 });
for (const x of [-2.6, 2.6]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.5), winMat); w.position.set(x, 2.8, 3.52); cabin.add(w); }
const door = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.8), new THREE.MeshStandardMaterial({ color: 0x2a1a10 })); door.position.set(0, 1.4, 3.52);
cabin.add(walls, roof, door); cabin.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
cabin.position.set(-40, height(-40, 16, true), 16); cabin.rotation.y = 0.6; scene.add(cabin);

const wood = new THREE.MeshStandardMaterial({ color: 0x6b4a30, roughness: 0.9 });
const dock = new THREE.Group();
const deck = new THREE.Mesh(new THREE.BoxGeometry(18, 0.35, 2.6), wood); deck.position.set(0, 0.9, 0); dock.add(deck);
const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff1c9, emissive: 0x000000 });
const lampLights = [];
for (const x of [-8.5, -2, 4.5, 8.5]) {
  for (const zz of [-1.2, 1.2]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3, 6), wood); post.position.set(x, 0.3, zz); dock.add(post); }
  const lp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), lampMat); lp.position.set(x, 2.2, 1.2); dock.add(lp);
  const pl = new THREE.PointLight(0xffb560, 0, 14, 2); pl.position.set(x, 2.3, 1.2); dock.add(pl); lampLights.push(pl);
}
dock.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
dock.position.set(-26, 0, 6); dock.rotation.y = 0.35; scene.add(dock);
const cabinLight = new THREE.PointLight(0xffa850, 0, 22, 2); cabinLight.position.set(0, 2.8, 5); cabin.add(cabinLight);

// ---------- kabut, bintang, kunang-kunang ----------
const mistTex = canvasTex(256, (g, s) => { const img = g.createImageData(s, s); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const i = (y * s + x) * 4, n = (fbm(x / s * 4, y / s * 2, 4) + 1) / 2, fall = Math.sin(Math.PI * y / s); img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = 255 * n * fall * 0.9; } g.putImageData(img, 0, 0); });
mistTex.wrapT = THREE.ClampToEdgeWrapping;
const mist = new THREE.Group();
for (let i = 0; i < 7; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(220, 5), new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, opacity: 0.22, depthWrite: false, color: 0xffe2c0 }));
  m.position.set(0, 1.2 + (i % 3) * 0.8, 10 - i * 9); mist.add(m);
}
scene.add(mist);
const starGeo = new THREE.BufferGeometry(), sp = [], sr = rng(31);
for (let i = 0; i < 1600; i++) { const th = sr() * 6.28, ph = sr() * 1.2; sp.push(Math.cos(th) * Math.sin(ph) * 1500, Math.cos(ph) * 1500, Math.sin(th) * Math.sin(ph) * 1500 - 300); }
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false })); scene.add(stars);
const flyGeo = new THREE.BufferGeometry(), fr = rng(41), flyBase = [];
for (let i = 0; i < 140; i++) flyBase.push(-55 + fr() * 90, 0.8 + fr() * 4, -10 + fr() * 60, fr() * 6.28);
flyGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(140 * 3), 3));
const flies = new THREE.Points(flyGeo, new THREE.PointsMaterial({ color: 0xffd36b, size: 3.5, sizeAttenuation: false, transparent: true, opacity: 0 })); scene.add(flies);

// ---------- konfigurasi per langkah ----------
const LIGHT = {
  day: { sunEl: 34, sunAz: 50, sun: 0xffffff, sunI: 2.4, hemiI: 1.1, hemiSky: 0xcfe6ff, sky: 'flat', fog: null, mist: 0, emis: 0, stars: 0, exposure: 1 },
  golden: { sunEl: 7, sunAz: 60, sun: 0xffb36b, sunI: 2.2, hemiI: 0.85, hemiSky: 0xffd3a8, sky: 'sky', fog: [0xd8a878, 0.0038], mist: 1, emis: 0, stars: 0, exposure: 0.95 },
  dusk: { sunEl: 4, sunAz: 62, sun: 0xff9a5a, sunI: 1.8, hemiI: 0.9, hemiSky: 0xc8a8c0, sky: 'sky', fog: [0x8a7fa8, 0.0032], mist: 0.7, emis: 1, stars: 0.15, exposure: 1.0 },
  night: { sunEl: -4, sunAz: 62, sun: 0x8fa8ff, sunI: 0.5, hemiI: 0.4, hemiSky: 0x4a5a98, sky: 'sky', fog: [0x1e2548, 0.003], mist: 0.5, emis: 1, stars: 1, exposure: 1.0 },
};
const flatSkyTop = new THREE.Color(0x3d8fe0);
function setStep(n) { // n = jumlah teknik yang aktif (0..10)
  terrain.geometry = n >= 1 ? geoDisp : geoSmooth;
  if (n >= 1) geoDisp.setAttribute('color', n >= 2 ? colProcDisp : colFlatDisp);
  terrainMat.flatShading = n < 1; terrainMat.map = n >= 2 ? detailTex : null; terrainMat.needsUpdate = true;
  cliffLo.visible = n < 2; cliffHi.visible = n >= 2;
  treesConeFew.visible = n < 3; treesCardFew.visible = n === 3; treesCardMany.visible = n >= 4;
  grass.visible = lupines.visible = n >= 4;
  sun.castShadow = n >= 5;
  const sss = n >= 6; // subsurface scattering palsu: cahaya tembus daun/bunga
  lupineMat.emissive.set(sss ? 0x3a1c66 : 0x000000); grassMat.emissive.set(sss ? 0x14300a : 0); cardMat.emissive.set(sss ? 0x0a2208 : 0);
  waterFlat.visible = n < 7; mirror.visible = n === 7; water.visible = n >= 8;
  fall.material = n >= 8 ? fallMat : fallFlatMat; foam.visible = n >= 8;
  renderer.toneMapping = n >= 9 ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
}
function setLight(L, emisMix = L.emis) {
  const el = THREE.MathUtils.degToRad(L.sunEl), az = THREE.MathUtils.degToRad(L.sunAz);
  const dir = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), -Math.cos(el) * Math.cos(az));
  sun.position.copy(dir).multiplyScalar(200).add(sun.target.position);
  sun.color.set(L.sun); sun.intensity = Math.max(0, L.sunI); hemi.intensity = L.hemiI; hemi.color.set(L.hemiSky);
  skyU.sunPosition.value.copy(dir); water.material.uniforms.sunDirection.value.copy(dir.clone().normalize());
  water.material.uniforms.sunColor.value.set(L.sun);
  sky.visible = L.sky === 'sky'; scene.background = L.sky === 'sky' ? null : flatSkyTop;
  scene.fog = L.fog ? new THREE.FogExp2(L.fog[0], L.fog[1]) : null;
  mist.visible = L.mist > 0; mist.children.forEach(m => { m.material.opacity = 0.11 * L.mist; m.material.color.set(L.fog ? L.fog[0] : 0xffffff).lerp(new THREE.Color(0xffffff), 0.4); });
  winMat.emissive.set(0xffa040).multiplyScalar(emisMix * 3.2); lampMat.emissive.set(0xffc070).multiplyScalar(emisMix * 4);
  cabinLight.intensity = emisMix * 60; lampLights.forEach(l => l.intensity = emisMix * 25);
  stars.material.opacity = L.stars; flies.material.opacity = L.stars;
  renderer.toneMappingExposure = L.exposure;
}
const lerpL = (a, b, k) => { const o = {}; for (const key in a) o[key] = typeof a[key] === 'number' && !['sun', 'hemiSky'].includes(key) ? mix(a[key], b[key], k) : (k < 0.5 ? a : b)[key]; o.fog = b.fog && a.fog ? [new THREE.Color(a.fog[0]).lerp(new THREE.Color(b.fog[0]), k).getHex(), mix(a.fog[1], b.fog[1], k)] : (k < 0.5 ? a : b).fog; o.sun = new THREE.Color(a.sun).lerp(new THREE.Color(b.sun), k).getHex(); o.hemiSky = new THREE.Color(a.hemiSky).lerp(new THREE.Color(b.hemiSky), k).getHex(); return o; };

// ---------- frame(t) ----------
const ease = k => k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
const v3 = a => new THREE.Vector3(...a);
let lastSeg = null;
window.frame = (t) => {
  const seg = TIMELINE.find(s => t >= s.start && t < s.start + s.dur) || TIMELINE[TIMELINE.length - 1];
  const k = Math.min(1, Math.max(0, (t - seg.start) / seg.dur)), e = ease(k);
  if (seg !== lastSeg) { setStep(seg.step); lastSeg = seg; }
  const L = seg.lightTo ? lerpL(LIGHT[seg.light], LIGHT[seg.lightTo], sstep(0.1, 0.9, k)) : LIGHT[seg.light];
  setLight(L);
  camera.position.copy(v3(seg.cam[0]).lerp(v3(seg.cam[1]), e));
  camera.lookAt(v3(seg.look[0]).lerp(v3(seg.look[1]), e));
  // animasi berbasis waktu
  water.material.uniforms.time.value = t * 0.6;
  fallTex.offset.y = t * 1.4;
  foam.children.forEach((s, i) => { const p = (t * 0.35 + i / 10) % 1; s.position.set(15.5 + Math.sin(i * 2.1) * 3.5, 0.6 + p * 3, -42.5 + Math.cos(i) * 1.2); s.scale.setScalar(3 + p * 6); s.material.opacity = 0.55 * (1 - p); });
  mist.children.forEach((m, i) => { m.position.x = Math.sin(t * 0.1 + i) * 6; m.lookAt(camera.position.x, m.position.y, camera.position.z); });
  const fp = flyGeo.attributes.position;
  for (let i = 0; i < 140; i++) { const b = i * 4; fp.setXYZ(i, flyBase[b] + Math.sin(t * 0.7 + flyBase[b + 3]) * 1.5, flyBase[b + 1] + Math.sin(t * 1.3 + flyBase[b + 3] * 2) * 0.6, flyBase[b + 2] + Math.cos(t * 0.6 + flyBase[b + 3]) * 1.5); }
  fp.needsUpdate = true;
  skyU.time && (skyU.time.value = t);
  if (seg.step >= 10) composer.render(); else renderer.render(scene, camera);
  window.ui(t, seg, k);
  return true;
};
// debug: lihat adegan dari sudut bebas
window.debugView = (step, light, cam, look) => { lastSeg = null; setStep(step); setLight(LIGHT[light]); camera.position.set(...cam); camera.lookAt(...look); (step >= 10 ? composer : renderer).render(scene, camera); window.ui(0, { kind: 'none', start: 0 }, 0); };
window.ready = true;
export { STEPS };
