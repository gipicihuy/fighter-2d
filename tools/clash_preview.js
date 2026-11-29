// Render frame ULT CLASH tanpa browser (VM Node + node-canvas + jam palsu).
// Pasang: npm i canvas     Pakai (dari root repo):
//   P=sawit B=madura AT=1,3,8,20,45,90 OUT=/tmp/clash.png node tools/clash_preview.js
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
vm.runInContext(code+';this.__G=G;this.__clashPower=clashPower;',sb);
(async()=>{
 await new Promise(r=>setTimeout(r,2500));
 const G=sb.__G;if(!G.p1){console.log('game tidak mulai');process.exit(1)}
 const a=G.p1,b=G.enemies[0];console.log('P1:',a.id,'| Musuh:',b.id);
 G.newRound();G.phase='fight';G.pt=200;a.x=+E.AX||170;b.x=+E.BX||330;a.en=b.en=0;G.fx.length=0;G.projs.length=0;
 const hp0=[a.hp,b.hp];
 const clashPt={x:+E.PX||200,y:+E.PY||55};
 G.resolveClash(a,b,clashPt);

 const pwr=sb.__clashPower(a,b,a.clashFr||.5,b.clashFr||.5,Math.abs(a.x-b.x));
 const peakPx=(pwr.shake*.3).toFixed(1);
 console.log('METRIK CLASH:');
 console.log('  Tier:',pwr.tier);
 console.log('  Puncak getar:',peakPx+' px (shake: '+pwr.shake+')');
 console.log('  Hitstop:',G.stop,'ticks');
 console.log('  Zoom punch: +'+G.camPunch.toFixed(2));
 console.log('  Durasi rumble:',pwr.rumble+'s');
 console.log('  Roll kamera:',pwr.roll+'°');
 console.log('  Damage P1/Musuh:',(hp0[0]-a.hp)+'/'+(hp0[1]-b.hp));
 console.log('  FX tipe:',[...new Set(G.fx.map(f=>f.k))].join(','));

 const want=(E.AT||'1,3,8,20,45,90').split(',').map(Number),shots=[];let maxFx=0;
 const maxTick=Math.max(125,Math.max(...want)+1);
 let hudStable=true;

 // Spy pada transform sebelum hud() untuk memastikan roll & shake tidak bocor ke HUD
 const origHud=G.hud.bind(G);
 G.hud=function(){
  const t=real.getContext('2d').getTransform();
  // S scale should be on a and d, b and c should be 0 (no tilt/roll), e and f should be 0 (no translation)
  if(Math.abs(t.b)>0.0001||Math.abs(t.c)>0.0001||Math.abs(t.e)>0.0001||Math.abs(t.f)>0.0001){
   hudStable=false;
  }
  return origHud();
 };

 for(let t=0;t<=maxTick;t++){
  globalThis.__clock+=1000/60;
  G.tick();
  maxFx=Math.max(maxFx,G.fx.length);
  if(want.includes(t)){
   G.alpha=1;G.draw();
   shots.push(Buffer.from(real.toBuffer('image/png')));
  }
 }
 console.log('FX aktif maksimum:',maxFx);
 console.log('Sisa FX pada tick 125:',G.fx.length,'(harus 0)');
 console.log('HUD bebas getar/roll:',hudStable?'YA (stabil)':'TIDAK (bocor)');

 if(G.fx.length!==0)console.warn('PERINGATAN: ada sisa fx yang belum expire!');
 if(!hudStable)console.warn('PERINGATAN: HUD terkena transform shake/roll!');

 const w=real.width,h=real.height;
 const cols=shots.length>=6?3:Math.min(2,shots.length);
 const rows=Math.ceil(shots.length/cols);
 const m=createCanvas(w*cols,h*rows),mx=m.getContext('2d');
 for(let i=0;i<shots.length;i++){
  const im=await loadImage(shots[i]);
  const cx=(i%cols)*w,cy=Math.floor(i/cols)*h;
  mx.drawImage(im,cx,cy);
  mx.fillStyle='#fff';mx.strokeStyle='#000';mx.lineWidth=3;
  mx.font='bold 20px sans-serif';
  mx.strokeText('tick '+want[i],cx+12,cy+h-14);
  mx.fillText('tick '+want[i],cx+12,cy+h-14);
 }
 fs.writeFileSync(E.OUT||'/tmp/clash.png',m.toBuffer('image/png'));
 console.log('File preview tersimpan ->',E.OUT||'/tmp/clash.png');
 process.exit(0);
})().catch(e=>{console.log('ERR',e.stack.split('\n').slice(0,6).join('\n'));process.exit(1)});
