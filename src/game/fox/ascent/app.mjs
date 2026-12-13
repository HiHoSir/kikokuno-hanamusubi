import {BATTLE_REQUEST_KEY} from '../../battle/rules.mjs';
import {consumeRestorePosition} from '../../save/save-game.mjs';
import {readStoryStage} from '../../story/chapter-one.mjs';
import {foxEncounter} from '../../../../data/maps/fox-shrine/encounters.mjs';
import {at,advance,END,cameraFor,W,H} from './walk.mjs';
import {stage} from './render.mjs?v=hero2';
const q=s=>document.querySelector(s),cv=q('#scene'),g=cv.getContext('2d',{alpha:false});
const load=q('#load'),label=q('#location');
const atSummit=new URLSearchParams(location.search).get('from')==='shrine';
const restored=consumeRestorePosition('foxAscent');
let p=restored?{...at('base'),x:restored.x,z:restored.y,face:restored.face??1}:atSummit?{...at('top'),z:END-2,face:0}:at('base');
let speed=100,last=0,keys=new Map,pause=false,remaining=restored?.encounterLeft??(55+Math.random()*20);
const binds={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'};
const clear=()=>{keys.clear();for(const b of document.querySelectorAll('[data-held]'))delete b.dataset.held};
const snap=()=>({x:p.x,y:p.z,face:p.face,encounterLeft:Math.max(.01,remaining)});
window.KIKOKU_SAVE_SNAPSHOT=()=>({scene:'foxAscent',position:snap()});
addEventListener('game-menu-open',()=>{pause=true;clear();});addEventListener('game-menu-close',()=>{pause=false;});
addEventListener('keydown',e=>{const d=binds[e.key];if(!d||pause||e.metaKey||e.ctrlKey||e.altKey||e.target?.tagName==='INPUT')return;e.preventDefault();keys.set(e.key,d)});
addEventListener('keyup',e=>keys.delete(e.key));
addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
window.visualViewport?.addEventListener('resize',clear);
for(const b of document.querySelectorAll('[data-dir]')){
 b.addEventListener('pointerdown',e=>{if(pause||e.button!==0)return;e.preventDefault();b.setPointerCapture(e.pointerId);keys.set(e.pointerId,b.dataset.dir);b.dataset.held='1'});
 for(const n of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,e=>{keys.delete(e.pointerId);delete b.dataset.held});
 b.addEventListener('contextmenu',e=>e.preventDefault());
}
const asset=async key=>{const im=new Image();im.src=key==='hizuki'?'../../../../assets/characters/hizuki/walk-4dir-80x112.png':'../../../../assets/fox-shrine/ascent/'+({slab:'bank-0',round:'bank-1'}[key]??key)+'.webp';await im.decode();
 if(key!=='hizuki'){
  const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const f=c.getContext('2d');
  f.drawImage(im,0,0);f.globalCompositeOperation='source-in';f.fillStyle='#728494';f.fillRect(0,0,c.width,c.height);im.fog=c
 }
 return [key,im]};
try{
 const L=await fetch('./layout.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()});
 const keys=new Set(['hizuki','honden',...L.landmark.map(x=>x[2]),...L.trees.map(x=>'tree-'+x[2]),...L.bank.map(x=>'bank-'+x[2])]);
 const art=Object.fromEntries(await Promise.all([...keys].map(asset)));
 const layout={...L,all:[
  ...L.trees.map(([z,x,k,h,stretch])=>({z,x,key:'tree-'+k,h,stretch,anchor:L.anchors[k][0],type:'tree'})),
  ...L.bank.map(([z,x,k,h])=>({z,x,key:'bank-'+k,h,stretch:1,anchor:.5,type:'bank'})),
  ...L.landmark.map(([z,x,key,h,stretch])=>({z,x,key,h,stretch,anchor:.5,type:'landmark'})),
  {z:L.spring-.27,type:'water'}
 ]};
 load.hidden=true;
 function frame(t){
  const dt=Math.min(.045,(t-(last||t))/1000);last=t;
  const ds=[...heldValues()];
  const previousZ=p.z;
  p=pause?{...p,moved:0}:advance(p,Number(ds.includes('right'))-Number(ds.includes('left')),Number(ds.includes('up'))-Number(ds.includes('down')),dt,speed/100);
  if(!pause&&p.z<=5.45&&ds.includes('down')){clear();window.KIKOKU_ROUTE.go(new URL('../../../field/?from=fox',import.meta.url));return}
  if(!pause&&p.z>=END-.04&&ds.includes('up')){clear();window.KIKOKU_ROUTE.go(new URL('../ring/?from=stairs',import.meta.url));return}
  if(!pause&&readStoryStage()==='fox'){
   remaining-=Math.abs(p.z-previousZ);
   if(remaining<=0){
    remaining=55+Math.random()*20;
    const req=foxEncounter(Math.max(1,Math.min(12,Math.floor(12*p.z/END)+1)));
    sessionStorage.setItem(BATTLE_REQUEST_KEY,JSON.stringify({...req,at:Date.now(),foxAscent:snap()}));
    clear();window.KIKOKU_ROUTE.go(new URL('../../battle/',import.meta.url));return;
   }
  }
  const c=cameraFor(p);
  stage(g,c,layout,art,p,t/1000);
  const next=p.z>=END-.04?'石段の上':Math.abs(p.z-L.spring)<11?'中段｜岩清水':Math.abs(p.z-L.low)<11?'下段｜稲荷像':Math.abs(p.z-L.high)<11?'上段｜苔岩':p.z<18?'麓':p.z>END-25?'上段':'石段';
  if(label.textContent!==next)label.textContent=next;

  cv.dataset.z=p.z.toFixed(3);cv.dataset.x=p.x.toFixed(3);cv.dataset.face=p.face;cv.dataset.moving=String(p.moved>0);
  cv.dataset.frame=String(p.moved<1e-6?0:[0,1,0,2][Math.floor(p.phase*4)%4]);cv.dataset.water=String(Math.floor(t/42)%1009);
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}catch(err){console.error(err);load.textContent='読み込めなかったため、ページを開き直してください。';}
function heldValues(){return keys.values()}
