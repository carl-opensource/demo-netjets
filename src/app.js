import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { stage, damp, clamp, lerp, smoothstep, ease, canvasTex, rng, calm, coarse, webglOK } from 'kit';

const { $, $$, toast } = window.Demo;

/* ---------------- data ---------------- */
// P: fuselage length / radius (m), cabin windows per side, wingspan, sweep (tan), engine radius, fin height
const FLEET = [
  { cls: 'Light', name: 'Phenom 300E', pax: 6, range: 3650, kmh: 839, cabinH: '1,50 m', bags: '2,1 m³', rate: 6900, ideal: 'Voli brevi in Europa: Milano–Parigi, Roma–Olbia, Nizza–Ginevra. Atterra anche a St. Moritz.', P: { L: 15.6, R: 0.98, win: 5, span: 16.2, sweep: 0.3, eng: 0.42, fin: 2.5 }, zones: ['galley', 'club', 'divan', 'lav'] },
  { cls: 'Midsize', name: 'Citation Latitude', pax: 8, range: 5000, kmh: 826, cabinH: '1,83 m', bags: '3,6 m³', rate: 9400, ideal: 'Tutta l’Europa senza scalo, in una cabina dove si sta in piedi e il pavimento è piatto.', P: { L: 19, R: 1.12, win: 6, span: 22, sweep: 0.3, eng: 0.5, fin: 2.9 }, zones: ['galley', 'club', 'divan', 'lav'] },
  { cls: 'Large', name: 'Challenger 650', pax: 10, range: 7400, kmh: 870, cabinH: '1,83 m', bags: '3,3 m³', rate: 11800, ideal: 'Europa, Medio Oriente, Isole Canarie e Africa del Nord in un solo volo, con poltrone che diventano letto.', P: { L: 20.9, R: 1.2, win: 7, span: 21, sweep: 0.42, eng: 0.56, fin: 3.2 }, zones: ['galley', 'club', 'divan', 'lav'] },
  { cls: 'Long range', name: 'Global 6000', pax: 13, range: 11100, kmh: 904, cabinH: '1,88 m', bags: '5,5 m³', rate: 17500, ideal: 'Milano–New York, Roma–Tokyo, Ginevra–Los Angeles senza scalo. Più zone in cabina, con una camera da letto in fondo.', P: { L: 33.8, R: 1.42, win: 12, span: 31.7, sweep: 0.46, eng: 0.74, fin: 4.3 }, zones: ['galley', 'club', 'club', 'divan', 'bed', 'lav'] },
];
// code, name, short label, lat, lon
const CITIES = [
  ['LIN', 'Milano Linate', 'Milano', 45.445, 9.277], ['CIA', 'Roma Ciampino', 'Roma', 41.799, 12.595], ['OLB', 'Olbia Costa Smeralda', 'Olbia', 40.899, 9.518],
  ['NCE', 'Nizza', 'Nizza', 43.658, 7.216], ['GVA', 'Ginevra', 'Ginevra', 46.238, 6.109], ['FAB', 'Londra Farnborough', 'Londra', 51.276, -0.776],
  ['SMV', 'St. Moritz Samedan', 'St. Moritz', 46.534, 9.884], ['LBG', 'Parigi Le Bourget', 'Parigi', 48.969, 2.441], ['ZRH', 'Zurigo', 'Zurigo', 47.458, 8.548],
  ['IBZ', 'Ibiza', 'Ibiza', 38.873, 1.373], ['MAD', 'Madrid', 'Madrid', 40.472, -3.561], ['JMK', 'Mykonos', 'Mykonos', 37.435, 25.348],
  ['ATH', 'Atene', 'Atene', 37.936, 23.944], ['IST', 'Istanbul', 'Istanbul', 40.976, 28.814], ['RAK', 'Marrakech', 'Marrakech', 31.607, -8.036],
  ['TLV', 'Tel Aviv', 'Tel Aviv', 32.011, 34.887], ['ACE', 'Lanzarote', 'Lanzarote', 28.945, -13.605], ['CPH', 'Copenaghen', 'Copenaghen', 55.618, 12.656],
  ['DXB', 'Dubai', 'Dubai', 25.253, 55.364], ['SEZ', 'Seychelles', 'Seychelles', -4.674, 55.522], ['MLE', 'Maldive', 'Maldive', 4.192, 73.529],
  ['TEB', 'New York Teterboro', 'New York', 40.85, -74.061], ['OPF', 'Miami', 'Miami', 25.907, -80.278], ['SXM', 'Saint-Martin', 'Saint-Martin', 18.041, -63.109],
  ['VNY', 'Los Angeles Van Nuys', 'Los Angeles', 34.21, -118.49], ['HND', 'Tokyo Haneda', 'Tokyo', 35.553, 139.781], ['CPT', 'Città del Capo', 'Città del Capo', -33.965, 18.602],
  ['MRU', 'Mauritius', 'Mauritius', -20.43, 57.683],
];
const DEP = ['LIN', 'CIA', 'OLB', 'NCE', 'GVA', 'FAB'];
const byCode = (c) => CITIES.find((x) => x[0] === c);

const nf = new Intl.NumberFormat('it-IT');
const grp = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const fKm = (n) => `${grp(Math.round(n / 10) * 10)} km`;
const fH = (h) => { const m = Math.round((h * 60) / 5) * 5; return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };
const fEur = (n) => `€ ${grp(Math.round(n / 100) * 100)}`;
const R2 = Math.PI / 180;
function gc(a, b) {
  const la1 = a[3] * R2, lo1 = a[4] * R2, la2 = b[3] * R2, lo2 = b[4] * R2;
  const d = 2 * 6371 * Math.asin(Math.sqrt(Math.sin((la2 - la1) / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin((lo2 - lo1) / 2) ** 2));
  const y = Math.sin(lo2 - lo1) * Math.cos(la2), x = Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(lo2 - lo1);
  return { d, brg: Math.atan2(y, x) };
}
const reach = (j) => j.range * 0.9; // with reserves
const legs = (d, j) => Math.max(1, Math.ceil(d / reach(j)));
const hours = (d, j) => { const n = legs(d, j); return d / (j.kmh * 0.88) + 0.3 * n + (n - 1) * 0.75; };

const S = { jet: 2, dep: 'LIN', spot: -1 };
const onJet = [];

/* ---------------- page: header, chapters, live flights ---------------- */
const head = $('#head');
const chapters = $$('.sc');
const rail = $$('.alti a');
function onScroll() {
  head.classList.toggle('solid', scrollY > 60);
  let cur = 0; const mid = innerHeight * 0.45;
  chapters.forEach((s, i) => { if (s.getBoundingClientRect().top < mid) cur = i; });
  rail.forEach((a, i) => a.classList.toggle('on', i === Math.min(cur, rail.length - 1)));
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();

(function live() {
  const R = [['Linate', 'Londra', 38, 214, 2], ['Ciampino', 'Mykonos', 71, 388, 1], ['Olbia', 'Ginevra', 24, 127, 0]];
  const now = Date.now();
  $('#live').innerHTML = R.map(([a, b, m, n, j]) => { const t = new Date(now + m * 60000); return `<li><b>${a} → ${b}</b><span>${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}</span><small>${FLEET[j].name} · atterraggio previsto</small></li>`; }).join('');
})();

/* ---------------- fleet ---------------- */
const clsBox = $('#cls');
clsBox.innerHTML = FLEET.map((j, i) => `<button type="button" role="radio" data-j="${i}" aria-checked="${i === S.jet}">${j.cls}</button>`).join('');
clsBox.addEventListener('click', (e) => { const b = e.target.closest('[data-j]'); if (b) setJet(+b.dataset.j); });
clsBox.addEventListener('keydown', (e) => {
  if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
  e.preventDefault(); const n = (S.jet + (e.key === 'ArrowRight' ? 1 : 3)) % 4; setJet(n); clsBox.querySelector(`[data-j="${n}"]`).focus();
});
function paintFleet() {
  const j = FLEET[S.jet];
  $$('#cls button').forEach((b) => { const on = +b.dataset.j === S.jet; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
  $('#spName').textContent = j.name; $('#spCls').textContent = `${j.cls} · fino a ${j.pax} passeggeri`;
  $('#spList').innerHTML = [['Autonomia', fKm(j.range)], ['Velocità di crociera', `${grp(j.kmh)} km/h`], ['Altezza cabina', j.cabinH], ['Bagagli', j.bags], ['Passeggeri', `fino a ${j.pax}`], ['Jet Card', `${fEur(j.rate)} l’ora`]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  $('#spIdeal').textContent = j.ideal;
}
function setJet(i) { if (i === S.jet) return; S.jet = i; paintFleet(); onJet.forEach((f) => f(i)); }
paintFleet();

/* ---------------- range radar ---------------- */
const rgFrom = $('#rgFrom');
rgFrom.innerHTML = DEP.map((c) => `<option value="${c}">${byCode(c)[1]}</option>`).join('');
rgFrom.addEventListener('change', () => { S.dep = rgFrom.value; radar(); });
let ringNow = 0, ringRaf = 0;
function radar(animate) {
  const j = FLEET[S.jet], from = byCode(S.dep);
  $('#rgJet').textContent = j.name; $('#rgKm').textContent = fKm(reach(j));
  const list = CITIES.filter((c) => c[0] !== S.dep).map((c) => ({ c, ...gc(from, c) })).sort((a, b) => a.d - b.d);
  $('#rgList').innerHTML = list.map((p) => { const n = legs(p.d, j); return `<li class="${n > 1 ? 'far' : ''}"><div>${p.c[1]}<br><small>${fKm(p.d)} · ${n > 1 ? `${n - 1} scalo tecnico` : 'senza scalo'}</small></div><span>${fH(hours(p.d, j))}</span></li>`; }).join('');
  const target = reach(j);
  cancelAnimationFrame(ringRaf);
  if (!animate || calm) { ringNow = target; draw(list, j); return; }
  const a = ringNow || target, t0 = performance.now();
  const step = (now) => { const k = clamp((now - t0) / 700, 0, 1); ringNow = lerp(a, target, ease(k)); draw(list, j); if (k < 1) ringRaf = requestAnimationFrame(step); };
  ringRaf = requestAnimationFrame(step);
}
function draw(list, j) {
  const c = $('#radar'), r = c.getBoundingClientRect(); if (!r.width) return;
  const dpr = Math.min(2, devicePixelRatio || 1), w = r.width;
  c.width = c.height = Math.round(w * dpr);
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  const cx = w / 2, cy = w / 2, Rm = w / 2 - 6, DMAX = 16500;
  const rad = (d) => Rm * Math.sqrt(Math.min(d, DMAX) / DMAX);
  g.font = '500 10.5px Archivo, sans-serif';
  // range disc
  const rr = rad(ringNow);
  const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rr); gr.addColorStop(0, 'rgba(180,137,76,.03)'); gr.addColorStop(1, 'rgba(180,137,76,.2)');
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.fill();
  // rings and compass
  g.strokeStyle = 'rgba(19,32,58,.13)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(cx, cy - Rm); g.lineTo(cx, cy + Rm); g.moveTo(cx - Rm, cy); g.lineTo(cx + Rm, cy); g.stroke();
  g.fillStyle = 'rgba(19,32,58,.45)';
  [1000, 3000, 6000, 10000, 16000].forEach((d) => { g.beginPath(); g.arc(cx, cy, rad(d), 0, 7); g.stroke(); g.fillText(grp(d), cx + 4, cy - rad(d) + 12); });
  g.fillText('N', cx - 3.5, 11);
  g.strokeStyle = '#b4894c'; g.lineWidth = 1.6; g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.stroke();
  // cities (labels greedily, nearest first)
  const boxes = [[cx - 30, cy - 8, 60, 20], [cx + 6, cy - 21, g.measureText(byCode(S.dep)[2]).width + 12, 16]];
  list.forEach((p) => {
    const ok = p.d <= reach(j), rd = rad(p.d), x = cx + Math.sin(p.brg) * rd, y = cy - Math.cos(p.brg) * rd;
    g.beginPath(); g.arc(x, y, ok ? 3.2 : 2.6, 0, 7);
    if (ok) { g.fillStyle = '#13203a'; g.fill(); } else { g.strokeStyle = 'rgba(19,32,58,.5)'; g.lineWidth = 1.2; g.stroke(); }
    const tw = g.measureText(p.c[2]).width, right = x + 6 + tw < w;
    const bx = right ? [x + 6, y - 8, tw, 12] : [x - 6 - tw, y - 8, tw, 12];
    if (boxes.some((b) => bx[0] < b[0] + b[2] + 3 && bx[0] + bx[2] + 3 > b[0] && bx[1] < b[1] + b[3] && bx[1] + bx[3] > b[1])) return;
    boxes.push(bx); g.fillStyle = ok ? '#13203a' : 'rgba(19,32,58,.55)'; g.fillText(p.c[2], bx[0], y + 3.5);
  });
  g.fillStyle = '#b4894c'; g.beginPath(); g.arc(cx, cy, 5, 0, 7); g.fill();
  g.fillStyle = '#13203a'; g.font = '600 12px Archivo, sans-serif'; g.fillText(byCode(S.dep)[2], cx + 8, cy - 7);
}
new ResizeObserver(() => radar()).observe($('#radar'));
onJet.push(() => radar(true));

/* ---------------- programs finder ---------------- */
const PRICE = [9.8e6, 18e6, 27e6, 75e6], FEE16 = [5200, 7400, 9300, 18500];
const FR = ['1/16', '1/8', '3/16', '1/4', '5/16', '3/8', '7/16', '1/2'];
const hrs = $('#hrs');
function finder() {
  const h = +hrs.value, i = S.jet, j = FLEET[i];
  $('#hrsOut').textContent = `${h} ore`; $('#fiJet').textContent = j.name;
  const s = Math.min(8, Math.ceil(h / 50));
  const rows = [
    ['Jet Card', h * j.rate],
    [`Quota ${FR[s - 1]}`, (PRICE[i] * s / 16) * 0.5 / 5 + FEE16[i] * s * 12 + h * j.rate * 0.36],
    [`Leasing ${FR[s - 1]}`, (PRICE[i] * s / 16) * 0.13 + FEE16[i] * s * 12 + h * j.rate * 0.36],
  ];
  const best = rows.reduce((a, b) => (b[1] < a[1] ? b : a)), max = Math.max(...rows.map((r) => r[1]));
  $('#bars').innerHTML = rows.map((r) => `<div class="bar${r === best ? ' best' : ''}"><span>${r[0]}</span><i style="transform:scaleX(${(r[1] / max).toFixed(3)})"></i><b>${fEur(r[1])}</b></div>`).join('');
  $('#fiSay').innerHTML = `Per ${h} ore l’anno conviene <b>${best[0].replace('Quota', 'una quota di').replace('Leasing', 'il leasing di')}</b>: circa ${fEur(best[1])} l’anno, ${fEur(best[1] / h)} per ora di volo.`;
}
hrs.addEventListener('input', finder);
onJet.push(finder);
finder();

/* ---------------- flight quote ---------------- */
const qFrom = $('#qFrom'), qTo = $('#qTo'), qDate = $('#qDate');
const opts = (sel) => CITIES.map((c) => `<option value="${c[0]}"${c[0] === sel ? ' selected' : ''}>${c[1]}</option>`).join('');
qFrom.innerHTML = opts('LIN'); qTo.innerHTML = opts('OLB');
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
{ const d = new Date(); qDate.min = iso(d); d.setDate(d.getDate() + 7); qDate.value = iso(d); }
const Q = { pax: 4, trip: 1 };
function quote(user) {
  const a = byCode(qFrom.value), b = byCode(qTo.value);
  $('#sFromC').textContent = a[0]; $('#sToC').textContent = b[0];
  if (a === b) { $('#sJet').textContent = '—'; $('#sTime').textContent = '—'; $('#sStop').textContent = '—'; $('#sPrice').textContent = 'Scegli due aeroporti diversi'; return; }
  const { d } = gc(a, b);
  let k = FLEET.findIndex((j) => j.pax >= Q.pax && reach(j) >= d);
  if (k < 0) k = FLEET.findIndex((j) => j.pax >= Q.pax && j === FLEET[3]) >= 0 ? 3 : 3;
  const j = FLEET[k], h = hours(d, j), n = legs(d, j);
  $('#sJet').textContent = j.name; $('#sTime').textContent = fH(h);
  $('#sStop').textContent = n > 1 ? `${n - 1} tecnico` : 'Nessuno';
  $('#sPrice').textContent = fEur(h * j.rate * (Q.trip === 2 ? 2 : 1));
  const pl = $('#sPlane'); pl.parentElement.parentElement.style.setProperty('--p', '8%');
  requestAnimationFrame(() => requestAnimationFrame(() => pl.parentElement.parentElement.style.setProperty('--p', '92%')));
  $('.st-line').style.setProperty('--p', '92%');
  if (user) setJet(k);
}
['change', 'input'].forEach((ev) => $('#qf').addEventListener(ev, () => quote(true)));
$('#qSwap').addEventListener('click', () => { const t = qFrom.value; qFrom.value = qTo.value; qTo.value = t; quote(true); });
$$('[data-pax]').forEach((b) => b.addEventListener('click', () => { Q.pax = clamp(Q.pax + +b.dataset.pax, 1, 14); $('#qPax').textContent = Q.pax; quote(true); }));
$$('[data-trip]').forEach((b) => b.addEventListener('click', () => { Q.trip = +b.dataset.trip; $$('[data-trip]').forEach((x) => x.setAttribute('aria-checked', String(x === b))); quote(true); }));
quote(false);
$('#ask').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('#aName').value.trim(), tel = $('#aTel').value.trim();
  if (!name) { $('#aName').focus(); toast('Scrivi il tuo nome'); return; }
  if (tel.replace(/\D/g, '').length < 8) { $('#aTel').focus(); toast('Scrivi un numero di telefono valido'); return; }
  const a = byCode(qFrom.value), b = byCode(qTo.value), dt = qDate.value ? new Date(qDate.value + 'T12:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long' }) : 'la data scelta';
  const p = $('#done'); p.hidden = false;
  p.textContent = `Grazie, ${name}. Richiesta ricevuta per ${a[1]} → ${b[1]} del ${dt}, ${Q.pax} ${Q.pax === 1 ? 'passeggero' : 'passeggeri'}. Un consulente ti richiamerebbe al ${tel}. Questa è una demo: nessun dato è stato inviato o salvato.`;
  toast('Richiesta registrata (demo)');
});

/* ---------------- 3D ---------------- */
const canvas = $('#gl');
if (!webglOK()) { canvas.remove(); } else { try { scene3d(); } catch (err) { console.error(err); canvas.remove(); } }

function scene3d() {
  const st = stage(canvas, { host: canvas, fov: coarse ? 38 : 30, near: 0.1, far: 1200, env: false, exposure: 1.0, always: true, dprMax: coarse ? 1.5 : 1.75 });
  const { renderer, scene, camera } = st;
  renderer.localClippingEnabled = true;
  const small = innerWidth < 760;

  /* sky and clouds share these uniforms */
  const U = { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(1, 0.2, 0) }, uSunCol: { value: new THREE.Color() }, uLit: { value: new THREE.Color() }, uShade: { value: new THREE.Color() }, uNight: { value: 0 }, uT: { value: 0 } };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 uTop, uHor, uSunDir, uSunCol; uniform float uNight; varying vec3 vW;
      void main(){ vec3 d = normalize(vW - cameraPosition); float y = d.y;
        vec3 col = mix(uHor, uTop, pow(clamp(y, 0.0, 1.0), 0.42));
        col = mix(col, uHor * 0.8, smoothstep(0.0, -0.3, y));
        float s = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunCol * (pow(s, 1400.0) * 9.0 + pow(s, 14.0) * 0.32 + pow(s, 3.0) * 0.1);
        vec3 q = floor(d * 300.0); float h = fract(sin(dot(q, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        vec3 f = fract(d * 300.0) - 0.5; float sd = length(f.xy + f.z * 0.3);
        col += vec3(step(0.9965, h) * smoothstep(0.22, 0.0, sd)) * smoothstep(0.55, 1.0, uNight) * smoothstep(0.03, 0.3, y) * (0.7 + 0.6 * fract(h * 91.0));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), skyMat);
  sky.renderOrder = -2; scene.add(sky);

  const cloudMat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 uHor, uSunDir, uLit, uShade; uniform float uT, uNight; varying vec3 vW;
      float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hh(i), hh(i + vec2(1.0, 0.0)), u.x), mix(hh(i + vec2(0.0, 1.0)), hh(i + vec2(1.0, 1.0)), u.x), u.y); }
      float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < ${small ? 4 : 5}; i++){ s += a * n(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
      void main(){
        vec2 p = vW.xz * 0.016 + vec2(uT * 0.09, uT * 0.01);
        float d = fbm(p), d2 = fbm(p + normalize(uSunDir.xz + 1e-4) * 0.07);
        float cov = smoothstep(0.36, 0.7, d);
        float lit = clamp(0.55 + (d - d2) * 5.0, 0.0, 1.0);
        vec3 top = mix(uShade, uLit, lit);
        vec3 gap = mix(uShade * 0.7, uLit * 0.55, 0.3);
        vec3 col = mix(gap, top, cov);
        float dist = length(vW.xz - cameraPosition.xz);
        col = mix(col, uHor * 0.92, smoothstep(40.0, 420.0, dist) * 0.9);
        gl_FragColor = vec4(col, 1.0 - smoothstep(420.0, 560.0, dist));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const clouds = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), cloudMat);
  clouds.rotation.x = -Math.PI / 2; clouds.position.y = -16; clouds.renderOrder = -1; scene.add(clouds);

  const sun = new THREE.DirectionalLight(0xffffff, 3); scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); scene.add(hemi);
  const land = new THREE.SpotLight(0xfff4e0, 0, 140, 0.32, 0.6, 1.2); scene.add(land, land.target);

  // time of day keys: k, sky top, horizon, sun colour, sun intensity, elevation°, azimuth, cloud lit, cloud shade, night
  const KEYS = [
    [0.00, '#22335f', '#f1ad80', '#ffc994', 2.8, 4, -0.55, '#ffd5b0', '#6d6a8e', 0.05],
    [0.22, '#3a69a6', '#d7e5f1', '#fff0da', 3.0, 24, -0.2, '#ffffff', '#8fa0bb', 0],
    [0.50, '#2a63ad', '#cbe1f4', '#ffffff', 3.2, 52, 0.5, '#ffffff', '#9badc7', 0],
    [0.72, '#3b5087', '#f3bd88', '#ffb877', 2.7, 8, 1.5, '#ffdcb8', '#7b6f88', 0],
    [0.86, '#161f46', '#dd7656', '#ff8655', 1.5, 0.5, 2.0, '#f0a07c', '#463b59', 0.4],
    [1.00, '#040915', '#17264a', '#a8bcff', 0.5, 34, 2.7, '#4c5b80', '#0f1729', 1],
  ].map((r) => ({ k: r[0], top: new THREE.Color(r[1]), hor: new THREE.Color(r[2]), sun: new THREE.Color(r[3]), si: r[4], el: r[5] * R2, az: r[6], lit: new THREE.Color(r[7]), shade: new THREE.Color(r[8]), night: r[9] }));
  const _c = new THREE.Color();
  function tod(k) {
    let i = 0; while (i < KEYS.length - 2 && k > KEYS[i + 1].k) i++;
    const A = KEYS[i], B = KEYS[i + 1], t = smoothstep(A.k, B.k, k);
    U.uTop.value.copy(A.top).lerp(B.top, t); U.uHor.value.copy(A.hor).lerp(B.hor, t);
    U.uSunCol.value.copy(A.sun).lerp(B.sun, t); U.uLit.value.copy(A.lit).lerp(B.lit, t); U.uShade.value.copy(A.shade).lerp(B.shade, t);
    U.uNight.value = lerp(A.night, B.night, t);
    const el = lerp(A.el, B.el, t), az = lerp(A.az, B.az, t);
    U.uSunDir.value.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
    sun.color.copy(U.uSunCol.value); sun.intensity = lerp(A.si, B.si, t) * (0.25 + 0.75 * smoothstep(-0.05, 0.12, Math.sin(el) + 0.06));
    hemi.color.copy(U.uTop.value).lerp(_c.set('#ffffff'), 0.35); hemi.groundColor.copy(U.uLit.value).multiplyScalar(0.7);
    hemi.intensity = lerp(1.15, 0.28, U.uNight.value);
    return i + t;
  }

  // reflections: one small environment per key, rendered from the sky itself
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMat); envScene.add(envSky);
  const envClouds = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  envClouds.rotation.x = -Math.PI / 2; envClouds.position.y = -6; envScene.add(envClouds);
  const ENV = KEYS.map((K) => { tod(K.k); envClouds.material.color.copy(U.uLit.value).multiplyScalar(0.85); return pm.fromScene(envScene, 0.02, 0.1, 200).texture; });
  pm.dispose();
  scene.environmentIntensity = 0.9;

  /* ---------- textures ---------- */
  const TW = small ? 1024 : 2048, TH = TW / 2;
  const glowTex = canvasTex(64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const wood = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#4a2c1b'; g.fillRect(0, 0, w, h); const r = rng(5);
    for (let i = 0; i < 140; i++) { const y = r() * h; g.strokeStyle = `rgba(${20 + r() * 40},${10 + r() * 20},${5},${0.12 + r() * 0.2})`; g.lineWidth = 0.6 + r() * 2.2; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.012 + i) * 4 + (r() - 0.5) * 2); g.stroke(); }
    g.fillStyle = 'rgba(255,200,150,.06)'; g.fillRect(0, 0, w, h);
  }, { repeat: [1, 1] });
  const carpet = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#6f6a63'; g.fillRect(0, 0, w, h); const r = rng(9); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,250,240' : '30,28,25'},${0.05 + r() * 0.06})`; g.fillRect(r() * w, r() * h, 1.4, 1.4); } }, { repeat: [6, 3] });

  function livery(J) {
    const P = J.P, L = P.L, C = 2 * Math.PI * P.R * 0.985;
    return canvasTex(TW, TH, (g, W, H) => {
      const px = W / L, py = H / C;
      g.fillStyle = '#f3f4f6'; g.fillRect(0, 0, W, H);
      // panel lines
      g.strokeStyle = 'rgba(40,50,70,.07)'; g.lineWidth = 1;
      for (let x = 0.5 * px; x < W; x += 0.5 * px * 2) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      [0.32, 0.68].forEach((v) => { g.beginPath(); g.moveTo(0, H * v); g.lineTo(W, H * v); g.stroke(); });
      // graphite belly with a brass cheat line, sweeping up the tail cone
      const b = (u) => 0.255 - 0.085 * smoothstep(0.6, 0.97, u) + 0.02 * (1 - smoothstep(0.03, 0.16, u));
      for (const side of [-1, 1]) {
        g.beginPath();
        for (let x = 0; x <= W; x += 4) { const y = H * (0.5 + side * b(x / W)); x === 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
        g.lineTo(W, side > 0 ? H : 0); g.lineTo(0, side > 0 ? H : 0); g.closePath();
        g.fillStyle = '#1c2537'; g.fill();
        g.beginPath();
        for (let x = 0; x <= W; x += 4) { const y = H * (0.5 + side * (b(x / W) - 0.012)); x === 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
        g.strokeStyle = '#b4894c'; g.lineWidth = Math.max(2, H * 0.006); g.stroke();
      }
      // cabin windows
      const ww = 0.3 * px, wh = 0.42 * py, u0 = 0.215, u1 = 0.565;
      for (const v of [0.306, 0.694]) for (let i = 0; i < P.win; i++) {
        const x = W * lerp(u0, u1, P.win > 1 ? i / (P.win - 1) : 0.5), y = H * (1 - v);
        const gr = g.createLinearGradient(0, y - wh / 2, 0, y + wh / 2); gr.addColorStop(0, '#0e1520'); gr.addColorStop(1, '#2c3a50');
        g.fillStyle = '#c9ced6'; g.beginPath(); g.roundRect(x - ww / 2 - 3, y - wh / 2 - 3, ww + 6, wh + 6, Math.min(ww, wh) * 0.48); g.fill();
        g.fillStyle = gr; g.beginPath(); g.roundRect(x - ww / 2, y - wh / 2, ww, wh, Math.min(ww, wh) * 0.45); g.fill();
      }
      // cockpit glazing
      g.fillStyle = '#121a26';
      for (const s of [-1, 1]) {
        const y = (v) => H * (1 - (0.5 + s * v));
        g.beginPath(); g.moveTo(W * 0.086, y(0.012)); g.lineTo(W * 0.113, y(0.02)); g.lineTo(W * 0.116, y(0.115)); g.lineTo(W * 0.092, y(0.135)); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(W * 0.118, y(0.125)); g.lineTo(W * 0.14, y(0.13)); g.lineTo(W * 0.138, y(0.19)); g.lineTo(W * 0.12, y(0.2)); g.closePath(); g.fill();
      }
      // door outline on the left side, forward
      g.strokeStyle = 'rgba(40,50,70,.35)'; g.lineWidth = 2;
      g.beginPath(); g.roundRect(W * 0.155, H * (1 - 0.35), 0.82 * px, 1.5 * py, 10); g.stroke();
      // titles: left side reads normally, right side is drawn upside down so it reads from outside
      const title = (text, u, v, size, color, weight = 400, font = 'Instrument Serif, serif') => {
        for (const s of [-1, 1]) {
          g.save(); g.translate(W * u, H * (1 - (0.5 + s * v))); if (s > 0) g.rotate(Math.PI);
          g.scale(1, py / px); g.font = `${weight} ${size * px}px ${font}`; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(text, 0, 0); g.restore();
        }
      };
      title('NetJets', 0.36, 0.13, 0.6, '#1c2537');
    });
  }
  function innerTex(J) {
    const P = J.P, L = P.L, C = 2 * Math.PI * P.R * 0.94;
    return canvasTex(TW / 2, TH / 2, (g, W, H) => {
      const px = W / L, py = H / C;
      g.fillStyle = '#ece6dc'; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(120,95,70,.08)'; for (let x = 0; x < W; x += 0.6 * px) g.fillRect(x, 0, 1, H);
      g.fillStyle = '#d9cfbf'; [0.2, 0.8].forEach((v) => g.fillRect(0, H * v - 3, W, 6));
      for (const v of [0.306, 0.694]) for (let i = 0; i < P.win; i++) {
        const x = W * lerp(0.215, 0.565, P.win > 1 ? i / (P.win - 1) : 0.5), y = H * (1 - v);
        g.fillStyle = '#cfc4b2'; g.beginPath(); g.roundRect(x - 0.24 * px, y - 0.32 * py, 0.48 * px, 0.64 * py, 12); g.fill();
        g.fillStyle = '#bcd3ea'; g.beginPath(); g.roundRect(x - 0.15 * px, y - 0.21 * py, 0.3 * px, 0.42 * py, 10); g.fill();
      }
    });
  }

  /* ---------- geometry helpers ---------- */
  function section(u, P) {
    let r = P.R, cy = 0;
    if (u < 0.15) { const t = u / 0.15; r = P.R * Math.pow(1 - Math.pow(1 - t, 2.4), 0.5); cy = -P.R * 0.22 * Math.pow(1 - t, 2); }
    else if (u > 0.6) { const t = (u - 0.6) / 0.4; r = P.R * (1 - 0.86 * Math.pow(t, 1.45)); cy = P.R * 0.52 * Math.pow(t, 1.7); }
    if (u > 0.998) r = 0;
    return { r, cy };
  }
  function tube(P, scale, N = 150, M = 72) {
    const pos = new Float32Array((N + 1) * (M + 1) * 3), uv = new Float32Array((N + 1) * (M + 1) * 2), idx = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, s = section(u, P), x = P.L / 2 - u * P.L;
      for (let j = 0; j <= M; j++) {
        const v = j / M, a = Math.PI + v * Math.PI * 2, k = i * (M + 1) + j;
        pos[k * 3] = x; pos[k * 3 + 1] = s.cy + s.r * scale * Math.cos(a); pos[k * 3 + 2] = s.r * scale * 0.97 * Math.sin(a);
        uv[k * 2] = u; uv[k * 2 + 1] = v;
      }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
    geo.computeVertexNormals(); return geo;
  }
  // lofted airfoil surface through stations { x (leading edge), y, z, c (chord), t (thickness), n (thickness direction) }
  function loft(st, K = 30) {
    const ring = K + 1, pos = [], idx = [];
    st.forEach((q) => {
      for (let k = 0; k <= K; k++) {
        const th = (2 * Math.PI * k) / K, xs = (1 + Math.cos(th)) / 2, sg = k <= K / 2 ? 1 : -1;
        const yt = 5 * q.t * (0.2969 * Math.sqrt(xs) - 0.126 * xs - 0.3516 * xs * xs + 0.2843 * xs ** 3 - 0.1036 * xs ** 4) * q.c * sg;
        pos.push(q.x - xs * q.c + q.n[0] * yt, q.y + q.n[1] * yt, q.z + q.n[2] * yt);
      }
    });
    for (let s = 0; s < st.length - 1; s++) for (let k = 0; k < K; k++) { const a = s * ring + k, b = a + ring; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    // close the tip
    const last = (st.length - 1) * ring; let cx = 0, cy = 0, cz = 0;
    for (let k = 0; k < K; k++) { cx += pos[(last + k) * 3]; cy += pos[(last + k) * 3 + 1]; cz += pos[(last + k) * 3 + 2]; }
    const c = pos.length / 3; pos.push(cx / K, cy / K, cz / K);
    for (let k = 0; k < K; k++) idx.push(last + k, c, last + k + 1);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    return geo;
  }
  const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E4 = new THREE.Euler(), V4 = new THREE.Vector3(), S4 = new THREE.Vector3(1, 1, 1);
  const put = (arr, geo, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) => { M4.compose(V4.set(x, y, z), Q4.setFromEuler(E4.set(0, ry, 0)), S4.set(sx, sy, sz)); arr.push((geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(M4)); };
  const merged = (arr, mat) => { const m = new THREE.Mesh(mergeGeometries(arr), mat); return m; };

  /* ---------- materials ---------- */
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4);
  const graphite = new THREE.MeshPhysicalMaterial({ color: '#1c2537', roughness: 0.32, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide });
  const white = new THREE.MeshPhysicalMaterial({ color: '#f1f2f4', roughness: 0.3, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide });
  const metal = new THREE.MeshStandardMaterial({ color: '#c8ccd2', roughness: 0.22, metalness: 1 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1a1d22', roughness: 0.5, metalness: 0.6 });
  const leather = new THREE.MeshPhysicalMaterial({ color: '#e4d6c1', roughness: 0.62, sheen: 0.5, sheenColor: new THREE.Color('#fff6e8'), sheenRoughness: 0.5 });
  const leatherDk = new THREE.MeshPhysicalMaterial({ color: '#7a4f35', roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color('#ffd9b8') });
  const woodMat = new THREE.MeshPhysicalMaterial({ map: wood, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.15 });
  const stone = new THREE.MeshStandardMaterial({ color: '#e9e6e1', roughness: 0.25 });
  const linen = new THREE.MeshStandardMaterial({ color: '#f7f4ee', roughness: 0.9 });
  const carpetMat = new THREE.MeshStandardMaterial({ map: carpet, roughness: 1 });
  const bagMat = new THREE.MeshStandardMaterial({ color: '#2c3446', roughness: 0.45, metalness: 0.2 });
  [leather, leatherDk, woodMat, stone, linen, bagMat, carpetMat].forEach((m) => { m.clippingPlanes = [clipPlane]; });
  const glowMat = (color, op = 1) => new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op, toneMapped: false });

  /* ---------- the aircraft ---------- */
  function buildJet(J) {
    const P = J.P, L = P.L, R = P.R, g = new THREE.Group();
    const X = (u) => L / 2 - u * L;
    const outer = new THREE.MeshPhysicalMaterial({ map: livery(J), roughness: 0.28, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.07, side: THREE.DoubleSide, clippingPlanes: [clipPlane] });
    g.add(new THREE.Mesh(tube(P, 1), outer));
    const inner = new THREE.MeshStandardMaterial({ map: innerTex(J), roughness: 0.8, side: THREE.BackSide, clippingPlanes: [clipPlane] });
    g.add(new THREE.Mesh(tube(P, 0.94, 110, 56), inner));

    // wings with blended winglets, both sides
    const semi = P.span / 2, c0 = L * 0.2, xr = X(0.44), yr = -0.56 * R, zr = 0.3 * R, hw = P.span * 0.075;
    for (const sd of [1, -1]) {
      const st = [];
      for (let e = 0; e <= 1.0001; e += 0.1) {
        const c = e < 0.3 ? lerp(c0, c0 * 0.58, e / 0.3) : lerp(c0 * 0.58, c0 * 0.26, (e - 0.3) / 0.7);
        st.push({ x: xr - e * (semi - zr) * P.sweep - (e < 0.3 ? 0 : 0), y: yr + e * semi * 0.05, z: sd * (zr + e * (semi - zr)), c, t: lerp(0.13, 0.09, e), n: [0, 1, 0] });
      }
      const tip = st[st.length - 1];
      [[0.1, 0.12, 0.9, 30], [0.2, 0.45, 0.74, 62], [0.26, 0.8, 0.58, 80], [0.28, 1, 0.46, 84]].forEach(([dz, dy, kc, deg]) => {
        const a = deg * R2;
        st.push({ x: tip.x - dy * hw * 0.55, y: tip.y + dy * hw, z: tip.z + sd * dz * hw, c: tip.c * kc, t: 0.09, n: [0, Math.cos(a), -sd * Math.sin(a)] });
      });
      const wing = new THREE.Mesh(loft(st), white); g.add(wing);
      // navigation lights: red on the left (z-), green on the right
      const nav = new THREE.Sprite(glowMat(sd > 0 ? '#38ff7a' : '#ff3030')); nav.position.set(tip.x - tip.c * 0.2, tip.y + 0.05, tip.z + sd * 0.05); nav.scale.setScalar(0.55); nav.userData.nav = 1; g.add(nav);
      const strobe = new THREE.Sprite(glowMat('#ffffff', 0)); strobe.position.copy(nav.position); strobe.position.x -= 0.4; strobe.scale.setScalar(1.7); strobe.userData.strobe = 1; g.add(strobe);
      // landing light in the wing root
      const ll = new THREE.Sprite(glowMat('#fff3d6', 0)); ll.position.set(xr - 0.3, yr + 0.05, sd * (zr + 1.3)); ll.scale.setScalar(1.0); ll.userData.land = 1; g.add(ll);
    }
    // wing-to-body fairing
    const fair = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20), graphite);
    fair.scale.set(L * 0.17, R * 0.3, R * 0.86); fair.position.set(X(0.5), -0.83 * R, 0); g.add(fair);

    // T-tail
    const t80 = section(0.8, P), yf = t80.cy + t80.r * 0.75, xf = X(0.73), fst = [];
    for (let e = 0; e <= 1.0001; e += 0.2) fst.push({ x: xf - e * P.fin * 0.95, y: yf + e * P.fin, z: 0, c: lerp(L * 0.16, L * 0.085, e), t: lerp(0.12, 0.1, e), n: [0, 0, 1] });
    g.add(new THREE.Mesh(loft(fst), graphite));
    const top = fst[fst.length - 1], ss = P.span * 0.2;
    for (const sd of [1, -1]) {
      const hst = [];
      for (let e = 0; e <= 1.0001; e += 0.25) hst.push({ x: top.x + 0.15 - e * ss * 0.55, y: top.y - 0.02 + e * ss * 0.03, z: sd * e * ss, c: lerp(L * 0.088, L * 0.04, e), t: 0.1, n: [0, 1, 0] });
      g.add(new THREE.Mesh(loft(hst, 24), white));
    }
    const bullet = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), graphite);
    bullet.scale.set(L * 0.06, 0.16, 0.16); bullet.position.set(top.x - L * 0.035, top.y + 0.02, 0); g.add(bullet);
    // logo on the fin, both sides
    const beacon = new THREE.Sprite(glowMat('#ff2a2a', 0)); beacon.position.set(X(0.45), R + 0.08, 0); beacon.scale.setScalar(0.8); beacon.userData.beacon = 1; g.add(beacon);
    const tailL = new THREE.Sprite(glowMat('#ffffff')); tailL.position.set(X(1) - 0.05, section(0.999, P).cy, 0); tailL.scale.setScalar(0.45); tailL.userData.nav = 1; g.add(tailL);

    // rear-mounted engines
    const e = P.eng, Ln = e * 6.4;
    const prof = [[e * 0.8, 0], [e * 0.95, Ln * 0.025], [e, Ln * 0.1], [e * 0.99, Ln * 0.45], [e * 0.9, Ln * 0.8], [e * 0.74, Ln]].map(([r, y]) => new THREE.Vector2(r, y));
    const nacGeo = new THREE.LatheGeometry(prof, 48); nacGeo.rotateZ(Math.PI / 2);
    const lipGeo = new THREE.TorusGeometry(e * 0.86, e * 0.07, 12, 48); lipGeo.rotateY(Math.PI / 2);
    const fanTex = canvasTex(256, 256, (c, w) => { c.fillStyle = '#0d0f13'; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2); for (let i = 0; i < 22; i++) { c.rotate((Math.PI * 2) / 22); c.fillStyle = i % 2 ? '#3a3f48' : '#2a2e35'; c.beginPath(); c.moveTo(14, -4); c.quadraticCurveTo(80, -22, 124, -8); c.lineTo(124, 6); c.quadraticCurveTo(80, -4, 14, 6); c.fill(); } c.fillStyle = '#8b9099'; c.beginPath(); c.arc(0, 0, 22, 0, 7); c.fill(); });
    const fanMat = new THREE.MeshStandardMaterial({ map: fanTex, roughness: 0.4, metalness: 0.7 });
    const s72 = section(0.72, P);
    for (const sd of [1, -1]) {
      const ng = new THREE.Group(), xi = X(0.62);
      ng.position.set(xi, s72.cy + R * 0.3, sd * (s72.r + e + 0.3));
      ng.add(new THREE.Mesh(nacGeo, white));
      const lip = new THREE.Mesh(lipGeo, metal); lip.position.x = -Ln * 0.01; ng.add(lip);
      const fan = new THREE.Mesh(new THREE.CircleGeometry(e * 0.82, 40), fanMat); fan.rotation.y = Math.PI / 2; fan.position.x = -Ln * 0.06; fan.userData.fan = 1; ng.add(fan);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(e * 0.5, e * 1.1, 24), dark); cone.rotation.z = Math.PI / 2; cone.position.x = -Ln - e * 0.2; ng.add(cone);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(e * 1.004, e * 1.004, Ln * 0.12, 48, 1, true), graphite); band.rotation.z = Math.PI / 2; band.position.x = -Ln * 0.3; ng.add(band);
      g.add(ng);
      const py = [];
      for (let k = 0; k <= 1.0001; k += 0.5) py.push({ x: xi - Ln * 0.22, y: ng.position.y - 0.05, z: sd * lerp(s72.r * 0.7, s72.r + e + 0.3, k), c: Ln * 0.55, t: 0.14, n: [0, 1, 0] });
      g.add(new THREE.Mesh(loft(py, 20), white));
    }

    // contrails
    const trailTex = canvasTex(8, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.35, 'rgba(255,255,255,.5)'); gr.addColorStop(0.92, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    const trailMat = new THREE.MeshBasicMaterial({ color: '#ffffff', alphaMap: trailTex, transparent: true, depthWrite: false, opacity: 0.5, side: THREE.DoubleSide });
    for (const sd of [1, -1]) {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(e * 0.16, e * 0.75, 110, 12, 1, true), trailMat);
      tr.rotation.z = Math.PI / 2; tr.position.set(X(0.62) - Ln - 60, s72.cy + R * 0.3, sd * (s72.r + e + 0.3)); tr.userData.trail = 1; g.add(tr);
    }
    g.userData.trailMat = trailMat;

    /* cabin, seen through the cut-away roof */
    const Ri = R * 0.94 * 0.97, fy = -0.5 * R, hwAt = (y) => Math.sqrt(Math.max(0, Ri * Ri - y * y));
    const sw = Math.min(1, R / 1.2), cab0 = X(0.17), cab1 = X(0.605), Lc = cab0 - cab1;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(cab0 - X(0.7), hwAt(fy) * 2), carpetMat);
    floor.rotation.x = -Math.PI / 2; floor.position.set((cab0 + X(0.7)) / 2, fy, 0); g.add(floor);
    const seat = mergeGeometries([
      new RoundedBoxGeometry(0.6, 0.3, 0.6, 2, 0.06).translate(0, 0.17, 0),
      new RoundedBoxGeometry(0.54, 0.14, 0.54, 2, 0.06).translate(0.02, 0.38, 0),
      new RoundedBoxGeometry(0.14, 0.74, 0.58, 2, 0.06).translate(-0.27, 0.62, 0),
      new RoundedBoxGeometry(0.56, 0.2, 0.1, 2, 0.04).translate(0, 0.46, 0.29),
      new RoundedBoxGeometry(0.56, 0.2, 0.1, 2, 0.04).translate(0, 0.46, -0.29),
    ]);
    const L1 = [], L2 = [], W1 = [], ST = [], LI = [], BG = [];
    const disk = new THREE.CylinderGeometry(Ri - 0.03, Ri - 0.03, 0.05, 48).rotateZ(Math.PI / 2);
    const zSeat = hwAt(fy + 0.45) - 0.4 * sw;
    const ZL = { galley: 1.0, club: 2.3, divan: 2.1, bed: 2.4, lav: 1.1 };
    const need = J.zones.reduce((s, z) => s + ZL[z], 0), gap = Math.max(0, (Lc - need) / (J.zones.length + 1));
    const spots = [];
    let x = cab0 - gap;
    const table = (xx, zz) => { put(W1, new RoundedBoxGeometry(0.5, 0.04, 0.7 * sw, 2, 0.015), xx, fy + 0.68, zz); put(W1, new THREE.CylinderGeometry(0.04, 0.06, 0.66, 12), xx, fy + 0.34, zz); };
    J.zones.forEach((zn) => {
      const len = ZL[zn], xc = x - len / 2;
      if (zn === 'galley') {
        put(W1, new RoundedBoxGeometry(0.85, 0.95, 0.5, 2, 0.03), xc, fy + 0.48, hwAt(fy + 0.95) - 0.3);
        put(ST, new RoundedBoxGeometry(0.88, 0.04, 0.53, 2, 0.015), xc, fy + 0.97, hwAt(fy + 0.95) - 0.3);
        put(W1, new RoundedBoxGeometry(0.6, 1.1, 0.45, 2, 0.03), xc, fy + 0.55, -(hwAt(fy + 1.1) - 0.3));
        if (!spots[2]) spots[2] = new THREE.Vector3(xc, fy + 0.9, hwAt(fy + 0.95) - 0.3);
      } else if (zn === 'club') {
        for (const zs of [1, -1]) {
          put(L1, seat, xc + 0.72, fy, zs * zSeat, Math.PI, sw, 1, sw); put(L1, seat, xc - 0.72, fy, zs * zSeat, 0, sw, 1, sw);
          table(xc, zs * (zSeat + 0.05));
        }
        if (!spots[0]) spots[0] = new THREE.Vector3(xc, fy + 0.6, 0);
      } else if (zn === 'divan') {
        const zd = -(hwAt(fy + 0.45) - 0.34 * sw), dl = Math.min(1.9, len - 0.2);
        put(L2, new RoundedBoxGeometry(dl, 0.3, 0.6 * sw, 2, 0.05), xc, fy + 0.16, zd);
        for (let k = -1; k <= 1; k++) put(L2, new RoundedBoxGeometry(dl / 3 - 0.03, 0.14, 0.56 * sw, 2, 0.06), xc + (k * dl) / 3, fy + 0.38, zd + 0.02);
        put(L2, new RoundedBoxGeometry(dl, 0.52, 0.14, 2, 0.06), xc, fy + 0.62, zd - 0.26 * sw);
        put(L1, seat, xc + 0.62, fy, zSeat, Math.PI, sw, 1, sw); put(L1, seat, xc - 0.62, fy, zSeat, 0, sw, 1, sw); table(xc, zSeat + 0.05);
        if (!spots[1]) spots[1] = new THREE.Vector3(xc, fy + 0.5, zd);
      } else if (zn === 'bed') {
        put(W1, new RoundedBoxGeometry(1.95, 0.4, 1.35, 2, 0.04), xc, fy + 0.2, -0.15);
        put(LI, new RoundedBoxGeometry(1.88, 0.16, 1.3, 3, 0.07), xc, fy + 0.47, -0.15);
        put(LI, new RoundedBoxGeometry(0.34, 0.12, 0.55, 3, 0.06), xc + 0.72, fy + 0.6, -0.42); put(LI, new RoundedBoxGeometry(0.34, 0.12, 0.55, 3, 0.06), xc + 0.72, fy + 0.6, 0.12);
        put(L2, new RoundedBoxGeometry(1.0, 0.1, 1.32, 2, 0.04), xc - 0.4, fy + 0.6, -0.15);
      } else if (zn === 'lav') {
        put(W1, disk, x - 0.03, 0, 0);
        put(ST, new RoundedBoxGeometry(0.5, 0.82, 0.6, 2, 0.03), xc, fy + 0.41, hwAt(fy + 0.8) - 0.35);
      }
      x -= len + gap;
    });
    // cockpit bulkhead and the baggage hold behind the cabin
    put(W1, disk, cab0 + 0.03, 0, 0);
    const xb = X(0.645), r = rng(J.P.L * 10);
    for (let i = 0; i < 4; i++) put(BG, new RoundedBoxGeometry(0.38 + r() * 0.2, 0.22 + r() * 0.1, 0.55, 2, 0.04), xb + (i % 2) * 0.55, fy + 0.13 + Math.floor(i / 2) * 0.28, -0.3 + (i % 2) * 0.1);
    put(BG, new THREE.CylinderGeometry(0.13, 0.13, 1.1, 16).rotateZ(Math.PI / 2), xb + 0.2, fy + 0.15, 0.4);
    spots[3] = new THREE.Vector3(xb + 0.25, fy + 0.3, 0);
    [[L1, leather], [L2, leatherDk], [W1, woodMat], [ST, stone], [LI, linen], [BG, bagMat]].forEach(([arr, mat]) => { if (arr.length) g.add(merged(arr, mat)); });

    g.userData = { ...g.userData, L, R, spots, fans: g.children.filter((c) => c.isGroup).map((n) => n.children.find((c) => c.userData.fan)) };
    g.traverse((o) => { if (o.isSprite) o.renderOrder = 3; });
    return g;
  }

  const jets = [];
  const ensure = (i) => { if (!jets[i]) { jets[i] = buildJet(FLEET[i]); jets[i].visible = false; scene.add(jets[i]); } return jets[i]; };
  ensure(S.jet).visible = true;
  // the other three are built when the browser is idle, so switching later never stutters
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 400));
  [1, 0, 3].forEach((i, n) => setTimeout(() => idle(() => { ensure(i); compileOnce(); }), 1500 + n * 900));
  let compiled = false;
  function compileOnce() { if (compiled || jets.filter(Boolean).length < 4) return; compiled = true; }

  let swap = null, shown = S.jet;
  onJet.push((i) => {
    ensure(i);
    if (swap) { swap.from.visible = false; swap.from.position.set(0, 0, 0); swap.to.position.set(0, 0, 0); }
    swap = { from: jets[shown], to: jets[i], t: calm ? 1 : 0 }; jets[i].visible = true; shown = i;
  });

  /* ---------- camera shots, one per section ---------- */
  // p camera, t look-at (in units of the 21 m reference jet), jx/jy shift on screen, tod time of day, cut roof
  const SH = [
    { p: [29, 4.2, 23], t: [0, 0.2, 0], jx: 0.21, tod: 0.04 },
    { p: [-9, -2, 41], t: [0, 0.4, 0], jx: -0.2, tod: 0.2 },
    { p: [12, 20.5, 11.5], t: [2.4, -0.4, 0], jx: 0.19, tod: 0.36, cut: 1 },
    { p: [0.6, 1.6, 58], t: [-0.5, 0.8, 0], jx: -0.2, tod: 0.5 },
    { p: [-21, 46, 38], t: [2, 0, 0], jx: 0.25, tod: 0.6 },
    { p: [-31, 5, -19], t: [0, 0.9, 0], jx: -0.24, tod: 0.72 },
    { p: [29, -3.4, 20], t: [0, 0.5, 0], jx: 0.23, tod: 0.86 },
    { p: [5, 3.4, -38], t: [0, 0.5, 0], jx: -0.2, tod: 0.94 },
    { p: [40, 9, 13], t: [0, 0, 0], jx: 0, jy: 0.24, tod: 1 },
  ];
  const secs = $$('[data-shot]');
  let anchors = [];
  const measure = () => { anchors = secs.map((s, i) => (i === 0 ? 0 : s.getBoundingClientRect().top + scrollY - innerHeight * 0.25)); };
  measure(); addEventListener('resize', measure); new ResizeObserver(measure).observe(document.body);
  function shotAt() {
    const y = scrollY; let i = 0;
    while (i < anchors.length - 2 && y >= anchors[i + 1]) i++;
    const fr = clamp((y - anchors[i]) / Math.max(1, anchors[i + 1] - anchors[i]), 0, 1);
    return { i, fr, hold: smoothstep(0.42, 1, fr) };
  }

  const cam = { p: new THREE.Vector3(17, 2.4, 21), t: new THREE.Vector3(), jx: 0.2, jy: 0, cut: 0, k: 1 };
  const tp = new THREE.Vector3(), tt = new THREE.Vector3(), tmp = new THREE.Vector3();
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  if (!coarse) addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; }, { passive: true });

  // cabin hotspots
  $$('[data-spot]').forEach((b) => b.addEventListener('click', () => {
    const n = +b.dataset.spot; S.spot = S.spot === n ? -1 : n;
    $$('[data-spot]').forEach((x) => x.setAttribute('aria-pressed', String(+x.dataset.spot === S.spot)));
    if (S.jet !== shownCabinOK()) { /* the cabin of the shown jet is always built */ }
  }));
  const shownCabinOK = () => S.jet;

  let envIdx = -1, blink = 0;
  const hfovRef = (vfov) => 2 * Math.atan(Math.tan((vfov * R2) / 2) * 1.6);
  st.frame((dt, t) => {
    const { i, hold } = shotAt();
    const A = SH[i], B = SH[i + 1] || A;
    const todK = lerp(A.tod, B.tod, clamp((scrollY - anchors[i]) / Math.max(1, anchors[i + 1] - anchors[i]), 0, 1));
    const ki = tod(todK);
    const near = Math.round(ki);
    if (near !== envIdx) { envIdx = near; scene.environment = ENV[near]; }
    U.uT.value = t;

    // jet size factor and mobile framing
    const J = jets[shown];
    cam.k = damp(cam.k, J.userData.L / 20.9, 3, dt);
    const aspect = st.size.w / st.size.h, narrow = aspect < 1;
    const hNow = 2 * Math.atan(Math.tan((camera.fov * R2) / 2) * aspect);
    const fit = narrow ? Math.max(1, (Math.tan(hfovRef(camera.fov) / 2) / Math.tan(hNow / 2)) * 0.68) : 1;

    tp.fromArray(A.p).lerp(tmp.fromArray(B.p), hold);
    tt.fromArray(A.t).lerp(tmp.fromArray(B.t), hold);
    let jx = lerp(A.jx, B.jx, hold), jy = lerp(A.jy || 0, B.jy || 0, hold);
    const cut = lerp(A.cut || 0, B.cut || 0, hold);
    // zoom to a cabin hotspot
    const sp = S.spot >= 0 && J.userData.spots[S.spot] ? J.userData.spots[S.spot] : null;
    const wSpot = sp ? cut * (1 - Math.abs(hold - (i === 2 ? 0 : 1)) * 0) : 0;
    tp.sub(tt).multiplyScalar(cam.k * fit).add(tt.multiplyScalar(cam.k));
    if (sp && wSpot > 0.5) { tt.copy(sp); tp.copy(sp).add(tmp.set(3.2, 6.5, 4.2).multiplyScalar(fit > 1 ? 1.5 : 1)); jx *= 0.5; }
    if (narrow) { jx = 0; jy = (i === 0 && hold < 0.5) ? 0.2 : 0.22; }
    tp.x += mouse.sx * 1.6; tp.y -= mouse.sy * 1.0;
    const kd = calm ? 50 : 2.2;
    cam.p.x = damp(cam.p.x, tp.x, kd, dt); cam.p.y = damp(cam.p.y, tp.y, kd, dt); cam.p.z = damp(cam.p.z, tp.z, kd, dt);
    cam.t.x = damp(cam.t.x, tt.x, kd, dt); cam.t.y = damp(cam.t.y, tt.y, kd, dt); cam.t.z = damp(cam.t.z, tt.z, kd, dt);
    cam.jx = damp(cam.jx, jx, 2.5, dt); cam.jy = damp(cam.jy, jy, 2.5, dt); cam.cut = damp(cam.cut, cut, calm ? 50 : 2.4, dt);
    mouse.sx = damp(mouse.sx, mouse.x, 2, dt); mouse.sy = damp(mouse.sy, mouse.y, 2, dt);
    camera.position.copy(cam.p); camera.lookAt(cam.t);
    camera.setViewOffset(st.size.w, st.size.h, -cam.jx * st.size.w, cam.jy * st.size.h, st.size.w, st.size.h);

    // sky, clouds and sun follow the camera
    sky.position.copy(camera.position);
    clouds.position.x = Math.round(camera.position.x / 10) * 10; clouds.position.z = Math.round(camera.position.z / 10) * 10;
    sun.position.copy(U.uSunDir.value).multiplyScalar(60); sun.target.position.set(0, 0, 0);

    // fleet swap: the old jet pulls ahead, the new one slides in from behind and below
    if (swap) {
      swap.t = Math.min(1, swap.t + dt / 2.2);
      const a = swap.t, eo = a * a * a, ei = 1 - Math.pow(1 - a, 3);
      swap.from.position.set(eo * 120, eo * 6, 0);
      swap.to.position.set(lerp(-95, 0, ei), lerp(-5, 0, ei), lerp(6, 0, ei));
      if (swap.t >= 1) { swap.from.visible = false; swap.from.position.set(0, 0, 0); swap = null; }
    }
    // gentle flight motion
    const bob = calm ? 0 : 1;
    jets.forEach((g) => {
      if (!g || !g.visible) return;
      if (!swap || g !== swap.from) g.position.y = (swap && g === swap.to ? g.position.y : 0) + Math.sin(t * 0.7) * 0.12 * bob;
      g.rotation.x = Math.sin(t * 0.43) * 0.012 * bob; g.rotation.z = Math.sin(t * 0.31 + 1) * 0.01 * bob;
      g.userData.fans.forEach((f) => { if (f) f.rotation.x += dt * 40; });
    });

    // roof cut for the cabin shot (a world-space plane through the shown jet)
    const hCut = lerp(40, J.userData.R * 0.3, smoothstep(0.05, 0.9, cam.cut));
    J.updateMatrixWorld();
    clipPlane.normal.set(0, -1, 0); clipPlane.constant = hCut; clipPlane.applyMatrix4(J.matrixWorld);

    // lights: nav always on, beacon and strobes blink, landing lights on at dusk
    blink += dt;
    const night = U.uNight.value, dusk = smoothstep(0.78, 0.9, todK);
    jets.forEach((g) => {
      if (!g || !g.visible) return;
      g.children.forEach((o) => {
        const u = o.userData;
        if (u.nav) o.material.opacity = 0.12 + night * 0.88;
        else if (u.beacon) o.material.opacity = (blink % 1.1) < 0.12 ? 0.5 + night * 0.5 : 0;
        else if (u.strobe) { const b = blink % 1.6; o.material.opacity = (b < 0.05 || (b > 0.16 && b < 0.21)) ? 0.6 + night * 0.4 : 0; }
        else if (u.land) o.material.opacity = dusk;
      });
      g.userData.trailMat.opacity = 0.3 * (1 - smoothstep(0.7, 0.9, todK)) * (1 - cam.cut);
    });
    land.intensity = dusk * 60; land.position.set(J.position.x + J.userData.L * 0.1, J.position.y - 0.4, 0); land.target.position.set(J.position.x + 60, J.position.y - 14, 0);
  });

  // compile everything once up front so the first scroll never hitches
  renderer.compile(scene, camera);
}
