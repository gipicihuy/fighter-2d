// Headless bot-vs-bot simulation, Heal Diagnosis & 10v10 FPS benchmark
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

  const pairs = [
    ['default', 'patrick'],
    ['sawit', 'madura'],
    ['bro', 'sawit'],
    ['madura', 'bro'],
    ['hashim', 'sawit'],
    ['hashim', 'madura']
  ];
  const roundsPerPair = 4;
  let totalRounds = 0, koRounds = 0, stallTimeouts = 0, totalTicks = 0, totalDmg = 0;
  let healStarts = 0, healCompletes = 0, healInterrupts = 0, roundsOver20s = 0, roundsWithHealOver20s = 0;
  let totalActiveHealed = 0, totalRecHealed = 0;
  const wins = {};

  function trackRound(ticksLimit = 6000) {
    let ticks = 0;
    let prevState = [G.p1.state, G.p2.state];
    let prevHp = [G.p1.hp, G.p2.hp];
    let rHealStart = 0, rHealComp = 0, rHealInt = 0, rActiveHp = 0, rRecHp = 0;
    while (G.phase !== 'ko' && ticks < ticksLimit) {
      G.tick();
      ticks++;
      const fs = [G.p1, G.p2];
      for (let i = 0; i < 2; i++) {
        const f = fs[i];
        const curSt = f.state;
        const wasHeal = prevState[i] === 'heal' || prevState[i] === 'medkit';
        const isHeal = curSt === 'heal' || curSt === 'medkit';
        if (!wasHeal && isHeal) rHealStart++;
        if (wasHeal && !isHeal) {
          if (curSt === 'hit' || curSt === 'down') rHealInt++;
          else rHealComp++;
        }
        const dHp = f.hp - prevHp[i];
        if (dHp > 0 && G.phase === 'fight') {
          if (isHeal || wasHeal || f.medkitRegenT > 0) rActiveHp += dHp;
          else rRecHp += dHp;
        }
        prevState[i] = curSt;
        prevHp[i] = f.hp;
      }
    }
    return { ticks, rHealStart, rHealComp, rHealInt, rActiveHp, rRecHp };
  }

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
      const res = trackRound(6000);
      totalRounds++;
      totalTicks += res.ticks;
      healStarts += res.rHealStart;
      healCompletes += res.rHealComp;
      healInterrupts += res.rHealInt;
      totalActiveHealed += res.rActiveHp;
      totalRecHealed += res.rRecHp;
      if (res.ticks >= 1200) {
        roundsOver20s++;
        if (res.rHealStart > 0) roundsWithHealOver20s++;
      }
      if (G.msg === 'K.O.') koRounds++;
      else if (G.p1.hp > 60 && G.p2.hp > 60) stallTimeouts++;
      totalDmg += (100 - (G.p1.hp || 0)) + (100 - (G.p2.hp || 0));
      if (G.winner === G.p1) { aWins++; wins[a].w++; wins[b].l++; }
      else if (G.winner === G.p2) { wins[b].w++; wins[a].l++; }
    }
    console.log(`  ${a} vs ${b}: ${a} menang ${aWins}/${roundsPerPair}`);
  }

  // Normal 1v1 round duration check
  let normTicks = 0, normRounds = 4;
  for (let r = 0; r < normRounds; r++) {
    sb.Math.random = mulberry32(5000 + r * 31);
    G.begin(r % 2 ? 'default' : 'sawit', r % 2 ? 'patrick' : 'madura', 'normal', 1, 1);
    G.p1.ctrl = new Bot('normal');
    const res = trackRound(6000);
    normTicks += res.ticks;
  }

  // Mirror matchup: Heal-bot vs No-Heal-bot (default vs default, patrick vs patrick, sawit vs sawit)
  let hBotWins = 0, hBotTotal = 0;
  for (const ch of ['default', 'patrick', 'sawit', 'madura']) {
    for (let r = 0; r < 4; r++) {
      sb.Math.random = mulberry32(9000 + hBotTotal * 53);
      G.begin(ch, ch, 'hard', 1, 1);
      G.p1.ctrl = new Bot('hard');
      G.p2.ctrl = new Bot('hard');
      G.p2.ctrl.noHeal = true;
      const origGet = G.p2.ctrl.get.bind(G.p2.ctrl);
      G.p2.ctrl.get = function(me, foe, g) {
        const inp = origGet(me, foe, g);
        inp.heal = 0;
        return inp;
      };
      trackRound(6000);
      hBotTotal++;
      if (G.winner === G.p1) hBotWins++;
    }
  }

  console.log('\n=== RINGKASAN METRIK & DIAGNOSIS HEAL ===');
  console.log('Total ronde (hard):', totalRounds, '| K.O.:', koRounds, `(${Math.round(koRounds / totalRounds * 100)}%) | Stall timeout (>60% HP): ${stallTimeouts}`);
  console.log('Durasi rata-rata (hard):', (totalTicks / totalRounds / 60).toFixed(1), 'dtk');
  console.log('Durasi rata-rata (normal 1v1):', (normTicks / normRounds / 60).toFixed(1), 'dtk');
  console.log(`Heal dimulai: ${healStarts} (${(healStarts / totalRounds).toFixed(2)}/ronde) | Selesai: ${healCompletes} | Terputus: ${healInterrupts} (${healStarts ? Math.round(healInterrupts / healStarts * 100) : 0}%)`);
  console.log(`Ronde >20 dtk pakai heal: ${roundsWithHealOver20s}/${roundsOver20s} (${roundsOver20s ? Math.round(roundsWithHealOver20s / roundsOver20s * 100) : 0}%)`);
  console.log(`HP pulih aktif/ronde: ${(totalActiveHealed / totalRounds).toFixed(1)} | Recoverable/ronde: ${(totalRecHealed / totalRounds).toFixed(1)}`);
  console.log(`Heal-bot vs No-Heal-bot (mirror): ${hBotWins}/${hBotTotal} (${Math.round(hBotWins / hBotTotal * 100)}%)`);
  console.log('DPS gabungan rata-rata:', (totalDmg / (totalTicks / 60)).toFixed(1));
  console.log('Win-rate per karakter:');
  for (const k in wins) {
    const tot = wins[k].w + wins[k].l;
    console.log(`  ${k}: ${wins[k].w}/${tot} (${tot ? Math.round(wins[k].w / tot * 100) : 0}%)`);
  }

  // 10 vs 10 FPS check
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
