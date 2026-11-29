// FPS benchmark tool for Fighter 2D
// Measures simulation and render performance across resolutions.
// Usage: node tools/ui_tests/fps_bench.js

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { createCanvas, Image } = require('canvas');

const REPO = path.resolve(__dirname, '../..');
const html = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');
const code = html.match(/<script>([\s\S]*)<\/script>/)[1];

async function benchFPS(w, h, frames = 600) {
  const els = {};
  const mkEl = id => ({ id, style: {}, classList: { add(){}, remove(){}, toggle(){} }, appendChild(){}, addEventListener(){}, dataset: {}, textContent: '', value: '', getContext: () => createCanvas(10, 10).getContext('2d'), width: w, height: h, querySelector: () => mkEl('q'), querySelectorAll: () => [] });
  const real = createCanvas(w, h); real.style = {}; els.c = real;
  const doc = { getElementById: id => els[id] || (els[id] = mkEl(id)), querySelectorAll: () => [], querySelector: () => mkEl('q'), addEventListener(){}, createElement: t => t === 'canvas' ? createCanvas(10, 10) : mkEl('x'), documentElement: {} };

  class Img extends Image {
    set src(v) { super.src = String(v).replace('http://x/', REPO + '/'); }
    get src() { return super.src; }
  }

  const sb = {
    document: doc, innerWidth: w, innerHeight: h, devicePixelRatio: 1,
    performance: { now: () => Date.now() },
    requestAnimationFrame: () => {}, matchMedia: () => ({ matches: false }),
    location: { href: 'http://x/', search: '?auto=1' }, URL, URLSearchParams, Math, console,
    fetch: async u => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(path.join(REPO, String(u)), 'utf8')) }),
    Image: Img, setTimeout, clearTimeout, setInterval: () => {}, clearInterval: () => {}, addEventListener(){}
  };
  sb.window = Object.assign(sb, {});
  vm.createContext(sb);
  vm.runInContext(code + '; this.__G = G; this.__Bot = Bot;', sb);

  await new Promise(r => setTimeout(r, 2000));
  const G = sb.__G;
  G.begin('sawit', 'madura', 'hard', 1, 1);
  G.p1.ctrl = new sb.__Bot('hard');

  // Warmup 60 ticks
  for (let i = 0; i < 60; i++) {
    G.tick();
    G.draw();
  }

  const t0 = process.hrtime.bigint();
  for (let i = 0; i < frames; i++) {
    G.tick();
    G.draw();
  }
  const t1 = process.hrtime.bigint();
  const totalMs = Number(t1 - t0) / 1e6;
  const msPerFrame = totalMs / frames;
  const fps = 1000 / msPerFrame;
  return { w, h, frames, totalMs: +totalMs.toFixed(1), msPerFrame: +msPerFrame.toFixed(3), fps: +fps.toFixed(1) };
}

(async () => {
  console.log('Mengukur FPS baseline (600 frame / 10 dtk simulasi)...');
  const b360 = await benchFPS(640, 360, 600);
  console.log('Resolusi 640x360:', `${b360.msPerFrame} ms/frame (${b360.fps} FPS)`);
  const b720 = await benchFPS(1280, 720, 600);
  console.log('Resolusi 1280x720:', `${b720.msPerFrame} ms/frame (${b720.fps} FPS)`);
})().catch(e => { console.error(e); process.exit(1); });
