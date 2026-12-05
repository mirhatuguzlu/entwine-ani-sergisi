import * as THREE from './vendor/three.module.min.js';

const MEM = [
  { tr: ['Sahilde ilk gün', 'Haziran 2024 · Çeşme', 'Rüzgar saçımızı götürdü, dondurmalar eridi. Eve dönmek istemedik.'],
    en: ['First day at the beach', 'June 2024 · Cesme', 'The wind took our hair, the ice cream melted. Nobody wanted to go home.'] },
  { tr: ['Anneannemin mutfağı', 'Aralık 2023 · İzmir', 'Mantı katlama günü. Herkesin katladığı farklı, hepsi aynı lezzette.'],
    en: ["Grandma's kitchen", 'December 2023 · Izmir', "Dumpling-folding day. Everyone's look different, all taste the same."] },
  { tr: ['Gece yarısı yürüyüşü', 'Eylül 2024 · Kadıköy', 'Konuşacak bir şey kalmayınca bile yürümeye devam ettik.'],
    en: ['Midnight walk', 'September 2024 · Kadikoy', 'We kept walking even when there was nothing left to say.'] },
  { tr: ['Piknik', 'Mayıs 2024 · Belgrad Ormanı', 'Battaniye küçük geldi, ama kimse şikayet etmedi.'],
    en: ['Picnic', 'May 2024 · Belgrad Forest', 'The blanket was too small and nobody complained.'] },
  { tr: ['Gün batımı', 'Ağustos 2023 · Assos', 'Güneş denize değdiği an herkes sustu.'],
    en: ['Sunset', 'August 2023 · Assos', 'The moment the sun touched the sea, everyone went quiet.'] },
  { tr: ['Mezuniyet', 'Haziran 2022 · Ankara', 'Kep havada, kameralar yanlış yöne. En güzel kare bu oldu.'],
    en: ['Graduation', 'June 2022 · Ankara', 'Caps in the air, cameras pointing the wrong way. Best shot of the day.'] },
];

const TEXT = {
  tr: { title: 'Anıların, birlikte kurduğun bir sergi.', sub: 'Koridorda yürü, bir tabloya dokun. Sıra sende: kendi fotoğrafını as.',
    soon: "Yakında Google Play'de", lang: 'EN', hint: 'Sürükle: yürü · Dokun: anıyı aç', add: 'Kendi fotoğrafını as',
    local: 'Fotoğraf cihazından çıkmaz.', privacy: 'Gizlilik', terms: 'Şartlar', del: 'Hesap silme', close: 'Kapat', mine: ['Senin anın', 'Şimdi', 'Bu tablo sadece senin tarayıcında. Uygulamada sevdiklerinle birlikte kurarsın.'] },
  en: { title: 'Your memories, an exhibition you build together.', sub: 'Walk the corridor, tap a painting. Your turn: hang your own photo.',
    soon: 'Coming soon to Google Play', lang: 'TR', hint: 'Drag to walk · Tap to open a memory', add: 'Hang your own photo',
    local: 'Your photo never leaves your device.', privacy: 'Privacy', terms: 'Terms', del: 'Delete account', close: 'Close', mine: ['Your memory', 'Now', 'This painting lives only in your browser. In the app you build it with the people you love.'] },
};

let lang = 'en';
try { lang = localStorage.getItem('lang') || ''; } catch { /* private mode */ }
if (!TEXT[lang]) lang = (navigator.language || '').toLowerCase().startsWith('tr') ? 'tr' : 'en';
let onLang = () => {};
function setLang(l) {
  lang = l;
  document.documentElement.lang = l;
  document.querySelectorAll('[data-i18n]').forEach((e) => { e.textContent = TEXT[l][e.dataset.i18n]; });
  document.getElementById('close').setAttribute('aria-label', TEXT[l].close);
  try { localStorage.setItem('lang', l); } catch { /* private mode */ }
  onLang();
}
setLang(lang);
document.getElementById('lang').addEventListener('click', () => setLang(lang === 'tr' ? 'en' : 'tr'));

// Same gallery as the app: a curved corridor, prints on the outer wall and the column.
const R = 18, RIN = 12.2, H = 6.2, PW = 1.36, PH = 1.83, PY = 1.95, EYE = 1.9;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('scene'), antialias: true });
} catch { /* no WebGL: the cream page and text stay */ }

function gradientTex(stops) {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  stops.forEach(([o, col]) => gr.addColorStop(o, col));
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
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
const TW = 272, TH = 366;
function photoTex(i) {
  const [sky, sun, hill] = PALETTES[i % PALETTES.length];
  const c = document.createElement('canvas');
  c.width = TW; c.height = TH;
  const g = c.getContext('2d');
  g.fillStyle = sky; g.fillRect(0, 0, TW, TH);
  g.fillStyle = sun; g.beginPath(); g.arc(TW * (0.3 + 0.4 * ((i * 37) % 10) / 10), TH * 0.34, 38, 0, 7); g.fill();
  g.fillStyle = hill;
  g.beginPath(); g.moveTo(0, TH * 0.72); g.quadraticCurveTo(TW * 0.35, TH * 0.55, TW * 0.7, TH * 0.74);
  g.quadraticCurveTo(TW * 0.9, TH * 0.8, TW, TH * 0.68); g.lineTo(TW, TH); g.lineTo(0, TH); g.fill();
  g.fillStyle = 'rgba(58,53,80,.18)';
  g.beginPath(); g.moveTo(0, TH * 0.84); g.quadraticCurveTo(TW * 0.5, TH * 0.7, TW, TH * 0.88); g.lineTo(TW, TH); g.lineTo(0, TH); g.fill();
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
  scene.add(
    new THREE.Mesh(new THREE.RingGeometry(RIN, R + 0.05, 160, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xF3E1C3 })),
    new THREE.Mesh(new THREE.RingGeometry(RIN, R + 0.05, 160, 1).rotateX(Math.PI / 2).translate(0, H, 0), new THREE.MeshBasicMaterial({ color: 0xFAF1E0 })),
  );

  const frameMat = new THREE.MeshBasicMaterial({ color: 0xD3AA72 });
  const matMat = new THREE.MeshBasicMaterial({ color: 0xF6EAD8 });
  const haloMat = new THREE.MeshBasicMaterial({ map: haloTex(), transparent: true, depthWrite: false });
  const geo = { frame: new THREE.PlaneGeometry(PW + 0.16, PH + 0.16), mat: new THREE.PlaneGeometry(PW + 0.05, PH + 0.05),
    photo: new THREE.PlaneGeometry(PW - 0.1, PH - 0.1), halo: new THREE.PlaneGeometry(PW * 2.2, PH * 1.8) };

  const prints = [];
  function hang(angle, r, outward, i) {
    const g = new THREE.Group();
    g.position.set(r * Math.cos(angle), PY, r * Math.sin(angle));
    // Face the walker: toward the centre on the outer wall, away from it on the column.
    g.rotation.y = outward ? Math.atan2(-Math.cos(angle), -Math.sin(angle)) : Math.atan2(Math.cos(angle), Math.sin(angle));
    const layer = (m, geometry, z) => { const p = new THREE.Mesh(geometry, m); p.position.z = z; g.add(p); return p; };
    layer(haloMat, geo.halo, 0.002);
    layer(frameMat, geo.frame, 0.01);
    layer(matMat, geo.mat, 0.02);
    const mat = new THREE.MeshBasicMaterial({ map: photoTex(i) });
    const photo = layer(mat, geo.photo, 0.03);
    const p = { g, photo, mat, angle, outward, i, mine: false, normal: new THREE.Vector3(outward ? -Math.cos(angle) : Math.cos(angle), 0, outward ? -Math.sin(angle) : Math.sin(angle)) };
    photo.userData.print = p;
    prints.push(p);
    scene.add(g);
  }
  const N = 36, STEP = (Math.PI * 2) / N;
  for (let i = 0; i < N; i++) {
    hang(i * STEP, R - 0.02, true, i);
    if (i % 2) hang(i * STEP + STEP / 2, RIN + 0.02, false, i + 3);
  }

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Narrow screens look further across so the outer wall stays in view.
    camera.fov = w < h ? 70 : 56;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  // Card with the focused memory.
  const card = document.getElementById('card');
  const fill = () => {
    if (!focus) return;
    const [t, m, n] = focus.mine ? TEXT[lang].mine : MEM[focus.i % MEM.length][lang];
    card.querySelector('h2').textContent = t;
    card.querySelector('.meta').textContent = m;
    card.querySelector('.note').textContent = n;
  };
  onLang = fill;

  let th = 0, drag = null, vel = 0, yaw = 1, focus = null;
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const tmp = new THREE.Vector3();

  function open(p) {
    focus = p;
    th = p.angle - 0.14;
    card.hidden = false;
    document.body.classList.add('focused');
    fill();
  }
  function close() {
    focus = null;
    card.hidden = true;
    document.body.classList.remove('focused');
  }
  document.getElementById('close').addEventListener('click', close);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, th, moved: false }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (Math.abs(e.clientX - drag.x) > 6) drag.moved = true;
    if (focus || !drag.moved) return;
    const next = drag.th - (e.clientX - drag.x) * 0.0022;
    vel = next - th; th = next;
  });
  cv.addEventListener('pointerup', (e) => {
    const d = drag; drag = null;
    if (!d || d.moved) { if (d && focus && Math.abs(e.clientX - d.x) > 40) close(); return; }
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(prints.map((p) => p.photo), false)[0];
    if (hit) open(hit.object.userData.print); else if (focus) close();
  });
  cv.addEventListener('pointercancel', () => { drag = null; });

  // Own photo: cover-cropped onto the print just ahead of the walker, never uploaded.
  const file = document.getElementById('file');
  document.getElementById('add').addEventListener('click', () => file.click());
  file.addEventListener('change', async () => {
    const f = file.files[0];
    file.value = '';
    if (!f || !f.type.startsWith('image/')) return;
    let bmp;
    try { bmp = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch { return; }
    const c = document.createElement('canvas');
    c.width = TW; c.height = TH;
    const s = Math.max(TW / bmp.width, TH / bmp.height);
    c.getContext('2d').drawImage(bmp, (TW - bmp.width * s) / 2, (TH - bmp.height * s) / 2, bmp.width * s, bmp.height * s);
    bmp.close();
    const target = prints.filter((p) => p.outward && !p.mine)
      .sort((a, b) => Math.abs(a.angle - (th + 0.2)) - Math.abs(b.angle - (th + 0.2)))[0] || prints[0];
    target.mat.map.dispose();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    target.mat.map = t;
    target.mat.needsUpdate = true;
    target.mine = true;
    open(target);
  });

  const r = (R + RIN) / 2;
  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    const k = 1 - Math.exp(-dt * 4);
    if (!focus) {
      if (!drag) { th += vel; vel *= 0.92; if (!reduced) th += dt * 0.035; }
      yaw += ((drag ? 0 : 1) - yaw) * 0.05;
      camPos.set(r * Math.cos(th), EYE, r * Math.sin(th));
      // Ahead along the tangent, leaning a little toward the outer wall.
      camLook.set(camPos.x + (-Math.sin(th) + 0.25 * yaw * Math.cos(th)) * 6, EYE - 0.1,
        camPos.z + (Math.cos(th) + 0.25 * yaw * Math.sin(th)) * 6);
    } else {
      tmp.copy(focus.g.position).addScaledVector(focus.normal, camera.aspect < 1 ? 3.6 : 2.7);
      camPos.set(tmp.x, PY, tmp.z);
      // Aim a little below the print so it sits above the card.
      camLook.copy(focus.g.position).y -= 0.55;
    }
    // Glide: the camera eases toward its pose, so focusing and leaving are smooth.
    camera.position.lerp(camPos, camera.position.lengthSq() === 0 ? 1 : k);
    tmp.copy(camera.position).add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(6));
    tmp.lerp(camLook, k);
    camera.lookAt(tmp);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (renderer) start();
