// CarlHost demo sites: shared Three.js helpers (renderer that pauses off-screen and adapts its resolution,
// studio lighting, drag-to-orbit, picking, scroll progress, value noise). Imported as "kit" via the import map.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';

export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const coarse = matchMedia('(pointer: coarse)').matches;
export const small = () => innerWidth < 760;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}

/**
 * stage(canvas, opts) → { renderer, scene, camera, frame(fn), render(), size, start(), stop() }
 * The loop runs only while the canvas is on screen and the tab is visible.
 */
export function stage(canvas, o = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: o.antialias ?? true, alpha: o.alpha ?? false, powerPreference: 'high-performance' });
  const dprMax = o.dprMax ?? (coarse ? 1.6 : 1.75);
  let dpr = Math.min(devicePixelRatio || 1, dprMax);
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = o.toneMapping ?? THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = o.exposure ?? 1;
  if (o.shadows) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
  if (o.clear !== undefined) renderer.setClearColor(o.clear, o.alpha ? 0 : 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(o.fov ?? 35, 1, o.near ?? 0.1, o.far ?? 200);
  if (o.env !== false) {
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new RoomEnvironment(), o.envBlur ?? 0.04).texture;
    scene.environmentIntensity = o.envIntensity ?? 1;
    pm.dispose();
  }
  const fns = [];
  const size = { w: 1, h: 1 };
  const host = o.host || canvas.parentElement;
  function resize() {
    const r = host.getBoundingClientRect();
    size.w = Math.max(1, Math.round(r.width)); size.h = Math.max(1, Math.round(r.height));
    renderer.setSize(size.w, size.h, false);
    camera.aspect = size.w / size.h; camera.updateProjectionMatrix();
    fns.forEach((f) => f.resize && f.resize(size));
  }
  new ResizeObserver(resize).observe(host);
  resize();

  let on = false, raf = 0, last = performance.now(), visible = true, inView = true, slow = 0, fast = 0, t = 0;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    // adaptive resolution: drop when frames are slow, recover slowly
    if (dt > 1 / 42) { slow++; fast = 0; } else if (dt < 1 / 57) { fast++; slow = Math.max(0, slow - 1); }
    if (slow > 24 && dpr > 0.75) { dpr = Math.max(0.75, dpr - 0.2); renderer.setPixelRatio(dpr); renderer.setSize(size.w, size.h, false); slow = 0; }
    if (fast > 240 && dpr < Math.min(devicePixelRatio || 1, dprMax)) { dpr = Math.min(dprMax, dpr + 0.1); renderer.setPixelRatio(dpr); renderer.setSize(size.w, size.h, false); fast = 0; }
    for (const f of fns) f(dt, t);
    if (o.render) o.render(); else renderer.render(scene, camera);
  }
  function start() { if (on) return; on = true; last = performance.now(); raf = requestAnimationFrame(loop); }
  function stop() { on = false; cancelAnimationFrame(raf); }
  const sync = () => (visible && inView ? start() : stop());
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; sync(); });
  if (!o.always) new IntersectionObserver((es) => { inView = es[0].isIntersecting; sync(); }, { rootMargin: '120px' }).observe(host);
  const api = { THREE, renderer, scene, camera, size, start, stop, resize,
    frame(fn, onResize) { if (onResize) fn.resize = onResize; fns.push(fn); return api; },
    render() { renderer.render(scene, camera); },
    get time() { return t; } };
  requestAnimationFrame(sync);
  return api;
}

/** Drag to orbit (mouse and touch). Horizontal drag only by default so the page still scrolls on phones. */
export function orbit(el, o = {}) {
  const st = { yaw: o.yaw ?? 0, pitch: o.pitch ?? 0, ty: o.yaw ?? 0, tp: o.pitch ?? 0, dragging: false, moved: 0, vy: 0, zoom: o.zoom ?? 1, tz: o.zoom ?? 1 };
  const minP = o.minPitch ?? -0.35, maxP = o.maxPitch ?? 0.5, sens = o.sens ?? 0.006;
  let px = 0, py = 0, id = null;
  el.style.touchAction = o.both ? 'none' : 'pan-y';
  el.addEventListener('pointerdown', (e) => { if (e.button > 0) return; id = e.pointerId; px = e.clientX; py = e.clientY; st.dragging = true; st.moved = 0; el.setPointerCapture?.(id); el.classList.add('is-dragging'); });
  el.addEventListener('pointermove', (e) => {
    if (!st.dragging || e.pointerId !== id) return;
    const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY;
    st.moved += Math.abs(dx) + Math.abs(dy);
    st.ty += dx * sens; st.vy = dx * sens;
    if (o.pitch !== false) st.tp = clamp(st.tp + dy * sens * 0.7, minP, maxP);
  });
  const end = (e) => { if (e.pointerId !== id) return; st.dragging = false; id = null; el.classList.remove('is-dragging'); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  if (o.wheel) el.addEventListener('wheel', (e) => { e.preventDefault(); st.tz = clamp(st.tz * (1 + e.deltaY * 0.001), o.minZoom ?? 0.6, o.maxZoom ?? 1.6); }, { passive: false });
  st.update = (dt) => {
    if (!st.dragging && Math.abs(st.vy) > 1e-4) { st.ty += st.vy; st.vy *= Math.pow(0.0025, dt); }
    if (!st.dragging && o.autoRotate && !calm) st.ty += o.autoRotate * dt;
    st.yaw = damp(st.yaw, st.ty, 9, dt); st.pitch = damp(st.pitch, st.tp, 9, dt); st.zoom = damp(st.zoom, st.tz, 8, dt);
  };
  st.wasClick = () => st.moved < 6;
  return st;
}

/** Ray-pick against a list of objects from a pointer event on el. */
const _ray = new THREE.Raycaster(), _v = new THREE.Vector2();
export function pick(e, el, camera, objects, recursive = true) {
  const r = el.getBoundingClientRect();
  _v.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  _ray.setFromCamera(_v, camera);
  return _ray.intersectObjects(objects, recursive)[0] || null;
}

/** 0 → 1 while el scrolls through the viewport (top of el at top of viewport → bottom of el at bottom). */
export function progress(el) {
  const r = el.getBoundingClientRect();
  const total = r.height - innerHeight;
  return total > 0 ? clamp(-r.top / total, 0, 1) : (r.top < 0 ? 1 : 0);
}

/** Canvas texture drawn with a 2D context. */
export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = o.linear ? THREE.LinearSRGBColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(o.repeat[0], o.repeat[1]); }
  return t;
}

/** Seeded random and smooth 2D value noise (for terrain, grain, scatter). */
export function rng(seed = 1) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export function noise2(seed = 7) {
  const p = new Uint8Array(512), r = rng(seed);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 256; i++) p[i + 256] = p[i];
  const g = (h, x, y) => ((h & 1) ? -x : x) + ((h & 2) ? -y : y);
  const f = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const n = (x, y) => {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255; x -= Math.floor(x); y -= Math.floor(y);
    const u = f(x), v = f(y), a = p[X] + Y, b = p[X + 1] + Y;
    return lerp(lerp(g(p[a], x, y), g(p[b], x - 1, y), u), lerp(g(p[a + 1], x, y - 1), g(p[b + 1], x - 1, y - 1), u), v);
  };
  n.fbm = (x, y, oct = 4) => { let s = 0, a = 0.5, fr = 1; for (let i = 0; i < oct; i++) { s += a * n(x * fr, y * fr); fr *= 2; a *= 0.5; } return s; };
  return n;
}

/** Shows a fallback message when WebGL is missing. */
export function fallback(host, text) {
  const p = document.createElement('p'); p.className = 'gl-fallback'; p.textContent = text || 'Il tuo browser non mostra il 3D: il resto della pagina funziona normalmente.';
  host.appendChild(p);
}

export { THREE };
