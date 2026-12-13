import {createMuralEffect,drawMuralScrolls,muralFiles,readFoxMural,writeFoxMural} from './mural.mjs?v=fox-shared-wall-1';
import {SIDE_LANE_Y} from './joinery.mjs?v=fox-walk-grille-1';
import {AXIS_SEGMENT,AXIS_LENGTH,AXIS_JUNCTIONS,axisCheckpoint,restoreAxis,sideAxisTarget,walkAxis,walkSideDoor} from './central-axis.mjs?v=fox-shared-wall-1';
import {createSharedArt,drawSharedPlan,createSideArt,drawSideLeaves,foxPlanAxis,foxPlanEntry,foxPlanAltar} from './shared-art.mjs?v=fox-shared-wall-1';
import {foxSideX,foxSideWidth} from './geometry.mjs';
import {readFoxShortcut,writeFoxShortcut,reachedShortcutAltar,shortcutHint,shortcutTarget,
 ringShrineBell} from './shortcut.mjs?v=fox-shared-wall-1';
import {createShrineTension,createShrineLightPainter} from './tension.mjs?v=fox-lantern-tension-1';
import {foxEncounter} from '../../../data/maps/fox-shrine/encounters.mjs?v=fox-formations-1-scroll-spirit-1';
import {MURAL_SEGMENT,PASSAGE_SEGMENT,PASSAGE_LENGTH,atMuralHatch,muralHatchPoint,OVERLOOK_ENTRY} from '../../../data/maps/fox-shrine/secret.mjs?v=fox-shrine-polish-1';
import {drawPassage,loadPassageArt} from './passage-art.mjs';
import {segments,createWalk,altarStageAt,isOpenFloor,pixelStageAt,pixelScaleForSegment} from './layout.mjs?v=kyubi-pixel-maps-1-fox-shrine-polish-1-fox-open-floor-1';
import {WORLD_SCENE_ZOOM,WORLD_ACTOR_FRAME,WORLD_ACTOR_FOOT} from '../ui/world-scale.mjs';
import {hizukiWalkDistance} from '../village/movement.mjs';
import {readStoryStage} from '../story/chapter-one.mjs';
import {RESTORE_POSITION_KEY,consumeRestorePosition} from '../save/save-game.mjs?v=fox-overlook-1-gear-set-1-fox-shrine-polish-1-fox-open-floor-1-fox-shortcut-1-fox-scroll-gallery-1';
import {BATTLE_REQUEST_KEY} from '../battle/rules.mjs?v=fox-overlook-1-gear-set-1-fox-shrine-polish-1';

const cv=document.querySelector('#scene'),g=cv.getContext('2d',{alpha:false});
const load=document.querySelector('#load'),notice=document.querySelector('#notice'),area=document.querySelector('#area');
const root=new URL('../../../',import.meta.url);
const W=852,H=394;
const paths={
 turn:'assets/fox-shrine/first-grille-overhead-720x348.webp',
 cliff:'assets/waterfall/cliff-face-724x543.png',
 cave:'assets/cave/wall-material.png',
 joinery:'assets/fox-shrine/corridor-joinery-480x192.webp?v=fox-joinery-1',
 hero:'assets/characters/hizuki/walk-4dir-80x112.png'
};
for(const [key,name] of Object.entries(muralFiles))paths[key]='assets/fox-shrine/'+name;
const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'};

async function start(){
 const art=Object.fromEntries(await Promise.all(Object.entries(paths).map(async ([key,path])=>{
  const img=new Image();img.src=new URL(path,root).href;await img.decode();return [key,img];
 })));
 let sharedPlan,sideCache=null;
 const plan=()=>sharedPlan??=createSharedArt(art);
 function sideArt(i,doorX){
  if(sideCache?.i!==i)sideCache={i,...createSideArt(art,i,doorX)};
  return sideCache;
 }
 const model=createWalk(),p=model.state,held=new Map(),portrait=matchMedia('(orientation: portrait)');
 let cam=0,lastArea=-1,lastTime=0,pending=null,paused=false,leaving=false,encounterDistance=nextEncounter();
 const quest=readStoryStage(),restored=consumeRestorePosition('fox');
 let passage=null,passageArt,passageLoading=false,hatchExamined=false;
 function putAtMural(){
  model.restore({x:muralHatchPoint(segments[MURAL_SEGMENT].len),y:MURAL_SEGMENT,face:1});
 }
 if(restored?.y===PASSAGE_SEGMENT&&Number.isFinite(restored.x)&&restored.x>=0&&restored.x<=PASSAGE_LENGTH){
  passageArt=await loadPassageArt(root);
  putAtMural();hatchExamined=true;passage={x:restored.x,face:restored.face===1?1:0};
 }else model.restore(restored);
 const tensionKey='kikokuno-fox-shrine-light-seen';
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const paintLight=createShrineLightPainter();
 const muralEffect=createMuralEffect(readFoxMural());
 let muralFx=muralEffect.tick(p.i,p.x,0,reducedMotion.matches);
 function storedTension(){
  try{
   if(!restored){sessionStorage.removeItem(tensionKey);return 0;}
   return Number(sessionStorage.getItem(tensionKey))||0;
  }catch{return 0;}
 }
 const tension=createShrineTension(p.i,storedTension());
 let fx=tension.tick(p.i,0);
 let shortcutOpen=readFoxShortcut(),gateAmount=shortcutOpen?1:0;
 let axis=shortcutOpen?restoreAxis(restored):null,sideDepth=0;
 function unlockAtAltar(){
  if(shortcutOpen||!reachedShortcutAltar(p))return;
  shortcutOpen=true;clear();writeFoxShortcut(true);autosave();
  announce('三枚の格子が開いた。中央の板廊下から楼門へ戻れる。');
  notice.dataset.anchor='above';
 }
 function useShortcut(dir){
  const target=shortcutTarget(p,dir,shortcutOpen&&gateAmount>=.96);
  if(!target)return false;
  if(target.y!==AXIS_SEGMENT)return false;
  axis=restoreAxis(target);
  autosave();
  return true;
 }
 function nextEncounter(){return 9+Math.floor(Math.random()*5);}
 function clear(){held.clear();pending=null;}
 function announce(text){delete notice.dataset.anchor;notice.value=text;notice.hidden=false;}
 window.KIKOKU_SAVE_SNAPSHOT=()=>({scene:'fox',position:passage?
   {x:passage.x,y:PASSAGE_SEGMENT,face:passage.face,...(restored?.foxRing?{foxRing:true}:{})}:axis?axisCheckpoint(axis.x,axis.face):model.position()});
 function autosave(){window.parent?.KIKOKU_GAME?.autosave?.(window);}
 function dissolve(){if(!matchMedia('(prefers-reduced-motion: reduce)').matches)cv.animate([{opacity:.2},{opacity:1}],{duration:240});}
 function goOverlook(){
  const [x,y]=OVERLOOK_ENTRY;clear();leaving=true;
  sessionStorage.setItem(RESTORE_POSITION_KEY,JSON.stringify({scene:'field',position:{x,y,row:1,foxCache:true}}));
  window.KIKOKU_ROUTE.go(new URL('../../field/?from=fox-overlook',import.meta.url));
 }
 function backToMural(){
  if(restored?.foxRing){clear();leaving=true;window.KIKOKU_ROUTE.go(new URL('./ring/?from=hatch',import.meta.url));return;}
  clear();passage=null;putAtMural();hatchExamined=true;dissolve();autosave();
 }
 function player(x,y,moving,face=p.face){
  g.fillStyle='#110e1499';g.beginPath();g.ellipse(x,y-1,9,2.5,0,0,Math.PI*2);g.fill();
  const [fw,fh]=WORLD_ACTOR_FRAME,[ax,ay]=WORLD_ACTOR_FOOT;
  const col=moving?[0,1,0,2][Math.floor(p.stride/13)%4]:0,z=WORLD_SCENE_ZOOM;
  g.imageSmoothingEnabled=false;
  g.drawImage(art.hero,col*fw,face*fh,fw,fh,x-z*ax,y-z*ay,z*fw,z*fh);
  g.imageSmoothingEnabled=true;
 }
 function draw(dt,moving){
  const rect=cv.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
  const width=Math.max(1,Math.round(rect.width*dpr)),height=Math.max(1,Math.round(rect.height*dpr));
  if(cv.width!==width||cv.height!==height){cv.width=width;cv.height=height;}
  const r=segments[p.i],pixel=pixelStageAt(p);
  const depth=String(Math.round(sideDepth));if(cv.dataset.doorDepth!==depth)cv.dataset.doorDepth=depth;
  const [vw,vh]=[W,H];
  const scale=Math.min(width/vw,height/vh),left=(width-vw*scale)/2,top=(height-vh*scale)/2;
  g.resetTransform();g.fillStyle='#100d13';g.fillRect(0,0,width,height);
  g.setTransform(scale,0,0,scale,left,top);g.save();g.beginPath();g.rect(0,0,vw,vh);g.clip();
  if(axis){
   drawSharedPlan(g,art,plan(),foxPlanAxis(axis.x),vw,vh,gateAmount,(x,y)=>player(x,y,moving,axis.face));
   g.restore();
   const j=AXIS_JUNCTIONS.find(g=>Math.abs(g.sill-axis.x)<=24);
   const label=j?'中央の直通路｜第'+j.gate+'の格子':'中央の直通路｜祭壇 ↑　楼門 ↓';
   if(area.textContent!==label)area.textContent=label;
   if(lastArea!==AXIS_SEGMENT)notice.hidden=true;
   cv.dataset.view='central-axis';cv.dataset.segment=String(AXIS_SEGMENT);
   cv.dataset.arrived='false';cv.dataset.shortcut='open';cv.dataset.gate=j?String(j.gate):'';
   lastArea=AXIS_SEGMENT;return;
  }
  if(passage){
   g.save();g.translate(66,23);
   drawPassage(g,passageArt);
   player(360,272-passage.x,moving,passage.face);g.restore();
   g.restore();
   if(lastArea!==PASSAGE_SEGMENT){
    area.textContent='絵の裏の隠し通路';
    announce('上へ進むと高台、下へ戻ると絵の前。');
   }
   cv.dataset.view='hidden-passage';cv.dataset.segment=String(PASSAGE_SEGMENT);
   cv.dataset.arrived='false';lastArea=PASSAGE_SEGMENT;
   return;
  }else if(pixel?.view==='overhead'||p.i>=12){
   const point=p.i>=12?foxPlanAltar(altarStageAt(p)):foxPlanEntry(pixel);
   const glow=p.i>=12?(x,y)=>paintLight(g,[[x-59,y-35],[x+56,y-35]],([u,v])=>({x:u,y:v}),fx,reducedMotion.matches,vw,y+7):null;
   drawSharedPlan(g,art,plan(),point,vw,vh,gateAmount,(x,y)=>player(x,y,moving),glow);
  }else{
   const worldW=foxSideWidth(p.i),foot=foxSideX(p.i,p.x/r.len);
   const goal=worldW<W?(worldW-W)/2:Math.max(0,Math.min(worldW-W,foot-W/2));
   cam=lastArea!==p.i?goal:cam+(goal-cam)*(1-Math.exp(-dt*19));
   const junction=AXIS_JUNCTIONS.find(j=>j.gate>1&&j.segment===p.i);
   const doorX=junction?foxSideX(p.i,junction.progress/r.len):null;
   const side=sideArt(p.i,doorX);
   g.imageSmoothingEnabled=false;
   g.drawImage(side.img,-Math.round(cam),0);
   drawMuralScrolls(g,art,p.i,worldW,cam,muralFx);
   if(junction)drawSideLeaves(g,art,doorX,cam,gateAmount);
   const dark=g.createLinearGradient(0,340,0,394);
   dark.addColorStop(0,'#140d1200');dark.addColorStop(1,'#100c11d2');
   g.fillStyle=dark;g.fillRect(0,340,W,54);
   paintLight(g,side.lights,([x,y])=>({x:x-cam,y}),fx,reducedMotion.matches,vw,307);
   if(r.type==='mural'){
    const x=foxSideX(p.i,muralHatchPoint(r.len)/r.len)-cam;
    g.fillStyle='#4b3432';g.fillRect(x-13,316,26,3);
    g.fillStyle=hatchExamined?'#ae8d5e':'#795344';g.fillRect(x-10,315,20,1);
   }
   player(foot-cam,SIDE_LANE_Y-sideDepth,moving);
  }
  g.restore();
  if(lastArea!==p.i)notice.hidden=true;
  const wayOut=pixel?.view==='overhead'&&pixel.x>=396&&pixel.y<255;
  const backToHall=p.i===12&&p.x<segments[12].len*.3;
  const hint=shortcutOpen?(shortcutHint(p)||(sideAxisTarget(p,'up',gateAmount>=.96)?'中央の直通路 ↑':'')):'';
  const label=r.label+(r.gate?'｜第'+r.gate+'の格子':'')+(hint?'｜'+hint:wayOut?'｜外へ ↓':backToHall?'｜壁画の回廊へ ↑':'');
  cv.dataset.shortcut=shortcutOpen?(gateAmount>=.96?'open':'opening'):'locked';
  if(area.textContent!==label)area.textContent=label;
  cv.dataset.view=p.i>=12?'altar':pixel?.view??r.type;
  cv.dataset.segment=String(p.i);cv.dataset.arrived=String(p.i===13&&p.x===r.len);
  lastArea=p.i;
 }
 function encounter(){
  const formation=foxEncounter(p.i);
  if(!formation)return;
  clear();
  sessionStorage.setItem(BATTLE_REQUEST_KEY,JSON.stringify({...formation,at:Date.now(),foxPosition:model.position()}));
  leaving=true;window.KIKOKU_ROUTE.go(new URL('../battle/',import.meta.url));
 }
 function frame(now){
  if(leaving)return;
  const elapsed=Math.min(40,Math.max(0,now-(lastTime||now)));lastTime=now;
  if(portrait.matches){requestAnimationFrame(frame);return;}
  let moving=false;
  const previousSegment=p.i;
  if(shortcutOpen&&!paused)gateAmount=reducedMotion.matches?1:Math.min(1,gateAmount+elapsed/720);
  const input=pending??[...held.values()].at(-1);pending=null;
  if(axis){
   if(input&&!paused){
    const was=axis.x;
    const o=walkAxis(axis,input,hizukiWalkDistance(elapsed)*WORLD_SCENE_ZOOM);
    moving=o.moved>0;p.stride+=o.moved;
    if(o.gate&&was!==axis.x)cv.dataset.crossed=String(o.gate);
    if(o.target){
     const direct=o.target.y===1;
     axis=null;model.restore(o.target);
     if(!direct){clear();dissolve();}
     autosave();
    }
   }
  }else if(passage){
   if(input&&!paused&&(input==='up'||input==='down')){
    const dir=input==='up'?1:-1,before=passage.x;
    passage.x+=dir*hizukiWalkDistance(elapsed)*WORLD_SCENE_ZOOM;
    passage.face=dir===1?1:0;
    if(passage.x>=PASSAGE_LENGTH){goOverlook();return;}
    if(passage.x<0){backToMural();}
    else {moving=before!==passage.x;p.stride+=Math.abs(passage.x-before);}
   }
  }else if(input&&!paused&&!passageLoading&&!useShortcut(input)){
   const from=p.i,r=segments[from];
   const z=WORLD_SCENE_ZOOM,steps=hizukiWalkDistance(elapsed,z)*z*(p.i<=1?pixelScaleForSegment(p.i):1);
   const door=walkSideDoor(p,input,steps,shortcutOpen&&gateAmount>=.96,sideDepth);
   if(door){
    sideDepth=door.depth;p.face=door.face;p.stride+=door.moved;moving=door.moved>0;
    if(door.target){axis=restoreAxis(door.target);autosave();}
   }else{
    const out=model.steer(input,steps);moving=out.moved>0;
    if(out.exit){leaving=true;window.KIKOKU_ROUTE.go(new URL('../../field/?from=fox',import.meta.url));return;}
    if(out.changed&&(!isOpenFloor(p.i)||!isOpenFloor(from))&&r.forward!==segments[p.i].forward)clear();
    if(moving&&!out.changed&&r.encounters&&quest==='fox'){
     encounterDistance-=(out.moved/r.len)*r.gridSteps;
     if(encounterDistance<=0){encounter();return;}
    }
   }
  }
  if(!passage&&!axis){
   const before=tension.deepest;
   fx=tension.tick(p.i,paused?0:elapsed/1000);
   if(tension.deepest>before){try{sessionStorage.setItem(tensionKey,String(tension.deepest));}catch{}}
   if(ringShrineBell(previousSegment,p.i,before,tension.deepest))window.KIKOKU_AUDIO?.se?.('shrine-bell');
   if(cv.dataset.mood!==fx.mood)cv.dataset.mood=fx.mood;
  }
  muralFx=muralEffect.tick(axis||passage?-1:p.i,p.x,paused?0:elapsed/1000,reducedMotion.matches);
  if(muralFx.changed){try{writeFoxMural(true);}catch{} autosave();}
  draw(elapsed/1000,moving);
  unlockAtAltar();
  requestAnimationFrame(frame);
 }
 for(const btn of document.querySelectorAll('[data-dir]')){
  btn.addEventListener('pointerdown',e=>{if(e.button!==0||paused||portrait.matches)return;e.preventDefault();btn.setPointerCapture(e.pointerId);pending=btn.dataset.dir;held.set(e.pointerId,pending);});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(event,e=>{held.delete(e.pointerId);if(event==='pointercancel')pending=null;});
 }
 async function interact(){
  if(paused||portrait.matches||passage||passageLoading||axis)return;
  const side=sideAxisTarget(p,p.face===1?'up':p.face===0?'down':'',shortcutOpen&&gateAmount>=.96);
  if(side){clear();sideDepth=0;axis=restoreAxis(side);dissolve();autosave();return;}
  if((p.face===1||p.face===0)&&useShortcut(p.face===1?'up':'down'))return;
  if(p.i===13&&p.x===segments[13].len){announce('祭壇の前に立った。');return;}
  if(!atMuralHatch(p,segments[MURAL_SEGMENT].len))return;
  if(!hatchExamined){
   hatchExamined=true;
   announce('花の枝を前に手を取り合う二人。なぜか懐かしい。絵の下の床板から、冷たい風が漏れている。');
   return;
  }
  clear();passageLoading=true;
  try{
   passageArt??=await loadPassageArt(root);
   passage={x:1,face:1};dissolve();autosave();
  }catch(error){announce('隠し通路を読み込めませんでした。');console.error(error);}
  finally{passageLoading=false;}
 }
 document.querySelector('#action-a').addEventListener('click',interact);
 addEventListener('keydown',e=>{if(paused||portrait.matches||e.repeat||e.metaKey||e.ctrlKey||e.altKey)return;if(keys[e.key]){e.preventDefault();pending=keys[e.key];held.set(e.key,pending);}else if(['Enter','z',' '].includes(e.key)&&e.target?.tagName!=='BUTTON'){e.preventDefault();interact();}});
 addEventListener('keyup',e=>held.delete(e.key));
 addEventListener('blur',clear);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 portrait.addEventListener('change',clear);
 addEventListener('game-menu-open',()=>{paused=true;clear();});
 addEventListener('game-menu-close',()=>{paused=false;});
 load.hidden=true;draw(0,false);unlockAtAltar();autosave();requestAnimationFrame(frame);
}
if(window.KIKOKU_ROUTE.admitted)start().catch(error=>{load.hidden=false;load.textContent='祠を読み込めませんでした。';console.error(error);});
