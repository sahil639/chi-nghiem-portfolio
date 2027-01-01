// The Time Loop: Chi's board game on a 3D table.
import * as THREE from './three.module.min.js';
import * as R from './rules.js';
import { PIECES, HEIGHT, COLORS, bounds, paint, icon } from './plants.js';
import SHAPES from './shapes.js';
const root = document.getElementById('boardgame'), url = f => new URL(f, import.meta.url).href, { SEATS, NAME, PLANTS, PLANT_NAME } = R;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, TAU = Math.PI * 2, U = 10 / 1400, CX = -.08, CZ = .1;
const h = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };

/* ---------- the panel around the table ---------- */
const pic = (face, bg) => { const c = document.createElement('canvas'), d = document.createElement('canvas'); c.width = c.height = d.width = d.height = 128; const a = d.getContext('2d'); a.translate(64, 64); a.scale(44, 44); icon(a, face); const g = c.getContext('2d'); g.fillStyle = bg; g.beginPath(); g.arc(64, 64, 64, 0, TAU); g.fill(); g.drawImage(d, 0, 0); return c.toDataURL(); };
const FACE_PIC = R.WHEEL.map(f => pic(f, COLORS[f.c])), PLANT_PIC = Object.fromEntries(SEATS.map(id => [id, Object.fromEntries(PLANTS.map(p => [p, paint(PIECES[id][p], 120, true).toDataURL()]))]));
const face = kind => FACE_PIC[R.WHEEL.findIndex(f => f.kind === kind)];
const POWER = { emma: 'Ngọn lửa soi đường: quay được 1 bước thì có thể đi 2.', jacob: 'Nhìn thấy Hồn Rỗng: con đầu tiên mỗi ngày không hại được cậu.', peregrine: 'Người giữ vòng lặp: vẫn đứng nguyên chỗ khi ngày bắt đầu lại.', golan: 'Kẻ nuôi Hồn Rỗng: giữ lại cây chúng cướp được nếu ông còn thiếu.' };
root.innerHTML = '';
const stage = h('div', 'bg-stage'), canvas = h('canvas', 'bg-canvas'), seats = h('div', 'bg-seats'), panel = h('div', 'bg-panel'), say = h('p', 'bg-say'), acts = h('div', 'bg-acts'), help = h('button', 'bg-help', 'Cách chơi'), sheet = h('div', 'bg-sheet'), flash = h('div', 'bg-flash');
canvas.setAttribute('aria-hidden', 'true'); say.setAttribute('role', 'status'); help.type = 'button'; panel.append(say, acts); stage.append(canvas, flash, seats, panel, help, sheet); root.append(h('div', 'bg-title', '<h2>TRÒ CHƠI CỜ BÀN</h2><p>Bàn cờ là chiếc đồng hồ bỏ túi của cô Peregrine, vẽ thành một khu vườn nhìn từ trên cao. Mỗi mảng màu trên vành đồng hồ ứng với một loài cây, còn các nhân vật đứng trên bàn như những tấm bìa cắt tay. Sắc cam, xanh lá và hồng tím nổi bật trên nền mận sẫm để người chơi luôn thấy rõ đường đi.</p>'), stage);
const card = {}; for (const id of SEATS) { const c = card[id] = h('div', 'bg-seat', `<span class="bg-face" style="background-image:url(${url(`../img/t_${id}.webp`)})"></span><span class="bg-who"><b>${NAME[id]}</b><i></i></span><span class="bg-slots">${PLANTS.map(p => `<img data-p="${p}" src="${PLANT_PIC[id][p]}" alt="">`).join('')}</span>`); seats.append(c); }
const button = (html, on, cls = '') => { const b = h('button', cls, html); b.type = 'button'; b.onclick = on; return b; };

/* ---------- the table ---------- */
const ren = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 1, 90), world = new THREE.Group(); scene.add(world); scene.background = new THREE.Color('#4b2743'); scene.fog = new THREE.Fog('#4b2743', 24, 52);
const sun = new THREE.DirectionalLight('#fff3dc', 2.3); sun.position.set(-7, 13, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 2, far: 32 }); const front = new THREE.DirectionalLight('#fff1e0', 1.15); front.position.set(1, 5, 12); scene.add(sun, front, new THREE.HemisphereLight('#fff6ff', '#8f6b80', 1.75));
const loader = new THREE.TextureLoader(), tex = (f, cb) => { const t = loader.load(url('img/' + f), cb); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }, mat = (o) => new THREE.MeshLambertMaterial(o), ctex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const mesh = (g, m, cast = true, get = true) => { const q = new THREE.Mesh(g, m); q.castShadow = cast; q.receiveShadow = get; return q; };
const table = tex('table.webp'); table.wrapS = table.wrapT = THREE.RepeatWrapping; table.repeat.set(9, 26);
const floor = mesh(new THREE.PlaneGeometry(120, 120), mat({ map: table }), false); floor.rotation.x = -Math.PI / 2; floor.position.y = -.5; world.add(floor);
const slab = mesh(new THREE.BoxGeometry(10, .46, 10), [0, 1, 2, 3, 4, 5].map(i => mat({ color: i === 2 ? '#1e2a10' : '#5d6430' }))); slab.position.y = -.235; world.add(slab);
const face0 = mesh(new THREE.PlaneGeometry(10, 10), mat({ map: tex('board.webp') }), false); face0.rotation.x = -Math.PI / 2; world.add(face0);

const EDGE = '#8e9556';
function cutout(o, holes, H, w0, map, edge, depth) {             // flat art turned into a piece of thick card, standing on y = 0
  const [x0, y0, x1, y1] = w0, k = H / (y1 - y0), mx = (x0 + x1) / 2, pts = a => { const r = []; for (let i = 0; i < a.length; i += 2) r.push(new THREE.Vector2((a[i] - mx) * k, (y1 - a[i + 1]) * k)); return r; };
  const s = new THREE.Shape(pts(o)); for (const q of holes) s.holes.push(new THREE.Path(pts(q)));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 1 }), p = g.attributes.position, uv = g.attributes.uv, W = (x1 - x0) * k; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + .5, p.getY(i) / H);
  g.translate(0, 0, -depth / 2); return mesh(g, [mat({ map }), mat({ color: edge })]);
}
const plants = {};
for (const id of SEATS) for (const kind of PLANTS) {
  const p = PIECES[id][kind], b = bounds(p), map = ctex(paint(p, kind === 'big' ? 512 : 320)), g = new THREE.Group(), H = HEIGHT[kind], d = kind === 'big' ? .11 : .08;
  const a = cutout(p.o, [], H, b, map, EDGE, d), c = cutout(p.o, [], H * .985, b, map, EDGE, d); c.rotation.y = Math.PI / 2; g.add(a, c); g.rotation.y = .38; world.add(g); (plants[id] ||= {})[kind] = g;
}
const side = { emma: [-1, -1], jacob: [1, -1], peregrine: [-1, 1], golan: [1, 1] };
const WAIT = { emma: { big: [-6.7, -2.6], small: [-6.3, -.75], bush: [-7.5, -.7] }, jacob: { big: [6.7, -2.6], small: [6.3, -.75], bush: [7.5, -.7] }, peregrine: { big: [-6.9, 1.9], small: [-6.6, 3.7], bush: [-7.8, 3.6] }, golan: { big: [7.3, 1.5], small: [6.5, 2.6], bush: [8, 3] } };
const BED = { big: [1.35, 1.15], small: [.72, 2.05], bush: [2.35, .72] };
const bed = (id, k) => { const [sx, sz] = side[id], [x, z] = BED[k]; return new THREE.Vector3(CX + sx * x, 0, CZ + sz * z + (sz < 0 ? -.05 : .1)); }, waitAt = (id, k) => new THREE.Vector3(WAIT[id][k][0], -.5, WAIT[id][k][1]);

const wood = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#a27c4f'; g.fillRect(0, 0, 256, 64); let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 420; i++) { g.fillStyle = r() > .45 ? `rgba(60,36,16,${.15 + r() * .5})` : 'rgba(226,190,140,.35)'; g.fillRect(r() * 256, r() * 64, 1 + r() * 2, 5 + r() * 26); } return ctex(c); })();
const pawns = {}, HOME = { emma: [-4.2, -3.75], jacob: [4.2, -3.75], peregrine: [-4.2, 3.9], golan: [4.05, 2.9] };
for (const id of SEATS) {
  const s = SHAPES[id], g = new THREE.Group(), body = cutout(s.o, s.H, 2.0, [0, 0, s.w, s.h], tex(id + '.webp'), '#39462a', .1); body.position.y = .24; const log = mesh(new THREE.CylinderGeometry(.33, .35, .26, 22), [mat({ map: wood }), mat({ color: '#c9a274' }), mat({ color: '#c9a274' })]); log.position.y = .13; g.add(log, body); g.userData.body = body; world.add(g); pawns[id] = g;
}
const coin = mesh(new THREE.CylinderGeometry(.42, .42, .08, 36), [mat({ color: '#a97b1c' }), mat({ color: '#f3cf45' }), mat({ color: '#f3cf45' })]); world.add(coin);
const bombG = new THREE.Group(); { const s = SHAPES.bomb, t = tex('bomb.webp'); for (const a of [0, Math.PI / 2]) { const m = cutout(s.o, [], 1.25, [0, 0, s.w, s.h], t, '#7c6a33', .09); m.rotation.y = a; bombG.add(m); } bombG.rotation.y = .5; world.add(bombG); }
const arm = (() => { const s = SHAPES.tentacle, m = cutout(s.o, [], 2.7, [0, 0, s.w, s.h], tex('tentacle.webp'), '#2a1d33', .1); m.visible = false; world.add(m); return m; })();

/* spinner */
const spin = new THREE.Group(), R0 = 1.55; world.add(spin);
{ const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.translate(512, 512);
  R.WHEEL.forEach((f, i) => { const a = i * TAU / 8 - TAU / 4; g.fillStyle = COLORS[f.c]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 512, a, a + TAU / 8); g.fill(); });
  let s = 9; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 9000; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,240,.10)' : 'rgba(20,20,10,.10)'; g.fillRect(r() * 1024 - 512, r() * 1024 - 512, 2 + r() * 4, 2 + r() * 2); }
  g.strokeStyle = 'rgba(255,250,230,.75)'; g.lineWidth = 4; for (let i = 0; i < 4; i++) { const a = i * TAU / 8; g.beginPath(); g.moveTo(-512 * Math.cos(a), -512 * Math.sin(a)); g.lineTo(512 * Math.cos(a), 512 * Math.sin(a)); g.stroke(); }
  R.WHEEL.forEach((f, i) => { const d = document.createElement('canvas'); d.width = d.height = 256; const q = d.getContext('2d'); q.translate(128, 128); q.scale(96, 96); icon(q, f); g.save(); g.rotate((i + .5) * TAU / 8); g.drawImage(d, -128, -484); g.restore(); });
  g.strokeStyle = '#5c2743'; g.lineWidth = 18; g.beginPath(); g.arc(0, 0, 503, 0, TAU); g.stroke();
  const disc = mesh(new THREE.CylinderGeometry(R0, R0, .2, 64), [mat({ color: '#6f7a3a' }), mat({ color: '#3a4420' }), mat({ color: '#3a4420' })]), top = mesh(new THREE.CircleGeometry(R0, 64), mat({ map: ctex(c) }), false); top.rotation.x = -Math.PI / 2; top.position.y = .102; spin.add(disc, top); spin.userData.hit = disc; }
const arrow = (() => { const s = new THREE.Shape([[-.05, .22], [-.05, -.82], [-.2, -.72], [0, -1.18], [.2, -.72], [.05, -.82], [.05, .22]].map(p => new THREE.Vector2(p[0], -p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: .07, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const m = mesh(g, mat({ color: '#6b1533' })); m.position.y = .16; const pin = mesh(new THREE.CylinderGeometry(.11, .11, .2, 20), mat({ color: '#e9cf8f' })); pin.position.y = .06; m.add(pin); spin.add(m); return m; })();

/* the twelve hours */
const angle = t => -Math.PI / 2 + (t - .5) * TAU / 12, hours = [];
for (let i = 1; i <= 12; i++) {
  const pad = (i === 1 ? .14 : .025), end = i === 12 ? .14 : .025, a0 = -angle(i) - TAU / 24 + end, g = new THREE.RingGeometry(2.86, 3.5, 20, 1, a0, TAU / 12 - pad - end); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: COLORS[R.plantAt(i)], transparent: true, opacity: 0, depthWrite: false })); m.position.set(CX, .02, CZ); m.visible = false; m.userData.hour = i; world.add(m); hours[i] = m;
}
const spot = (hour, n, of) => { const a = angle(hour) + (of > 1 ? (n - (of - 1) / 2) * .16 : 0), r = 3.18 + (of > 2 ? (n % 2 ? .16 : -.16) : 0); return new THREE.Vector3(CX + Math.cos(a) * r, 0, CZ + Math.sin(a) * r); };

/* ---------- time: everything waits while the game is off screen ---------- */
const jobs = new Set(); let gen = 0, speed = 1, seen = false, clock = 0; class Stop extends Error {}
const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, out = t => 1 - (1 - t) ** 3, back = t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2, clamp = t => Math.max(0, Math.min(1, t));
const run = (sec, f = () => { }, own = gen) => new Promise((yes, no) => { jobs.add({ t: 0, sec: Math.max(.001, sec), f, yes, no, own }); }), nap = s => run(s);
let ask = null; const answer = v => { if (ask) { const a = ask; ask = null; a.yes(v); } }, wait = () => new Promise((yes, no) => { ask = { yes, no, own: gen }; });
const guard = own => { if (own !== gen) throw new Stop(); };

/* ---------- moving the pieces ---------- */
let G = null; const grab = m => m.position.clone();
const place = (id, hop = .3) => Promise.all(SEATS.filter(k => G.p[k].pos === G.p[id].pos && G.p[k].pos).map((k, i, l) => { const p = pawns[k], a = grab(p), b = spot(G.p[k].pos, i, l.length); return run(hop, t => { p.position.lerpVectors(a, b, ease(t)); }); }));
async function step(id, d, from) {
  const p = pawns[id], dir = Math.sign(d); let at = from;
  for (let i = 0; i < Math.abs(d); i++) { at += dir; const a = grab(p), b = spot((at - 1 + 12) % 12 + 1, 0, 1); await run(.24, t => { p.position.lerpVectors(a, b, t); p.position.y = Math.sin(t * Math.PI) * .55; p.userData.body.rotation.z = -dir * .12 * Math.sin(t * Math.PI); }); }
}
const home = (id, s = .7) => { const p = pawns[id], a = grab(p), b = new THREE.Vector3(HOME[id][0], 0, HOME[id][1]); return run(s, t => { p.position.lerpVectors(a, b, ease(t)); p.position.y = Math.sin(t * Math.PI) * 1.6; }); };
const fly = (id, kind, b, s = .75) => { const g = plants[id][kind], a = grab(g), r = g.rotation.y; return run(s, t => { g.position.lerpVectors(a, b, ease(t)); g.position.y += Math.sin(t * Math.PI) * 1.7; g.rotation.y = .38 + (calm ? 0 : TAU * ease(t)); const q = t > .85 ? 1 - .12 * Math.sin((t - .85) / .15 * Math.PI) : 1; g.scale.set(1 / q, q, 1 / q); }); };
const DROP = [3.6, 2.85, 2.1, 1.4]; let bombY = DROP[0], shake = 0;
const coinTo = id => { const a = grab(coin), b = new THREE.Vector3(HOME[id][0] + side[id][0] * -.0, .05, HOME[id][1] + (side[id][1] < 0 ? .95 : -.95)); return run(.35, t => { coin.position.lerpVectors(a, b, ease(t)); coin.position.y = .05 + Math.sin(t * Math.PI) * .7; coin.rotation.x = calm ? 0 : TAU * t; }); };
async function whirl(quick) { const i = Math.floor(Math.random() * 8), a = arrow.rotation.y, end = -(i + .5 + (Math.random() - .5) * .7) * TAU / 8, turns = calm ? 0 : quick ? 2 : 4; const b = end - TAU * (turns + Math.ceil((end - a) / TAU)); await run(calm ? .3 : quick ? .95 : 1.7, t => { arrow.rotation.y = a + (b - a) * out(t); }); arrow.rotation.y = end; return i; }

const bits = []; { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, .16, 0, -.1, -.1, 0, .12, -.08, 0], 3)); g.computeVertexNormals(); for (let i = 0; i < 46; i++) { const m = mesh(g, new THREE.MeshBasicMaterial({ color: ['#ff9533', '#f3cf45', '#93bb4d', '#9d0f55', '#4bb3a0'][i % 5], side: THREE.DoubleSide }), false, false); m.visible = false; world.add(m); bits.push(m); } }
const burst = (x, y, z, pow = 1) => run(1.5, t => { bits.forEach((m, i) => { const a = i * 2.4, r = (.6 + (i * .618 % 1) * 4.2) * out(t) * pow; m.visible = t < 1; m.position.set(x + Math.cos(a) * r, Math.max(.05, y + (1 + i % 5 * .5) * 2.4 * t * pow - 6 * t * t), z + Math.sin(a) * r); m.rotation.set(t * 9 + i, t * 7, i); m.scale.setScalar(1.4 * (1 - t * .6)); }); }).catch(() => {});

/* ---------- the turn ---------- */
const plantWord = p => `<em class="c-${p}">${PLANT_NAME[p]}</em>`, you = id => G.p[id].human, A = id => `<b>${NAME[id]}</b>`;
function show() { for (const id of SEATS) { const q = G.p[id], c = card[id]; c.classList.toggle('now', !G.winner && R.current(G) === id); c.querySelector('i').textContent = q.human ? (solo() ? 'Bạn' : 'Người chơi') : 'Máy'; for (const im of c.querySelectorAll('img')) im.classList.toggle('on', q.grown.includes(im.dataset.p)); c.setAttribute('aria-label', `${NAME[id]}: ${q.grown.map(p => PLANT_NAME[p]).join(', ') || 'chưa trồng được cây nào'}`); } }
const solo = () => SEATS.filter(k => G.p[k].human).length === 1, tell = (s, img) => { say.innerHTML = (img ? `<img src="${img}" alt="">` : '') + `<span>${s}</span>`; };
const act = (...b) => { const had = panel.contains(document.activeElement); acts.replaceChildren(...b); if (had && b[0]) b[0].focus({ preventScroll: true }); };
let hot = null, beds = null;                                       // what may be tapped on the table right now
async function choose(id, list) {
  hot = new Map(list.map(m => [m.hour, m])); for (const m of list) hours[m.hour].visible = true;
  act(...list.map(m => button(m.wins ? '<b>Vượt số 12 và thắng</b>' : `<b>${m.d > 0 ? '+' : '−'}${Math.abs(m.d)}</b> ${G.p[id].grown.includes(R.plantAt(m.hour)) ? '<s>' + PLANT_NAME[R.plantAt(m.hour)] + '</s>' : plantWord(R.plantAt(m.hour))}`, () => answer(m), m.wins ? 'go' : 'opt')));
  try { return await wait(); } finally { hot = null; hours.forEach(m => { m.visible = false; }); act(); }
}
async function turn(own) {
  const id = R.current(G), me = you(id); show(); await coinTo(id); guard(own);
  if (me) { tell(`${A(id)}, đến lượt bạn. ${R.full(G.p[id]) ? 'Vườn đã đủ cây: hãy vượt qua núm đồng hồ ở số 12!' : 'Hãy quay vòng số.'}`); act(button('Quay', () => answer(1), 'go')); await wait(); act(); } else tell(`${A(id)} đang quay…`);
  const i = await whirl(!me); guard(own); const f = R.WHEEL[i], img = FACE_PIC[i]; G.spins++;
  if (f.kind === 'walk' || f.kind === 'clock') {
    const list = R.moves(G, id, f); let m = list[0];
    tell(f.kind === 'walk' ? `${A(id)}: ${list.length > 1 ? '1 bước, hoặc 2 bước nhờ ánh lửa' : f.n + ' bước'}.` : `${A(id)} vặn đồng hồ${me ? ': tiến hoặc lùi tối đa 3 giờ' : ''}.`, img);
    if (list.length > 1) { if (me) m = await choose(id, list); else { await nap(.5); m = R.pick(G, id, list); } } else await nap(me ? .45 : .3); guard(own);
    const from = G.p[id].pos, r = R.move(G, id, m); await step(id, r.won ? 13 - from : m.d, from); guard(own);
    if (r.won) return win(id, own);
    await place(id, .16); guard(own);
    if (r.grew) { tell(`${A(id)} trồng được một ${plantWord(r.plant)}.${R.full(G.p[id]) ? ' Vườn đã đủ cây!' : ''}`, img); await fly(id, r.plant, bed(id, r.plant)); show(); await nap(me ? .5 : .25); } else { tell(`${A(id)} đã có ${plantWord(r.plant)} rồi.`, img); await nap(.55); }
  } else if (f.kind === 'bomb') {
    const left = R.BOMB_STEPS - G.bomb - 1, hit = R.bomb(G); tell(hit ? 'Bom rơi trúng rồi!' : `Quả bom rơi xuống gần hơn. ${left === 1 ? 'Thêm một nấc nữa là ngày bắt đầu lại!' : 'Còn ' + left + ' nấc nữa là ngày bắt đầu lại.'}`, img);
    const y = bombY, to = hit ? -.2 : DROP[G.bomb]; await run(hit ? .45 : .7, t => { bombY = y + (to - y) * (hit ? t * t : back(t)); }); guard(own);
    if (hit) {
      bombG.visible = false; if (!calm) { shake = 1; flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on'); } burst(0, .2, -2.6);
      tell('<b>Vòng lặp bắt đầu lại.</b> Mọi người chạy về nhà và mất cây mới trồng nhất. Cô Peregrine vẫn đứng nguyên chỗ.', img);
      await Promise.all(hit.flatMap(q => [q.from && q.id !== 'peregrine' ? home(q.id) : null, q.lost ? fly(q.id, q.lost, waitAt(q.id, q.lost), .9) : null]).filter(Boolean)); show(); await nap(1.3); guard(own); bombG.visible = true; await run(.6, t => { bombY = 7 + (DROP[0] - 7) * ease(t); });
    } else await nap(me ? .6 : .35);
  } else {
    const t = R.targets(G, id);
    if (!t.length) { tell(`${A(id)} gọi Hồn Rỗng, nhưng chưa vườn nào có gì để ăn.`, img); await nap(.8); }
    else {
      let k; if (me) { tell(`${A(id)}, thả Hồn Rỗng: nó sẽ phá vườn của ai?`, img); beds = t; act(...t.map(q => button(`${NAME[q]} <small>${G.p[q].ward ? 'cậu ấy sẽ nhìn thấy nó' : 'mất ' + PLANT_NAME[G.p[q].grown.at(-1)]}</small>`, () => answer(q), 'opt'))); try { k = t.length > 1 || me ? await wait() : t[0]; } finally { beds = null; act(); } } else { tell(`${A(id)} gọi Hồn Rỗng…`, img); await nap(.45); k = R.pickTarget(G, id, t); } guard(own);
      const last = G.p[k].grown.at(-1), r = R.hollow(G, id, k), b = bed(k, last); arm.visible = true; arm.position.set(b.x + .75, 0, b.z + .25);
      await run(.55, q => { arm.scale.set(1, Math.max(.01, back(q)), 1); arm.rotation.z = .25 * Math.sin(q * 5); });
      if (r.blocked) { tell(`${A('jacob')} nhìn thấy Hồn Rỗng và đuổi nó đi.`, img); await run(.4, q => { arm.rotation.z = .12 * Math.sin(q * 40) * (1 - q); }); }
      else { tell(`Hồn Rỗng cướp mất ${plantWord(r.plant)} của ${NAME[k]}.` + (r.kept ? ` ${A('golan')} đem về trồng trong vườn mình!` : ''), img); await Promise.all([fly(k, r.plant, waitAt(k, r.plant)), r.kept ? fly('golan', r.plant, bed('golan', r.plant)) : null]); show(); }
      await run(.4, q => { arm.scale.y = Math.max(.01, 1 - q); }); arm.visible = false; await nap(.35);
    }
  }
  guard(own); G.turn++;
}
async function win(id, own) {
  show(); tell(`<b>${you(id) && solo() ? 'Bạn đã thắng!' : NAME[id] + ' chiến thắng!'}</b> Khu vườn đã lớn và vòng lặp được an toàn.`); const p = pawns[id], a = grab(p), b = new THREE.Vector3(CX, .02, -2.2);
  await run(.6, t => { p.position.lerpVectors(a, b, ease(t)); p.position.y = Math.sin(t * Math.PI) * 1.2; }); guard(own); act(button('Chơi lại', () => begin(SEATS.filter(k => G.p[k].human)), 'go'), button('Đổi người chơi', setup, 'opt'));
  burst(CX, .6, -2.2, .8); await run(2.4, t => { p.position.y = Math.abs(Math.sin(t * Math.PI * 4)) * .5 * (1 - t); if (!calm) p.rotation.y = TAU * 2 * ease(t); });
}
function reset() {
  gen++; for (const j of jobs) j.no(new Stop()); jobs.clear(); if (ask) { ask.no(new Stop()); ask = null; } bits.forEach(m => { m.visible = false; }); arm.visible = false; bombG.visible = true; bombY = DROP[0]; shake = 0; hours.forEach(m => { m.visible = false; });
  for (const id of SEATS) { pawns[id].position.set(HOME[id][0], 0, HOME[id][1]); pawns[id].rotation.y = 0; pawns[id].userData.body.rotation.z = 0; for (const k of PLANTS) { plants[id][k].position.copy(waitAt(id, k)); plants[id][k].scale.setScalar(1); plants[id][k].rotation.y = .38; } }
}
async function begin(humans) {
  reset(); const own = gen; G = R.newGame(humans); G.turn = SEATS.indexOf(humans[0]); sheet.hidden = true; stage.classList.add('playing'); act(); fit();
  try { while (!G.winner) await turn(own); } catch (e) { if (!(e instanceof Stop)) { console.error(e); throw e; } }
}

/* ---------- the opening card and the rules ---------- */
const chosen = new Set(['emma']);
function setup() {
  reset(); G = R.newGame([]); stage.classList.remove('playing'); sheet.hidden = false; sheet.className = 'bg-sheet'; sheet.replaceChildren(h('div', 'bg-card')); const c = sheet.firstChild;
  c.append(h('h3', '', 'Vòng Lặp Thời Gian'), h('p', '', 'Hãy trồng một bụi cây, một cây nhỏ và một cây lớn trong vườn của bạn. Sau đó, hãy là người đầu tiên vượt qua núm đồng hồ ở số 12, trước khi bom rơi và ngày bắt đầu lại.'), h('p', 'bg-pick', 'Bạn là ai? Chọn nhiều nhân vật để chơi chung trên màn hình này.'));
  const row = h('div', 'bg-cast'), go = button('Bắt đầu chơi', () => begin(SEATS.filter(k => chosen.has(k))), 'go');
  for (const id of SEATS) { const b = button(`<img src="${url(`../img/t_${id}.webp`)}" alt=""><b>${NAME[id]}</b><small>${POWER[id]}</small>`, () => { chosen.has(id) ? chosen.delete(id) : chosen.add(id); b.setAttribute('aria-pressed', chosen.has(id)); go.disabled = !chosen.size; }); b.setAttribute('aria-pressed', chosen.has(id)); row.append(b); }
  c.append(row, go);
}
help.onclick = () => {
  const old = [sheet.hidden, [...sheet.childNodes]], close = () => { sheet.replaceChildren(...old[1]); sheet.hidden = old[0]; help.hidden = false; help.focus({ preventScroll: true }); }; help.hidden = true; sheet.hidden = false;
  const c = h('div', 'bg-card bg-rules', `<h3>Cách chơi</h3><p>Bàn cờ là chiếc đồng hồ bỏ túi của cô Peregrine. Màu của mỗi giờ cho biết ở đó mọc cây gì: ${plantWord('bush')}, ${plantWord('small')} hay ${plantWord('big')}.</p><ul><li><img src="${face('walk')}" alt=""><span><b>Dấu chân.</b> Đi 1, 2 hoặc 3 giờ. Dừng ở loài cây bạn còn thiếu thì cây ấy mọc trong vườn của bạn.</span></li><li><img src="${face('clock')}" alt=""><span><b>Đồng hồ.</b> Tiến hoặc lùi tối đa 3 giờ, tùy bạn chọn.</span></li><li><img src="${face('hollow')}" alt=""><span><b>Hồn Rỗng.</b> Thả nó đi ăn cây mới trồng nhất của một người.</span></li><li><img src="${face('bomb')}" alt=""><span><b>Bom.</b> Bom rơi xuống một nấc. Đến nấc thứ tư, vòng lặp bắt đầu lại: mọi người chạy về nhà và mất cây mới trồng nhất.</span></li></ul><p><b>Để thắng:</b> trồng đủ ba loại cây, rồi là người đầu tiên vượt qua núm đồng hồ ở số 12.</p>`);
  c.append(button('Đã hiểu', close, 'go')); sheet.replaceChildren(c); c.querySelector('.go').focus({ preventScroll: true });
};

/* ---------- tapping the table ---------- */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(9, 9), aim = e => { const r = canvas.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); };
function under() {
  if (!ask) return null; ray.setFromCamera(ptr, cam);
  if (hot) { const q = ray.intersectObjects([...hot.keys()].map(k => hours[k]))[0]; return q ? () => answer(hot.get(q.object.userData.hour)) : null; }
  if (beds) { const q = ray.intersectObject(face0)[0]; if (!q || Math.hypot(q.point.x - CX, q.point.z - CZ) > 2.9) return null; const k = SEATS.find(s => side[s][0] === (q.point.x < CX ? -1 : 1) && side[s][1] === (q.point.z < CZ ? -1 : 1)); return beds.includes(k) ? () => answer(k) : null; }
  return G && !G.winner && ray.intersectObject(spin.userData.hit)[0] ? () => answer(1) : null;
}
canvas.addEventListener('click', e => { aim(e); under()?.(); }); canvas.addEventListener('pointermove', e => { aim(e); canvas.style.cursor = under() ? 'pointer' : ''; });

/* ---------- camera ---------- */
let dist = 24, look = 0, el = .8, W = 0, H = 0; const eye = new THREE.Vector3(), V = new THREE.Vector3();
function fit() {
  const w = stage.clientWidth, hh = stage.clientHeight; if (!w || !hh) return; W = w; H = hh; ren.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); ren.setSize(w, hh, false);
  const wide = w / hh > 1.05, top = seats.offsetHeight + 22, bot = wide ? 92 : Math.max(150, panel.offsetHeight) + 14, pts = wide ? [[-8, -.5, 3.6], [8.4, -.5, 3.2], [-7.4, 1.8, -2.7], [7.4, 1.8, -2.7], [0, 4.5, -2.9], [-5, 0, 5], [5.3, 0, 6.9]] : [[-5, 0, 5], [5, 0, 5], [-5, 1.8, -4], [5, 1.8, -4], [0, 4.5, -2.9], [0, 0, 7.6]];
  spin.position.set(wide ? 5.35 : 3.1, wide ? -.05 : -.2, wide ? 5.15 : 5.95); spin.rotation.x = .12; el = wide ? .74 : .86; cam.aspect = w / hh; const yLim = (hh - top - bot) / hh; cam.setViewOffset(w, hh, 0, -(top - bot) / 2, w, hh);
  const plain = new THREE.PerspectiveCamera(cam.fov, cam.aspect, 1, 90); let lo = 8, hi = 60; look = 0;
  for (let n = 0; n < 22; n++) { dist = (lo + hi) / 2; let mx = 0, my = 0; for (let q = 0; q < 6; q++) { plain.position.set(0, Math.sin(el) * dist, look + Math.cos(el) * dist); plain.lookAt(0, 0, look); plain.updateMatrixWorld(); plain.updateProjectionMatrix(); let a = 9, b = -9; mx = 0; for (const p of pts) { V.set(...p).project(plain); mx = Math.max(mx, Math.abs(V.x)); a = Math.min(a, V.y); b = Math.max(b, V.y); } my = (b - a) / 2; look -= (a + b) / 2 * dist * .32; } if (mx > .97 || my > yLim) lo = dist; else hi = dist; }
  dist = hi; scene.fog.near = dist + 3; scene.fog.far = dist + 26; cam.updateProjectionMatrix();
}
new ResizeObserver(fit).observe(stage); new ResizeObserver(() => { if (Math.abs(panel.offsetHeight - (fit.p || 0)) > 40) { fit.p = panel.offsetHeight; fit(); } }).observe(panel);
new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; }, { threshold: .05 }).observe(stage);
const drift = new THREE.Vector2(); let prev = 0;
function tick(dt) {
  clock += dt; const d = sheet.hidden ? dt * speed : 0; for (const j of [...jobs]) { if (!jobs.has(j)) continue; j.t = Math.min(1, j.t + d / j.sec); j.f(j.t); if (j.t >= 1) { jobs.delete(j); j.own === gen ? j.yes() : j.no(new Stop()); } }
  bombG.position.set(CX, bombY + (calm ? 0 : .07 * Math.sin(clock * 1.7)), -2.85); bombG.rotation.x = Math.PI * 0; if (!calm) bombG.rotation.y = .5 + .25 * Math.sin(clock * .8);
  for (const m of hours) if (m && m.visible) m.material.opacity = .55 + .22 * Math.sin(clock * 5);
  shake = Math.max(0, shake - dt * 1.6); drift.lerp(calm || ptr.x === 9 ? V2 : ptr, Math.min(1, dt * 2.5)); const s = shake * shake * .35, az = drift.x * .09, e = el - drift.y * .035;
  eye.set(Math.sin(az) * Math.cos(e) * dist + s * Math.sin(clock * 71), Math.sin(e) * dist + s * Math.sin(clock * 57), look + Math.cos(az) * Math.cos(e) * dist); cam.position.copy(eye); cam.lookAt(0, 0, look); for (const id of SEATS) if (!G?.winner) pawns[id].rotation.y = az;
}
const V2 = new THREE.Vector2();
requestAnimationFrame(function loop(now) { requestAnimationFrame(loop); const dt = Math.min(.05, (now - prev) / 1000 || 0); prev = now; if (!seen) return; tick(dt); ren.render(scene, cam); });
setup(); fit(); root.classList.add('ready');
window.loopGame = { get G() { return G; }, begin, setup, answer, fast: v => { speed = v; }, asking: () => !!ask, hot: () => hot && [...hot.values()], beds: () => beds, info: () => ren.info.render, cam, spot, force: null };
