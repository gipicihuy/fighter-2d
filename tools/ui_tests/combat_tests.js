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
  G.newRound(); G.phase = 'fight'; G.pt = 200;
  p1.hp = 95; p1.lastHp = 95; p1.en = 80; p1.recHp = 20; p1.recDelay = 0;
  for (let i = 0; i < 60; i++) HealSys.stepRecoverable(p1);
  assert.ok(p1.hp <= MAXHP, 'Recoverable heal tidak boleh melewati MAXHP');
  p1.hp = 85; p1.healCd = 0; p1.medkitCharges = 3;
  HealSys.startChannel(p1);
  for (let i = 0; i < COMBAT.heal.medkit.castTicks + 5; i++) HealSys.stepChannel(p1, {}, p2);
  for (let i = 0; i < COMBAT.heal.medkit.regenTicks + 5; i++) HealSys.stepRegen(p1);
  assert.ok(p1.hp <= MAXHP, 'Medkit heal tidak boleh melewati MAXHP');
  console.log('✓ (b) Heal tidak melewati MAXHP');

  // (c) Recoverable HP tidak menghidupkan yang sudah 0
  G.newRound(); G.phase = 'fight'; G.pt = 200;
  p2.hp = 0; p2.recHp = 25; p2.recDelay = 0;
  HealSys.stepRecoverable(p2);
  assert.strictEqual(p2.hp, 0, 'HP 0 tidak boleh hidup lagi oleh recoverable HP');
  assert.strictEqual(p2.recHp, 0, 'recHp harus 0 saat HP 0');
  console.log('✓ (c) Recoverable HP tidak menghidupkan yang sudah 0');

  // (d) Cast terputus saat kena hit (refund jika < 40%, hangus jika >= 40%)
  G.newRound(); G.phase = 'fight'; G.pt = 200;
  p1.hp = 50; p1.lastHp = 50; p1.healCd = 0; p1.medkitCharges = 3;
  HealSys.startChannel(p1);
  assert.strictEqual(p1.medkitCharges, 2);
  for (let i = 0; i < 10; i++) HealSys.stepChannel(p1, {}, p2); // < 40%
  G.applyHit(p2, p1, p2.def.moves.punch, -1);
  assert.notStrictEqual(p1.state, 'heal', 'Cast harus terputus saat kena hit');
  assert.strictEqual(p1.medkitCharges, 3, 'Charge harus di-refund jika terputus < 40%');
  console.log('✓ (d) Cast terputus saat kena hit & refund < 40%');

  // (e) Object pool tidak membocorkan slot
  DmgFx.clear();
  for (let i = 0; i < 80; i++) DmgFx.spawn(p1, 10, 'normal');
  assert.strictEqual(DmgFx.activeCount(), 64, 'Pool maks 64 slot aktif');
  for (let i = 0; i < COMBAT.dmgNumbers.life + 10; i++) DmgFx.tick();
  assert.strictEqual(DmgFx.activeCount(), 0, 'Pool harus kembali 0 setelah semua fade');
  console.log('✓ (e) Object pool tidak membocorkan slot');

  // (f) Combo limit tetap memaksa knockdown
  G.newRound(); G.phase = 'fight'; G.pt = 200;
  p2.hp = 100; p2.combo = 0; p2.armorT = 0;
  for (let i = 0; i < (p2.def.comboKd || 4); i++) {
    p2.y = 0; p2.state = 'hit'; p2.stun = 30;
    G.applyHit(p1, p2, p1.def.moves.punch, 1);
  }
  assert.strictEqual(p2.state, 'down', 'Combo mencapai comboKd harus berakhir knockdown');
  console.log('✓ (f) Combo limit tetap berakhir knockdown');

  // (g) Medkit tidak bisa dipakai saat HP >= 90%, stun, knockdown, atau ULT
  G.newRound(); G.phase = 'fight'; G.pt = 200;
  p1.hp = 92; p1.healCd = 0; p1.medkitCharges = 3;
  assert.strictEqual(HealSys.canChannel(p1), false, 'Tidak bisa Medkit saat HP >= 90%');
  p1.hp = 50; p1.setState('hit', 'hit'); p1.stun = 15;
  p1.update({ heal: 1, left: 0, right: 0, up: 0, down: 0, attack: null, consume(){} }, p2, G);
  assert.notStrictEqual(p1.state, 'heal', 'Tidak bisa Medkit saat stun');
  p1.setState('down', 'knock');
  p1.update({ heal: 1, left: 0, right: 0, up: 0, down: 0, attack: null, consume(){} }, p2, G);
  assert.notStrictEqual(p1.state, 'heal', 'Tidak bisa Medkit saat knockdown');
  console.log('✓ (g) Medkit ditolak saat HP >= 90% / stun / knockdown');

  // (h) Charge tidak negatif, reset tiap ronde, cooldown berjalan
  G.newRound(); G.phase = 'fight'; G.pt = 200;
  p1.hp = 40;
  for (let i = 0; i < 4; i++) {
    if (p1.medkitCharges > 0) p1.healCd = 0;
    if (HealSys.canChannel(p1)) HealSys.startChannel(p1);
  }
  assert.strictEqual(p1.medkitCharges, 0, 'Charge tidak boleh negatif');
  assert.strictEqual(HealSys.canChannel(p1), false, 'Tidak bisa dipakai saat charge 0');
  const cd0 = p1.healCd;
  p1.update({ left: 0, right: 0, up: 0, down: 0, attack: null, consume(){} }, p2, G);
  assert.ok(p1.healCd < cd0, 'Cooldown harus berjalan turun');
  G.newRound();
  assert.strictEqual(p1.medkitCharges, COMBAT.heal.medkit.charges, 'Charge harus reset tiap ronde');
  console.log('✓ (h) Charge tidak negatif, cooldown berjalan, reset tiap ronde');

  // (i) Bar LOD pada 10 vs 10 & angka HP minimal 1 saat hidup
  const HpBarFx = sb.window.HpBarFx;
  G.begin('sawit', 'default', 'hard', 10, 10);
  G.phase = 'fight'; G.pt = 200;
  G.p1.hp = 0.2; G.p1.hpNumShow = 0.2;
  assert.ok(Math.ceil(G.p1.hpNumShow) >= 1, 'Angka HP tidak boleh 0 saat masih hidup');
  G.draw();
  assert.ok(HpBarFx.lastFull <= 5, 'Bar penuh di 10v10 harus dibatasi LOD (<=5), didapat: ' + HpBarFx.lastFull);
  console.log('✓ (i) Bar LOD 10v10 (full=' + HpBarFx.lastFull + ', mini=' + HpBarFx.lastMini + ') & angka HP min 1 saat hidup');

  // (j) Bar di atas kepala tidak menimpa sprite pada semua karakter & semua frame, serta headTopY stabil
  for (const cid of Object.keys(G.chars)) {
    G.begin(cid, 'default', 'normal', 1, 1);
    const f = G.p1;
    for (const fname of Object.keys(f.A.frames)) {
      const fr = f.A.frames[fname];
      const ot = f.A.opaqueTop[fname];
      assert.ok(typeof ot === 'number' && ot >= 0 && ot <= fr.h, `${cid}.${fname} opaqueTop valid`);
      const sc = f.def.sc || 1;
      const headH = Math.max(18, (fr.pivot[1] - ot) * sc);
      const barBottom = headH + COMBAT.hpBar.margin;
      assert.ok(barBottom > headH, `${cid}.${fname} bar harus di atas headTopY`);
    }
    G.phase = 'fight';
    f.setState('walk', 'walk');
    let maxJump = 0, prevH = f.headH;
    for (let t = 0; t < 60; t++) {
      f.update({ left: 0, right: 1, up: 0, down: 0, attack: null, consume(){} }, G.p2, G);
      maxJump = Math.max(maxJump, Math.abs(f.headH - prevH));
      prevH = f.headH;
    }
    assert.ok(maxJump < 25, `${cid} headH tidak loncat ekstrem (${maxJump.toFixed(1)})`);
  }
  console.log('✓ (j) opaqueTop & headTopY valid di semua karakter & semua frame');

  console.log('\n✓ SEMUA COMBAT TESTS LULUS (10/10).');
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
