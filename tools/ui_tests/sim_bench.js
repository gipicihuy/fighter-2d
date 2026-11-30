// Headless bot-vs-bot simulation & 10v10 FPS benchmark for Combat Overhaul
// Usage: node tools/ui_tests/sim_bench.js

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { createCanvas, Image } = require('canvas');

const REPO = path.resolve(__dirname, '../..');
const html = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');
const code = html.match(/<script>([\s\S]*)<\/script>/)[1];

function mulberry32(a) {
  return function() {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

async function createSim(seed = 12345) {
  const els = {};
  const mkEl = id => ({ id, style: {}, classList: { add(){}, remove(){}, toggle(){} }, appendChild(){}, addEventListener(){}, dataset: {}, textContent: '', value: '', getContext: () => createCanvas(10, 10).getContext('2d'), width: 800, height: 450, querySelector: () => mkEl('q'), querySelectorAll: () => [] });
  const real = createCanvas(800, 450); real.style = {}; els.c = real;
  const doc = { getElementById: id => els[id] || (els[id] = mkEl(id)), querySelectorAll: () => [], querySelector: () => mkEl('q'), addEventListener(){}, createElement: t => t === 'canvas' ? createCanvas(10, 10) : mkEl('x'), documentElement: {} };
  class Img extends Image { set src(v) { super.src = String(v).replace('http://x/', REPO + '/'); } get src() { return super.src; } }
  const sb = {
    document: doc, innerWidth: 800, innerHeight: 450, devicePixelRatio: 1,
    performance: { now: () => 0 }, requestAnimationFrame: () => {}, matchMedia: () => ({ matches: false }),
    location: { href: 'http://x/', search: '?auto=1' }, URL, URLSearchParams, Math: Object.create(Math), console,
    fetch: async u => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(path.join(REPO, String(u)), 'utf8')) }),
    Image: Img, setTimeout, clearTimeout, setInterval: () => {}, clearInterval: () => {}, addEventListener(){}
  };
  sb.window = Object.assign(sb, {});
  sb.Math.random = mulberry32(seed);
  vm.createContext(sb);
  vm.runInContext(code + '; this.__G=G; this.__Bot=Bot; this.__COMBAT=COMBAT;', sb);
  await new Promise(r => setTimeout(r, 1500));
  return sb;
}

(async () => {
  const sb = await createSim(12345);
  const G = sb.__G, Bot = sb.__Bot;

  // 1. Hard vs Hard simulation across key pairs
  const pairs = [
    ['default', 'patrick'],
    ['sawit', 'madura'],
    ['bro', 'sawit'],
    ['madura', 'bro'],
    ['hashim', 'sawit'],
    ['hashim', 'madura']
  ];
  const roundsPerPair = 4;
  let totalRounds = 0, koRounds = 0, totalTicks = 0, totalHeals = 0, totalDmg = 0;
  const wins = {};

  console.log('=== SIMULASI BOT VS BOT (HARD vs HARD) ===');
  for (const [a, b] of pairs) {
    wins[a] = wins[a] || { w: 0, l: 0 };
    wins[b] = wins[b] || { w: 0, l: 0 };
    let aWins = 0;
    for (let r = 0; r < roundsPerPair; r++) {
      sb.Math.random = mulberry32(1000 + totalRounds * 77);
      G.begin(a, b, 'hard', 1, 1);
      G.p1.ctrl = new Bot('hard');
      G.koFx = null;
      let ticks = 0;
      while (G.phase !== 'ko' && ticks < 6000) {
        G.tick();
        ticks++;
      }
      totalRounds++;
      totalTicks += ticks;
      totalHeals += (G.p1.healUses || 0) + (G.p2.healUses || 0);
      if (isNaN(G.p1.hp) || isNaN(G.p2.hp)) console.log('NAN HP:', a, b, r, G.p1.hp, G.p2.hp);
      totalDmg += (100 - (G.p1.hp || 0)) + (100 - (G.p2.hp || 0));
      if (G.msg === 'K.O.') koRounds++;
      if (G.winner === G.p1) { aWins++; wins[a].w++; wins[b].l++; }
      else if (G.winner === G.p2) { wins[b].w++; wins[a].l++; }
    }
    console.log(`  ${a} vs ${b}: ${a} menang ${aWins}/${roundsPerPair}`);
  }

  // 2. Normal 1v1 round duration check (default vs patrick, sawit vs madura)
  let normTicks = 0, normRounds = 4;
  for (let r = 0; r < normRounds; r++) {
    sb.Math.random = mulberry32(5000 + r * 31);
    G.begin(r % 2 ? 'default' : 'sawit', r % 2 ? 'patrick' : 'madura', 'normal', 1, 1);
    G.p1.ctrl = new Bot('normal');
    let t = 0;
    while (G.phase !== 'ko' && t < 4000) { G.tick(); t++; }
    normTicks += t;
  }

  console.log('\n=== RINGKASAN METRIK ===');
  console.log('Total ronde (hard):', totalRounds, '| K.O.:', koRounds, `(${Math.round(koRounds / totalRounds * 100)}%)`);
  console.log('Durasi rata-rata (hard):', (totalTicks / totalRounds / 60).toFixed(1), 'dtk');
  console.log('Durasi rata-rata (normal 1v1):', (normTicks / normRounds / 60).toFixed(1), 'dtk');
  console.log('Rata-rata heal terpakai/ronde:', (totalHeals / totalRounds).toFixed(2));
  console.log('DPS gabungan rata-rata:', (totalDmg / (totalTicks / 60)).toFixed(1));
  console.log('Win-rate per karakter:');
  for (const k in wins) {
    const tot = wins[k].w + wins[k].l;
    console.log(`  ${k}: ${wins[k].w}/${tot} (${tot ? Math.round(wins[k].w / tot * 100) : 0}%)`);
  }

  // 3. 10 vs 10 FPS check (640x360, 300 frames)
  G.begin('sawit', 'default', 'hard', 10, 10);
  G.p1.ctrl = new Bot('hard');
  for (let i = 0; i < 60; i++) { G.tick(); G.draw(); }
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 300; i++) { G.tick(); G.draw(); }
  const t1 = process.hrtime.bigint();
  const ms10 = Number(t1 - t0) / 1e6 / 300;
  console.log(`\n10 vs 10 (800x450): ${ms10.toFixed(3)} ms/frame (${(1000 / ms10).toFixed(1)} FPS)`);

  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
