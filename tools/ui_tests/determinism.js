// Determinism regression test for Fighter 2D engine
// Runs 5 match scenarios for 3000 ticks with seeded PRNG (mulberry32).
// Usage:
//   node tools/ui_tests/determinism.js          (generates or verifies baseline.json)
//   node tools/ui_tests/determinism.js --record (records baseline.json)
//   node tools/ui_tests/determinism.js --verify (strictly verifies against baseline.json)

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const { createCanvas, Image } = require('canvas');

const REPO = path.resolve(__dirname, '../..');
const BASELINE_PATH = path.join(__dirname, 'baseline.json');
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

const scenarios = [
  { name: 'sawit_x_madura', p1: 'sawit', p2: 'madura', n: 1, t: 1 },
  { name: 'bro_x_sawit', p1: 'bro', p2: 'sawit', n: 1, t: 1 },
  { name: 'hashim_x_patrick', p1: 'hashim', p2: 'patrick', n: 1, t: 1 },
  { name: 'default_x_bro', p1: 'default', p2: 'bro', n: 1, t: 1 },
  { name: 'sawit_x_madura_n5', p1: 'sawit', p2: 'madura', n: 5, t: 1 }
];

async function runDeterminism() {
  const els = {};
  const mkEl = id => ({ id, style: {}, classList: { add(){}, remove(){}, toggle(){} }, appendChild(){}, addEventListener(){}, dataset: {}, textContent: '', value: '', getContext: () => createCanvas(10, 10).getContext('2d'), width: 800, height: 450, querySelector: () => mkEl('q'), querySelectorAll: () => [] });
  const real = createCanvas(800, 450); real.style = {}; els.c = real;
  const doc = { getElementById: id => els[id] || (els[id] = mkEl(id)), querySelectorAll: () => [], querySelector: () => mkEl('q'), addEventListener(){}, createElement: t => t === 'canvas' ? createCanvas(10, 10) : mkEl('x'), documentElement: {} };

  class Img extends Image {
    set src(v) { super.src = String(v).replace('http://x/', REPO + '/'); }
    get src() { return super.src; }
  }

  const sb = {
    document: doc, innerWidth: 800, innerHeight: 450, devicePixelRatio: 1,
    performance: { now: () => 0 },
    requestAnimationFrame: () => {}, matchMedia: () => ({ matches: false }),
    location: { href: 'http://x/', search: '?auto=1' }, URL, URLSearchParams, Math: Object.create(Math), console,
    fetch: async u => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(path.join(REPO, String(u)), 'utf8')) }),
    Image: Img, setTimeout, clearTimeout, setInterval: () => {}, clearInterval: () => {}, addEventListener(){}
  };
  sb.window = Object.assign(sb, {});
  sb.Math.random = mulberry32(12345);

  vm.createContext(sb);
  vm.runInContext(code + '; this.__G = G; this.__Bot = Bot; this.__bgBuild = bgBuild;', sb);

  await new Promise(r => setTimeout(r, 2000));
  const G = sb.__G;
  const Bot = sb.__Bot;
  const results = { commit: '686e3be' };

  // 1. Background hash
  const bg = sb.__bgBuild();
  const skyData = bg.sky.getContext('2d').getImageData(0, 0, bg.sky.width, bg.sky.height).data;
  const blData = bg.bl.getContext('2d').getImageData(0, 0, bg.bl.width, bg.bl.height).data;
  results.bg_hash = crypto.createHash('sha256').update(skyData).update(blData).digest('hex');

  results.scenarios = {};

  // 2. Gameplay scenarios (3000 ticks each)
  for (const sc of scenarios) {
    sb.Math.random = mulberry32(12345);
    G.begin(sc.p1, sc.p2, 'hard', sc.n, sc.t);
    G.p1.ctrl = new Bot('hard');

    const hasher = crypto.createHash('sha256');
    for (let i = 1; i <= 3000; i++) {
      G.tick();
      if (i % 50 === 0 || i === 3000) {
        const allFighters = [G.p1, ...G.allies, ...G.enemies];
        const stateStr = i + '|rnd:' + G.round + '|phase:' + G.phase + '|' + allFighters.map(f => [
          f.id, f.hp, Math.round(f.en * 10), Math.round(f.x * 10), Math.round(f.y * 10), f.state, f.anim, f.face
        ].join(',')).join(';');
        hasher.update(stateStr);
      }
    }
    const hash = hasher.digest('hex');
    results.scenarios[sc.name] = hash;
  }

  return results;
}

(async () => {
  const isRecord = process.argv.includes('--record') || !fs.existsSync(BASELINE_PATH);
  console.log('Menjalankan determinism test (5 skenario × 3000 tick)...');
  const current = await runDeterminism();

  if (isRecord) {
    fs.writeFileSync(BASELINE_PATH, JSON.stringify(current, null, 2) + '\n');
    console.log('✓ Baseline berhasil dicatat ke:', BASELINE_PATH);
    console.log(JSON.stringify(current, null, 2));
    process.exit(0);
  }

  const baseline = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'));
  let pass = true;

  console.log('\n=== HASIL VERIFIKASI DETERMINISME ===');
  if (current.bg_hash === baseline.bg_hash) {
    console.log('✓ bg_hash identik:', current.bg_hash);
  } else {
    console.error('✗ bg_hash BERBEDA! Target:', baseline.bg_hash, '| Didapat:', current.bg_hash);
    pass = false;
  }

  for (const sc of scenarios) {
    const curHash = current.scenarios[sc.name];
    const baseHash = baseline.scenarios[sc.name];
    if (curHash === baseHash) {
      console.log(`✓ ${sc.name} identik: ${curHash}`);
    } else {
      console.error(`✗ ${sc.name} BERBEDA! Target: ${baseHash} | Didapat: ${curHash}`);
      pass = false;
    }
  }

  if (pass) {
    console.log('\n✓ SEMUA HASH IDENTIK (0 regresi gameplay).');
    process.exit(0);
  } else {
    console.error('\n✗ REGRESI GAMEPLAY TERDETEKSI!');
    process.exit(1);
  }
})().catch(e => {
  console.error('ERROR determinism runner:', e);
  process.exit(1);
});
