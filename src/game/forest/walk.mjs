import {forestCache,whisperTree,whisperLines} from '../../../data/maps/forest/finds.mjs';
import {createForest,forestEntry,forestRegion,herbalistLines,herbalistPoint} from '../../../data/maps/forest/scene.mjs?v=forest-gear';
import {paintForestFloor} from './ground.mjs';
import {WIDTH,HEIGHT} from '../../../data/maps/village-previews/scenes.mjs';
import {createVillageLandscape} from '../village-preview/render.mjs?v=forest-1-padded-1';
import {makeWalk,hizukiWalkDistance} from '../village/movement.mjs';
import {pixelViewport} from '../village/render.mjs';
import {residentInFront} from '../village/residents.mjs';
import {bindDialogue} from '../village/dialogue.mjs';
import {readStoryStage,advanceStoryStage} from '../story/chapter-one.mjs?v=forest-1-ff-area-1-waterfall-1';
import {BATTLE_REQUEST_KEY,chooseEncounter,collectFind,readPlayer,savePlayer} from '../battle/rules.mjs?v=forest-gear-kozuene-shop';
import {consumeRestorePosition} from '../save/save-game.mjs?v=forest-1-ff-area-1-forest-gear-kozuene-shop-waterfall-1';

const sources={hero:'characters/hizuki/walk-4dir-80x112',healer:'characters/npc/elder-walk-4dir-80x112',
 grass:'village/terrain/ground-grass',soil:'village/scene/path-soil',blossom:'village/scene/sprite-08',flowers:'village/scene/sprite-56',groundDetails:'village/scene/ground-decor',
 tree:'village/scene/sprite-46',shrub:'village/scene/sprite-36',rock:'sea-cove/objects/shore-rock-west-60x40'};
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
 const map=createForest(WIDTH,HEIGHT),renderer=createVillageLandscape(map,art,paintForestFloor);
 const walk=makeWalk(WIDTH,HEIGHT,map.blocked,8);
 const [hx,hy]=herbalistPoint;
 const herbalist={name:'旅の薬師',x:hx,y:hy,face:0,distance:0,moving:false,bitmap:art.healer};
 const point=consumeRestorePosition('forest');
 const hero={x:forestEntry[0],y:forestEntry[1],face:1,distance:0,moving:false};
 if(point&&walk.canStand(point.x,point.y))Object.assign(hero,point);
 const held=new Map();
 let pending=null,paused=false,leaving=false,last=0,viewport;
 let remaining=48*(9+Math.floor(Math.random()*5));
 function clear(){held.clear();pending=null;hero.moving=false;}
 const dialogue=bindDialogue(clear,ended=>{
  if(ended===herbalist&&readStoryStage()==='forest'){
   advanceStoryStage('waterfall');
   window.parent.KIKOKU_GAME.autosave(window);
  }
 });
 const notice=document.querySelector('#notice');
 let cacheFound=readPlayer().foundItems.includes(forestCache.id);
 function nearbySite(){
  if(Math.hypot(hero.x-whisperTree.x,hero.y-whisperTree.y)<=64)return whisperTree;
  if(Math.hypot(hero.x-forestCache.x,hero.y-forestCache.y)<=64)return forestCache;
  return null;
 }
 function interact(){
  if(paused||leaving)return;
  if(dialogue.active){dialogue.advance();return;}
  const site=nearbySite();
  if(site===whisperTree){dialogue.openLines(whisperLines);return;}
  if(site===forestCache){
   const result=collectFind(readPlayer(),forestCache.id);
   if(result.accepted){
    savePlayer(result.player);
    cacheFound=true;
    window.parent.KIKOKU_GAME.autosave(window);
   }
   dialogue.openMessage(result.accepted?'花の根元の包みをほどいた。'+result.message:result.message);
   return;
  }
  const stage=readStoryStage();
  herbalist.lines=stage==='fox'?['水鏡に映った記憶を大切に。九尾の祠へ向かってください。']:stage==='forest'?herbalistLines:stage==='waterfall'?
   ['龍神の滝で、その花びらを水面にかざしてごらんなさい。']:
   ['海から遠いのに、今朝は木々の間を潮の匂いが流れたんです。入り江で何かありましたか？'];
  dialogue.update(residentInFront(hero.x,hero.y,hero.face,[herbalist]),hero.x,hero.y);
  dialogue.open();
 }
 function resize(){
  const {width,height,step}=pixelViewport(canvas.clientWidth,canvas.clientHeight,devicePixelRatio);
  canvas.width=width;canvas.height=height;viewport={bufferWidth:width,bufferHeight:height,step};
 }
 const snapshot=()=>({scene:'forest',position:{x:hero.x,y:hero.y,face:hero.face}});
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
    leaving=true;window.KIKOKU_ROUTE.go(new URL('../../field/?from=forest',import.meta.url));return;
   }
   if(y<1390&&Math.hypot(x-hx,y-hy)>145)remaining-=dist;
   if(remaining<=0){
    const encounter=chooseEncounter(forestRegion(y),Math.random);
    sessionStorage.setItem(BATTLE_REQUEST_KEY,JSON.stringify({...encounter,at:Date.now(),forestPosition:snapshot().position}));
    leaving=true;window.KIKOKU_ROUTE.go(new URL('../battle/',import.meta.url));return;
   }
  }
  const site=nearbySite();
  notice.hidden=dialogue.active||!site||(site===forestCache&&cacheFound);
  if(!notice.hidden){
   const hint=site===whisperTree?'A　木に耳を寄せる':'A　花の根元を調べる';
   if(notice.textContent!==hint)notice.textContent=hint;
  }
  renderer.draw(ctx,viewport,hero,[herbalist],now);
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
 document.querySelector('#load').textContent='森を読み込めませんでした。';console.error(error);
});
