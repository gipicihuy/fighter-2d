// Unit & regression tests for Combat Overhaul (Damage Numbers, Heal, Pool, Combo Limit)
// Usage: node tools/ui_tests/combat_tests.js

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { createCanvas, Image } = require('canvas');

const REPO = path.resolve(__dirname, '../..');
const html = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');
const code = html.match(/<script>([\s\S]*)<\/script>/)[1];

async function createEngine() {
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
  vm.createContext(sb);
  vm.runInContext(code + '; this.__G=G; this.__COMBAT=COMBAT; this.__DmgFx=DmgFx; this.__HealSys=HealSys; this.__MAXHP=MAXHP; this.__NEUTRAL=NEUTRAL;', sb);
  await new Promise(r => setTimeout(r, 1500));
  return sb;
}

(async () => {
  const sb = await createEngine();
  const G = sb.__G, DmgFx = sb.__DmgFx, HealSys = sb.__HealSys, MAXHP = sb.__MAXHP, COMBAT = sb.__COMBAT;

  // (a) Damage number tidak pernah muncul bila HP tidak berubah (clamp 1 HP saat blok)
  G.begin('default', 'patrick', 'normal', 1, 1);
  G.phase = 'fight';
  const p1 = G.p1, p2 = G.p2;
  p2.hp = 1; p2.lastHp = 1;
  p2.setState('block', 'block'); p2.y = 0; p2.gm = 100;
  DmgFx.clear();
  G.applyHit(p1, p2, p1.def.moves.punch, 1);
  G.tick();
  assert.strictEqual(p2.hp, 1, 'HP blok clamp tetap 1');
  assert.strictEqual(DmgFx.activeCount(), 0, 'Tidak boleh ada damage number saat HP tidak berubah');
  console.log('✓ (a) Damage number tidak muncul saat HP tidak berubah');

  // (b) Heal tidak melewati MAXHP
  G.newRound(); G.phase = 'fight';
  p1.hp = 95; p1.lastHp = 95; p1.en = 80; p1.recHp = 20; p1.recDelay = 0;
  for (let i = 0; i < 60; i++) HealSys.stepRecoverable(p1);
  assert.ok(p1.hp <= MAXHP, 'Recoverable heal tidak boleh melewati MAXHP');
  p1.hp = 95; p1.healCd = 0; p1.healUses = 0;
  HealSys.startChannel(p1);
  for (let i = 0; i < 80; i++) HealSys.stepChannel(p1, { heal: 1 }, p2);
  assert.ok(p1.hp <= MAXHP, 'Channel heal tidak boleh melewati MAXHP');
  console.log('✓ (b) Heal tidak melewati MAXHP');

  // (c) Recoverable HP tidak menghidupkan yang sudah 0
  G.newRound(); G.phase = 'fight';
  p2.hp = 0; p2.recHp = 25; p2.recDelay = 0;
  HealSys.stepRecoverable(p2);
  assert.strictEqual(p2.hp, 0, 'HP 0 tidak boleh hidup lagi oleh recoverable HP');
  assert.strictEqual(p2.recHp, 0, 'recHp harus 0 saat HP 0');
  console.log('✓ (c) Recoverable HP tidak menghidupkan yang sudah 0');

  // (d) Channel terputus saat kena hit, heal parsial tetap
  G.newRound(); G.phase = 'fight';
  p1.hp = 50; p1.lastHp = 50; p1.en = 60; p1.healCd = 0; p1.healUses = 0;
  HealSys.startChannel(p1);
  for (let i = 0; i < 36; i++) HealSys.stepChannel(p1, { heal: 1 }, p2);
  const partialHp = p1.hp;
  assert.ok(partialHp > 50, 'Heal parsial harus sudah masuk');
  G.applyHit(p2, p1, p2.def.moves.punch, -1);
  assert.notStrictEqual(p1.state, 'heal', 'Channel harus terputus saat kena hit');
  assert.ok(p1.hp < partialHp, 'HP berkurang karena hit');
  console.log('✓ (d) Channel terputus saat kena hit');

  // (e) Object pool tidak membocorkan slot
  DmgFx.clear();
  for (let i = 0; i < 60; i++) DmgFx.spawn(p1, 10, 'normal');
  assert.strictEqual(DmgFx.activeCount(), 48, 'Pool maks 48 slot aktif');
  for (let i = 0; i < COMBAT.dmgNumbers.life + 10; i++) DmgFx.tick();
  assert.strictEqual(DmgFx.activeCount(), 0, 'Pool harus kembali 0 setelah semua fade');
  console.log('✓ (e) Object pool tidak membocorkan slot');

  // (f) Combo limit tetap memaksa knockdown
  G.newRound(); G.phase = 'fight';
  p2.hp = 100; p2.combo = 0; p2.armorT = 0;
  for (let i = 0; i < (p2.def.comboKd || 4); i++) {
    p2.y = 0; p2.state = 'hit'; p2.stun = 30;
    G.applyHit(p1, p2, p1.def.moves.punch, 1);
  }
  assert.strictEqual(p2.state, 'down', 'Combo mencapai comboKd harus berakhir knockdown');
  console.log('✓ (f) Combo limit tetap berakhir knockdown');

  console.log('\n✓ SEMUA COMBAT TESTS LULUS (6/6).');
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
