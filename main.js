import * as THREE from './vendor/three.module.min.js';

const TEXT = {
  tr: {
    title: 'Anıların, birlikte kurduğun bir sergi.',
    sub: 'Fotoğraf ve videoları tablolara as, sevdiklerini davet et, koridorda birlikte gez.',
    soon: "Yakında Google Play'de",
    lang: 'EN',
  },
  en: {
    title: 'Your memories, an exhibition you build together.',
    sub: 'Hang photos and videos as paintings, invite the people you love, walk the corridor together.',
    soon: 'Coming soon to Google Play',
    lang: 'TR',
  },
};

function setLang(l) {
  document.documentElement.lang = l;
  document.querySelectorAll('[data-i18n]').forEach((e) => { e.textContent = TEXT[l][e.dataset.i18n]; });
  document.getElementById('lang').textContent = TEXT[l].lang;
  try { localStorage.setItem('lang', l); } catch { /* private mode */ }
}
let lang = 'en';
try { lang = localStorage.getItem('lang') || ''; } catch { /* private mode */ }
if (!TEXT[lang]) lang = (navigator.language || '').toLowerCase().startsWith('tr') ? 'tr' : 'en';
setLang(lang);
document.getElementById('lang').addEventListener('click', () => setLang(document.documentElement.lang === 'tr' ? 'en' : 'tr'));

// Same gallery as the app: a curved corridor, prints on the outer wall and the column.
const R = 18, RIN = 12.2, H = 6.2, PW = 1.36, PH = 1.83, PY = 1.95, EYE = 1.9;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('scene'), antialias: true });
} catch {
  renderer = null; // no WebGL: the cream page and text stay, which is enough.
}

function gradientTex(stops, w = 4, h = 256) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, h);
  stops.forEach(([o, col]) => gr.addColorStop(o, col));
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Stand-in "photos": soft landscapes, until real ones are supplied.
const PALETTES = [
  ['#F7D2D1', '#FBE46D', '#E8A8A6'], ['#BFD9EA', '#FDF1C8', '#7FA9C9'],
  ['#D9C7EE', '#F7D2D1', '#9C86C4'], ['#CFE8D4', '#FBE46D', '#7DB38A'],
  ['#F9D9B8', '#FFF3D6', '#D98F5C'], ['#C9D7F2', '#F3E0F0', '#7E92C9'],
];
function photoTex(i) {
  const [sky, sun, hill] = PALETTES[i % PALETTES.length];
  const w = 272, h = 366;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = sun; g.beginPath(); g.arc(w * (0.3 + 0.4 * ((i * 37) % 10) / 10), h * 0.34, 38, 0, 7); g.fill();
  g.fillStyle = hill;
  g.beginPath(); g.moveTo(0, h * 0.72); g.quadraticCurveTo(w * 0.35, h * 0.55, w * 0.7, h * 0.74);
  g.quadraticCurveTo(w * 0.9, h * 0.8, w, h * 0.68); g.lineTo(w, h); g.lineTo(0, h); g.fill();
  g.fillStyle = 'rgba(58,53,80,.18)';
  g.beginPath(); g.moveTo(0, h * 0.84); g.quadraticCurveTo(w * 0.5, h * 0.7, w, h * 0.88); g.lineTo(w, h); g.lineTo(0, h); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function haloTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 8, 64, 64, 64);
  gr.addColorStop(0, 'rgba(58,53,80,.22)'); gr.addColorStop(1, 'rgba(58,53,80,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function start() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xFFF9EC);
  scene.fog = new THREE.Fog(0xFFF9EC, 8, 40);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 100);

  const surf = (geo, tex, side) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side }));
  const wallTex = gradientTex([[0, '#F5EBD8'], [0.2, '#FBF3E3'], [0.6, '#FBF3E3'], [0.86, '#F8EDD9'], [1, '#EFDFC4']]);
  const colTex = gradientTex([[0, '#F7EEDD'], [0.3, '#FFFAF0'], [0.8, '#FDF5E6'], [1, '#F1E1C6']]);
  scene.add(surf(new THREE.CylinderGeometry(R + 0.05, R + 0.05, H, 160, 1, true).translate(0, H / 2, 0), wallTex, THREE.BackSide));
  scene.add(surf(new THREE.CylinderGeometry(RIN, RIN, H, 160, 1, true).translate(0, H / 2, 0), colTex, THREE.FrontSide));
  const floor = new THREE.Mesh(new THREE.RingGeometry(RIN, R + 0.05, 160, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xF3E1C3 }));
  const ceil = new THREE.Mesh(new THREE.RingGeometry(RIN, R + 0.05, 160, 1).rotateX(Math.PI / 2).translate(0, H, 0), new THREE.MeshBasicMaterial({ color: 0xFAF1E0 }));
  scene.add(floor, ceil);

  const halo = haloTex();
  const frameMat = new THREE.MeshBasicMaterial({ color: 0xD3AA72 });
  const matMat = new THREE.MeshBasicMaterial({ color: 0xF6EAD8 });
  const photos = PALETTES.map((_, i) => new THREE.MeshBasicMaterial({ map: photoTex(i) }));
  const geo = { frame: new THREE.PlaneGeometry(PW + 0.16, PH + 0.16), mat: new THREE.PlaneGeometry(PW + 0.05, PH + 0.05),
    photo: new THREE.PlaneGeometry(PW - 0.1, PH - 0.1), halo: new THREE.PlaneGeometry(PW * 2.2, PH * 1.8) };
  const haloMat = new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false });

  function hang(angle, r, outward, i) {
    const g = new THREE.Group();
    g.position.set(r * Math.cos(angle), PY, r * Math.sin(angle));
    // Face the walker: toward the centre on the outer wall, away from it on the column.
    g.rotation.y = outward ? Math.atan2(-Math.cos(angle), -Math.sin(angle)) : Math.atan2(Math.cos(angle), Math.sin(angle));
    const layer = (m, geometry, z) => { const p = new THREE.Mesh(geometry, m); p.position.z = z; g.add(p); };
    layer(haloMat, geo.halo, 0.002);
    layer(frameMat, geo.frame, 0.01);
    layer(matMat, geo.mat, 0.02);
    layer(photos[i % photos.length], geo.photo, 0.03);
    scene.add(g);
  }
  const N = 36, STEP = (Math.PI * 2) / N;
  for (let i = 0; i < N; i++) {
    hang(i * STEP, R - 0.02, true, i);
    if (i % 2) hang(i * STEP + STEP / 2, RIN + 0.02, false, i + 3);
  }

  let w = 0, h = 0;
  function resize() {
    w = innerWidth; h = innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Narrow screens look further across so the outer wall stays in view.
    camera.fov = w < h ? 70 : 56;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  // Walk along the ring; dragging scrubs, otherwise it drifts forward.
  let th = 0, drag = null, vel = 0, yaw = 1;
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, th }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const next = drag.th - (e.clientX - drag.x) * 0.0022;
    vel = next - th; th = next;
  });
  const end = () => { drag = null; };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);

  const r = (R + RIN) / 2;
  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (!drag) {
      th += vel; vel *= 0.92;
      if (!reduced) th += dt * 0.035;
    }
    yaw += ((drag ? 0 : 1) - yaw) * 0.05;
    camera.position.set(r * Math.cos(th), EYE, r * Math.sin(th));
    // Ahead along the tangent, leaning a little toward the outer wall.
    const fx = -Math.sin(th) + 0.25 * yaw * Math.cos(th), fz = Math.cos(th) + 0.25 * yaw * Math.sin(th);
    camera.lookAt(camera.position.x + fx * 6, EYE - 0.1, camera.position.z + fz * 6);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (renderer) start();
