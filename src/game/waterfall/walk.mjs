import {createWaterfall,waterfallEntry,childPoint,mirrorWaterPoint,mirrorLines,isMirrorNear,canEncounterAt} from '../../../data/maps/waterfall/scene.mjs?v=canvas-landscape-7-story-middle-1-journey-polish-1';
import {paintWaterfallGround,drawWaterfallSurface} from './ground.mjs?v=canvas-landscape-9';
import {WIDTH,HEIGHT} from '../../../data/maps/village-previews/scenes.mjs';
import {createVillageLandscape} from '../village-preview/render.mjs?v=waterfall-1';
import {makeWalk,hizukiWalkDistance} from '../village/movement.mjs';
import {pixelViewport} from '../village/render.mjs';
import {residentInFront} from '../village/residents.mjs';
import {bindDialogue} from '../village/dialogue.mjs?v=story-middle-1';
import {readStoryStage,advanceStoryStage} from '../story/chapter-one.mjs?v=waterfall-1';
import {BATTLE_REQUEST_KEY,chooseEncounter} from '../battle/rules.mjs?v=forest-gear-kozuene-shop';
import {consumeRestorePosition} from '../save/save-game.mjs?v=waterfall-1';

const sources={hero:'characters/hizuki/walk-4dir-80x112',child:'characters/npc/satoko-walk-4dir-80x112',tree:'village/scene/sprite-46',rock:'sea-cove/objects/shore-rock-headland-108x72',cliffTexture:'waterfall/cliff-face-724x543',meadowTexture:'waterfall/meadow-400x270',bankTexture:'waterfall/damp-bank-627x627'};
const directions={up:[0,-1,1],down:[0,1,0],left:[-1,0,3],right:[1,0,2]};
const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'};
async function start(){
 const art=Object.fromEntries(await Promise.all(Object.entries(sources).map(async([id,path])=>{
  const image=new Image();
  image.src=new URL('../../../assets/'+path+'.png',import.meta.url);
  await image.decode();
  return [id,image];
 })));
 const canvas=document.querySelector('#scene'),ctx=canvas.getContext('2d',{alpha:false});
 const map=createWaterfall();
 const foxReflection=new Image();
 foxReflection.src=new URL('../../../assets/fox-shrine/shadow-nine-tail-soft-360x198.webp',import.meta.url);
 const [mx,my]=mirrorWaterPoint;
 map.drawSurface=(surface,terrain,images,now)=>{
  drawWaterfallSurface(surface,terrain,images,now);
  if(!(mirrorEvent&&dialogue.lineIndex>=1&&dialogue.lineIndex<=2&&foxReflection.naturalWidth))return;
  // A pale memory ripples in the pool, below scenery and actors.
  surface.save();
  surface.beginPath();surface.ellipse(mx,my-128,190,77,0,0,Math.PI*2);surface.clip();
  surface.filter='brightness(0) invert(1)';
  surface.globalAlpha=.67+.10*Math.sin(now/430);
  const w=335,h=133,sw=foxReflection.naturalWidth,sh=foxReflection.naturalHeight;
  for(let row=0;row<19;row++){
   const dx=Math.round(Math.sin(row*.54-now/160)*4);
   surface.drawImage(foxReflection,0,row*sh/19,sw,sh/19,mx-w/2+dx,my-198+row*h/19,w,h/19+.25);
  }
  surface.restore();
 };
 const renderer=createVillageLandscape(map,art,paintWaterfallGround);
 const walk=makeWalk(WIDTH,HEIGHT,map.blocked,8);
 const [hx,hy]=childPoint;
 const child={name:'滝童',x:hx,y:hy,face:0,distance:0,moving:false,bitmap:art.child};
 const point=consumeRestorePosition('waterfall');
 const hero={x:waterfallEntry[0],y:waterfallEntry[1],face:1,distance:0,moving:false};
 if(point&&walk.canStand(point.x,point.y))Object.assign(hero,point);
 const held=new Map();
 let pending=null,paused=false,leaving=false,last=0,viewport;
 let remaining=48*(9+Math.floor(Math.random()*5));
 function clear(){held.clear();pending=null;hero.moving=false;}
 let mirrorEvent=false;
 const dialogue=bindDialogue(clear,()=>{
  if(mirrorEvent&&readStoryStage()==='waterfall'){advanceStoryStage('fox');window.parent.KIKOKU_GAME.autosave(window);}
  mirrorEvent=false;
 });
 const notice=document.querySelector('#notice');
 let inspectedHere=false;
 function interact(){
  if(paused||leaving)return;
  if(dialogue.active){dialogue.advance();return;}
  const stage=readStoryStage();
  if(isMirrorNear(hero.x,hero.y)){
   inspectedHere=true;
   notice.hidden=true;
   if(stage==='waterfall'){mirrorEvent=dialogue.openLines(mirrorLines);return;}
   dialogue.openMessage(stage==='fox'?'水鏡は静かな水面に戻っている。':'澄んだ水面に滝の光が揺れている。');return;
  }
  child.lines=stage==='fox'?['滝童「九尾の社は西だよ。山を越えていってね。」']:stage==='waterfall'?['滝童「そこの水鏡に花びらをかざしてみて！」']:['滝童「水鏡には、忘れられた景色が映ることがあるんだよ。」'];
  dialogue.update(residentInFront(hero.x,hero.y,hero.face,[child]),hero.x,hero.y);dialogue.open();
 }
 function resize(){
  const {width,height,step}=pixelViewport(canvas.clientWidth,canvas.clientHeight,devicePixelRatio);
  canvas.width=width;canvas.height=height;viewport={bufferWidth:width,bufferHeight:height,step};
 }
 const snapshot=()=>({scene:'waterfall',position:{x:hero.x,y:hero.y,face:hero.face}});
 function frame(now){
  if(leaving)return;
  const dt=Math.min(40,now-last);last=now;
  const dir=pending??[...held.values()].at(-1);pending=null;
  hero.moving=false;
  if(dir&&!paused&&!dialogue.active){
   const [dx,dy,face]=directions[dir],step=hizukiWalkDistance(dt);
   const [x,y]=walk.move(hero.x,hero.y,dx*step,dy*step,(x,y)=>Math.hypot(x-hx,y-hy)<24);
   const dist=Math.hypot(x-hero.x,y-hero.y);
   Object.assign(hero,{x,y,face,moving:dist>0,distance:hero.distance+dist});
   if(dy>0&&y>=HEIGHT-14){
    leaving=true;window.KIKOKU_ROUTE.go(new URL('../../field/?from=waterfall',import.meta.url));return;
   }
   if(canEncounterAt(x,y))remaining-=dist;
   if(remaining<=0){
    const encounter=chooseEncounter('waterfall',Math.random);
    sessionStorage.setItem(BATTLE_REQUEST_KEY,JSON.stringify({...encounter,at:Date.now(),waterfallPosition:snapshot().position}));
    leaving=true;window.KIKOKU_ROUTE.go(new URL('../battle/',import.meta.url));return;
   }
  }
  const nearMirror=isMirrorNear(hero.x,hero.y);
  if(!nearMirror)inspectedHere=false;
  notice.hidden=paused||dialogue.active||!nearMirror||inspectedHere;
  renderer.draw(ctx,viewport,hero,[child],now);
  requestAnimationFrame(frame);
 }
 function hold(id,dir){if(!paused&&!dialogue.active){held.set(id,dir);pending=dir;}}
 for(const button of document.querySelectorAll('[data-dir]')){
  button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);hold(e.pointerId,button.dataset.dir);};
  for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,e=>held.delete(e.pointerId));
 }
 document.querySelector('#action-a').onclick=interact;
 addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  if(keys[e.key]){e.preventDefault();hold(e.key,keys[e.key]);}
  else if(['z','Enter',' '].includes(e.key)&&e.target?.tagName!=='BUTTON'){e.preventDefault();interact();}
 });
 addEventListener('keyup',e=>held.delete(e.key));
 addEventListener('blur',clear);
 addEventListener('game-menu-open',()=>{paused=true;clear();});
 addEventListener('game-menu-close',()=>{paused=false;});
 resize();new ResizeObserver(resize).observe(canvas.parentElement);
 window.KIKOKU_SAVE_SNAPSHOT=snapshot;
 document.querySelector('#load').hidden=true;
 window.parent.KIKOKU_GAME.autosave(window);
 requestAnimationFrame(frame);
}
if(window.KIKOKU_ROUTE.admitted)start().catch(error=>{
 document.querySelector('#load').textContent='滝を読み込めませんでした。';console.error(error);
});
