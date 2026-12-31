// The Time Loop: the rules, with no drawing code, so whole games can be tested.
export const SEATS = ['emma', 'jacob', 'peregrine', 'golan'];
export const NAME = { emma: 'Emma', jacob: 'Jacob', peregrine: 'Miss Peregrine', golan: 'Dr. Golan' };
export const PLANTS = ['bush', 'small', 'big'];                       // the board's rim: orange, green, magenta
export const PLANT_NAME = { bush: 'bush', small: 'small tree', big: 'big tree' };
export const plantAt = h => PLANTS[(h - 1) % 3];
// The spinner, clockwise from the top, in the colours Chi gave it.
export const WHEEL = [
  { kind: 'walk', n: 2, c: 'lime' }, { kind: 'bomb', c: 'magenta' }, { kind: 'clock', c: 'green' }, { kind: 'walk', n: 1, c: 'tan' },
  { kind: 'clock', c: 'lime' }, { kind: 'hollow', c: 'magenta' }, { kind: 'walk', n: 3, c: 'green' }, { kind: 'clock', c: 'tan' },
];
export const BOMB_STEPS = 4;
export const newGame = humans => ({ p: Object.fromEntries(SEATS.map(id => [id, { id, pos: 0, grown: [], ward: id === 'jacob', human: humans.includes(id) }])), turn: 0, bomb: 0, winner: null, spins: 0 });
export const current = g => SEATS[g.turn % 4];
export const full = q => q.grown.length === 3;

// Where a player may go. Emma may turn a single step into two. to: hour 1-12, or 13+ when they pass the crown at 12.
export function moves(g, id, face) {
  const q = g.p[id], at = d => ({ d, to: q.pos + d, hour: q.pos + d > 12 ? q.pos + d - 12 : q.pos + d, wins: full(q) && q.pos + d > 12 });
  if (face.kind === 'walk') return (id === 'emma' && face.n === 1 ? [face.n, face.n + 1] : [face.n]).map(at);
  if (face.kind === 'clock') return [-3, -2, -1, 1, 2, 3].filter(d => q.pos + d >= 1).map(at);
  return [];
}
export function move(g, id, m) {
  const q = g.p[id]; if (m.wins) { q.pos = 0; g.winner = id; return { won: true }; }
  q.pos = m.hour; const plant = plantAt(m.hour), grew = !q.grown.includes(plant); if (grew) q.grown.push(plant); return { plant, grew };
}
export const targets = (g, id) => SEATS.filter(k => k !== id && g.p[k].grown.length);
// Jacob's ward stops the first Hollow of each day. Every Hollow works for Dr. Golan: he keeps what he needs.
export function hollow(g, id, k) {
  if (g.p[k].ward) { g.p[k].ward = false; return { plant: null, blocked: true }; }
  const plant = g.p[k].grown.pop(), kept = k !== 'golan' && !g.p.golan.grown.includes(plant); if (kept) g.p.golan.grown.push(plant); return { plant, kept };
}
// The fourth drop lands: the day starts again. Miss Peregrine alone keeps her place on the watch.
export function bomb(g) {
  if (++g.bomb < BOMB_STEPS) return null; g.bomb = 0; g.p.jacob.ward = true;
  return SEATS.map(id => { const q = g.p[id], from = q.pos; if (id !== 'peregrine') q.pos = 0; return { id, from, lost: q.grown.pop() || null }; });
}
// Computer players
export function pick(g, id, list) {
  const q = g.p[id], score = m => m.wins ? 99 : (full(q) ? m.d * 2 : (q.grown.includes(plantAt(m.hour)) ? 0 : 10) + m.d * .5) + Math.random() * .4;
  return list.map(m => [score(m), m]).sort((a, b) => b[0] - a[0])[0][1];
}
export const pickTarget = (g, id, list) => list.map(k => [g.p[k].grown.length * 13 + g.p[k].pos + Math.random(), k]).sort((a, b) => b[0] - a[0])[0][1];
