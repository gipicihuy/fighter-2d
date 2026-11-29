// Render frame ULT CLASH tanpa browser (VM Node + node-canvas + jam palsu).
// Pasang: npm i canvas     Pakai (dari root repo):
//   P=sawit B=madura AT=6,16,34,60 OUT=/tmp/clash.png node tools/clash_preview.js
// Opsi env: P (karakter pemain), B (musuh), AT (tick yang difoto), OUT (file PNG),
//           VW/VH (ukuran layar, mis. VW=390 VH=844 untuk HP), PX/PY (titik benturan, default 200,55),
//           AX/BX (posisi x tiap karakter, default 170 & 330)
const fs=require('fs'),vm=require('vm'),path=require('path');
const {createCanvas,Image,loadImage}=require('canvas');
const REPO=path.resolve(__dirname,'..'),E=process.env;
const code=fs.readFileSync(path.join(REPO,'index.html'),'utf8').match(/<script>([\s\S]*)<\/script>/)[1];
const els={};
const mkEl=id=>({id,style:{},classList:{add(){},remove(){},toggle(){}},appendChild(){},addEventListener(){},dataset:{},textContent:'',value:'',getContext:()=>({}),width:0,height:0,querySelector:()=>mkEl('q'),querySelectorAll:()=>[]});
const real=createCanvas(800,450);real.style={};els.c=real;
const doc={getElementById:id=>els[id]||(els[id]=mkEl(id)),querySelectorAll:()=>[],querySelector:()=>mkEl('q'),addEventListener(){},createElement:t=>t==='canvas'?createCanvas(10,10):mkEl('x'),documentElement:{}};
globalThis.__clock=0;
class Img extends Image{set src(v){super.src=String(v).replace('http://x/',REPO+'/')}get src(){return super.src}}
const sb={document:doc,innerWidth:+E.VW||800,innerHeight:+E.VH||450,devicePixelRatio:1,performance:{now:()=>globalThis.__clock},requestAnimationFrame(){},matchMedia:()=>({matches:false}),
 location:{href:'http://x/',search:'?auto=1&p='+(E.P||'sawit')+'&b='+(E.B||'madura')},URL,URLSearchParams,Math,console,
 fetch:async u=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(path.join(REPO,String(u)),'utf8'))}),
 Image:Img,setTimeout,clearTimeout,addEventListener(){}};
sb.window=Object.assign(sb,{});vm.createContext(sb);
vm.runInContext(code+';this.__G=G;',sb);
(async()=>{
 await new Promise(r=>setTimeout(r,2500));
 const G=sb.__G;if(!G.p1){console.log('game tidak mulai');process.exit(1)}
 const a=G.p1,b=G.enemies[0];console.log('p1',a.id,'| musuh',b.id);
 G.newRound();G.phase='fight';G.pt=200;a.x=+E.AX||170;b.x=+E.BX||330;a.en=b.en=0;G.fx.length=0;G.projs.length=0;
 const hp0=[a.hp,b.hp];G.resolveClash(a,b,{x:+E.PX||200,y:+E.PY||55});
 console.log('damage:',hp0[0]-a.hp,'/',hp0[1]-b.hp,'| fx:',[...new Set(G.fx.map(f=>f.k))].join(','),'| jumlah fx',G.fx.length);
 const want=(E.AT||'6,16,34,60').split(',').map(Number),shots=[];let maxFx=0;
 for(let t=0;t<=Math.max(...want)+1;t++){globalThis.__clock+=1000/60;G.tick();maxFx=Math.max(maxFx,G.fx.length);if(want.includes(t)){G.alpha=1;G.draw();shots.push(Buffer.from(real.toBuffer('image/png')))}}
 console.log('fx aktif maksimum',maxFx);
 const w=real.width,h=real.height,cols=Math.min(2,shots.length),rows=Math.ceil(shots.length/cols),m=createCanvas(w*cols,h*rows),mx=m.getContext('2d');
 for(let i=0;i<shots.length;i++){const im=await loadImage(shots[i]);mx.drawImage(im,(i%cols)*w,Math.floor(i/cols)*h);mx.fillStyle='#fff';mx.font='bold 18px sans-serif';mx.fillText('tick '+want[i],(i%cols)*w+8,Math.floor(i/cols)*h+h-10)}
 fs.writeFileSync(E.OUT||'/tmp/clash.png',m.toBuffer('image/png'));console.log('ok ->',E.OUT||'/tmp/clash.png');process.exit(0);
})().catch(e=>{console.log('ERR',e.stack.split('\n').slice(0,6).join('\n'));process.exit(1)});
