import {createMuralEffect,drawMuralWall,muralFiles,readFoxMural,writeFoxMural} from './mural.mjs?v=fox-scroll-gallery-1';
import {drawCornerMark,drawJoinedSide,SIDE_LANE_Y} from './joinery.mjs?v=fox-walk-grille-1';
import {AXIS_SEGMENT,AXIS_LENGTH,AXIS_JUNCTIONS,axisCheckpoint,restoreAxis,sideAxisTarget,walkAxis,walkSideDoor} from './central-axis.mjs?v=fox-walk-grille-1';
import {createAxisArt,drawAxisBackdrop,axisFoot,AXIS_LOBBY_SHIFT} from './axis-art.mjs?v=fox-joinery-1';
import {readFoxShortcut,writeFoxShortcut,reachedShortcutAltar,shortcutHint,shortcutTarget,
 ringShrineBell} from './shortcut.mjs?v=fox-shortcut-1-fox-axis-1';
import {createShrineTension,createShrineLightPainter,SHRINE_LIGHTS} from './tension.mjs?v=fox-lantern-tension-1';
import {foxEncounter} from '../../../data/maps/fox-shrine/encounters.mjs?v=fox-formations-1-scroll-spirit-1';
import {MURAL_SEGMENT,PASSAGE_SEGMENT,PASSAGE_LENGTH,atMuralHatch,muralHatchPoint,OVERLOOK_ENTRY} from '../../../data/maps/fox-shrine/secret.mjs?v=fox-shrine-polish-1';
import {drawPassage,loadPassageArt} from './passage-art.mjs';
import {segments,createWalk,altarStageAt,isOpenFloor,CENTER_ZOOM,pixelStageAt,pixelRoofInFront,pixelScaleForSegment,sideScreenX,PIXEL_VIEWPORT,PIXEL_OVERHEAD} from './layout.mjs?v=kyubi-pixel-maps-1-fox-shrine-polish-1-fox-open-floor-1';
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
 base:'assets/fox-shrine/shrine-1672x941.webp',
 corridor:'assets/fox-shrine/corridor-1254x604.webp',grille:'assets/fox-shrine/grille-1254x617.webp',
 joinery:'assets/fox-shrine/corridor-joinery-480x192.webp?v=fox-joinery-1',
 gateSide:'assets/fox-shrine/interior-grille-side-720x348.webp?v=fox-joinery-1',
 hero:'assets/characters/hizuki/walk-4dir-80x112.png'
};
const pixelFiles={
 entry:'entry-overhead-720x348',turn:'first-grille-overhead-720x348',gallery:'outer-gallery-side-720x348',
 entryRoof:'entry-roof-occlusion-720x348',leftPost:'entry-left-post-occlusion-720x348',
 rightPost:'entry-right-post-occlusion-720x348'
};
for(const [key,name] of Object.entries(pixelFiles))paths[key]='assets/fox-shrine/'+name+'.webp'+(key==='gallery'?'?v=fox-joinery-1':'');
for(const [key,name] of Object.entries(muralFiles))paths[key]='assets/fox-shrine/'+name;
const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'};

async function start(){
 const art=Object.fromEntries(await Promise.all(Object.entries(paths).map(async ([key,path])=>{
  const img=new Image();img.src=new URL(path,root).href;await img.decode();return [key,img];
 })));
 // The two overhead plates overlap. The turn supplies the north end and the
 // entrance supplies the actual roof. The edge is blended once, not per frame.
 const geo=PIXEL_OVERHEAD;
 const plan=document.createElement('canvas');plan.width=geo.width;plan.height=geo.height;
 const paint=plan.getContext('2d',{alpha:false});
 paint.fillStyle='#080915';paint.fillRect(0,0,geo.width,geo.height);
 paint.drawImage(art.turn,0,0);
 // Widen the empty cave void without a visible image boundary on the right.
 paint.drawImage(art.turn,719,0,1,348,720,0,geo.width-720,348);
 paint.drawImage(art.entry,0,geo.joinY-geo.entryY,1,348+geo.entryY-geo.joinY,
  0,geo.joinY,geo.entryX,348+geo.entryY-geo.joinY);
 paint.drawImage(art.entry,0,geo.joinY-geo.entryY,720,348+geo.entryY-geo.joinY,
  geo.entryX,geo.joinY,720,348+geo.entryY-geo.joinY);
 for(let y=geo.joinY-geo.blend;y<geo.joinY;y++){
  paint.globalAlpha=(y-geo.joinY+geo.blend)/geo.blend;
  paint.drawImage(art.entry,0,y-geo.entryY,720,1,geo.entryX,y,720,1);
 }
 paint.globalAlpha=1;
 // Place the matching corner mark behind the walkable band (y >= 181).
 paint.imageSmoothingEnabled=false;
 drawCornerMark(paint,art.joinery);
 let axisArt;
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
 function axialArt(){return axisArt??=createAxisArt(plan,art.turn,art.joinery);}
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
  if(p.i===13)dissolve();
  autosave();
  return true;
 }
 function nextEncounter(){return 9+Math.floor(Math.random()*5);}
 function clear(){held.clear();pending=null;}
 function announce(text){delete notice.dataset.anchor;notice.value=text;notice.hidden=false;}
 window.KIKOKU_SAVE_SNAPSHOT=()=>({scene:'fox',position:passage?
   {x:passage.x,y:PASSAGE_SEGMENT,face:passage.face}:axis?axisCheckpoint(axis.x,axis.face):model.position()});
 function autosave(){window.parent?.KIKOKU_GAME?.autosave?.(window);}
 function dissolve(){if(!matchMedia('(prefers-reduced-motion: reduce)').matches)cv.animate([{opacity:.2},{opacity:1}],{duration:240});}
 function goOverlook(){
  const [x,y]=OVERLOOK_ENTRY;clear();leaving=true;
  sessionStorage.setItem(RESTORE_POSITION_KEY,JSON.stringify({scene:'field',position:{x,y,row:1,foxCache:true}}));
  window.KIKOKU_ROUTE.go(new URL('../../field/?from=fox-overlook',import.meta.url));
 }
 function backToMural(){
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
  const [vw,vh]=(pixel||passage||axis)?PIXEL_VIEWPORT:[W,H];
  const scale=Math.min(width/vw,height/vh),left=(width-vw*scale)/2,top=(height-vh*scale)/2;
  g.resetTransform();g.fillStyle='#100d13';g.fillRect(0,0,width,height);
  g.setTransform(scale,0,0,scale,left,top);g.save();g.beginPath();g.rect(0,0,vw,vh);g.clip();
  if(axis){
   drawAxisBackdrop(g,axialArt(),axisFoot(axis.x),vw,vh,(x,y)=>player(x,y,moving,axis.face));
   g.restore();
   const j=AXIS_JUNCTIONS.find(g=>Math.abs(g.distance-axis.x)<=24);
   const label=j?'中央の直通路｜第'+j.gate+'の格子':'中央の直通路｜祭壇 ↑　楼門 ↓';
   if(area.textContent!==label)area.textContent=label;
   if(lastArea!==AXIS_SEGMENT)notice.hidden=true;
   cv.dataset.view='central-axis';cv.dataset.segment=String(AXIS_SEGMENT);
   cv.dataset.arrived='false';cv.dataset.shortcut='open';cv.dataset.gate=j?String(j.gate):'';
   lastArea=AXIS_SEGMENT;return;
  }
  if(passage){
   drawPassage(g,passageArt);
   player(360,272-passage.x,moving,passage.face);
   g.restore();
   if(lastArea!==PASSAGE_SEGMENT){
    area.textContent='絵の裏の隠し通路';
    announce('上へ進むと高台、下へ戻ると絵の前。');
   }
   cv.dataset.view='hidden-passage';cv.dataset.segment=String(PASSAGE_SEGMENT);
   cv.dataset.arrived='false';lastArea=PASSAGE_SEGMENT;
   return;
  }else if(pixel?.view==='overhead'&&shortcutOpen){
   const y=pixel.y+AXIS_LOBBY_SHIFT;
   drawAxisBackdrop(g,axialArt(),{x:pixel.x,y},vw,vh,(x,y)=>player(x,y,moving),(sx,sy)=>{
    if(pixel.y<=385)for(const post of [art.leftPost,art.rightPost])
     g.drawImage(post,geo.entryX-sx,geo.entryY+AXIS_LOBBY_SHIFT-sy);
    if(pixelRoofInFront(pixel))g.drawImage(art.entryRoof,geo.entryX-sx,geo.entryY+AXIS_LOBBY_SHIFT-sy);
   });
  }else if(pixel?.view==='overhead'){
   const clamp=(v,max)=>Math.round(Math.max(0,Math.min(max,v)));
   const sx=clamp(pixel.x-vw/2,geo.width-vw),sy=clamp(pixel.y-204,geo.height-vh);
   g.imageSmoothingEnabled=false;
   g.drawImage(plan,-sx,-sy);
   player(pixel.x-sx,pixel.y-sy,moving);
   g.imageSmoothingEnabled=false;
   if(pixel.y<=385){
    for(const post of [art.leftPost,art.rightPost])g.drawImage(post,geo.entryX-sx,geo.entryY-sy);
   }
   if(pixelRoofInFront(pixel))g.drawImage(art.entryRoof,geo.entryX-sx,geo.entryY-sy);
  }else if(pixel?.view==='gallery'){
   g.imageSmoothingEnabled=false;
   g.drawImage(art.gallery,0,0);
   paintLight(g,[[518,240]],([x,y])=>({x,y}),fx,reducedMotion.matches,vw,275);
   player(pixel.x,pixel.y,moving);
  }else if(p.i>=12){
   const pos=altarStageAt(p),z=CENTER_ZOOM,w=W/z,h=H/z;
   const sx=530+(pos.x-752)*.4;
   const focus=p.i===13?Math.max(0,1-Math.abs(pos.x-852)/210):0;
   const sy=143+(pos.y-355)*.2-33*focus*focus;
   g.drawImage(art.base,sx,sy,w,h,0,0,W,H);
   if(shortcutOpen&&p.i===13){
    // The short apron begins on the altar deck. The lower decorative grille
    // is not the connector, and is outside the near-end framing.
    const left=(814-sx)*z,top=(367-sy)*z;
    g.imageSmoothingEnabled=false;
    g.drawImage(art.turn,176,182,88,27,left,top,76*z,27*z);
    g.fillStyle='#1b15223b';g.fillRect(left,top,76*z,27*z);
    g.fillStyle='#4d2522';g.fillRect(left,top,3*z,27*z);g.fillRect(left+73*z,top,3*z,27*z);
   }
   paintLight(g,SHRINE_LIGHTS.altar,([x,y])=>({x:(x-sx)*z,y:(y-sy)*z}),fx,reducedMotion.matches,vw,([x])=>(Math.min(367,x>1120?350:359)-sy)*z);
   player((pos.x-sx)*z,(pos.y-sy)*z,moving);
  }else{
   const bg=art[r.type]??art.corridor,worldW=r.len+90,goal=Math.max(0,Math.min(worldW-W,sideScreenX(r,p.x)-W/2));
   cam=lastArea!==p.i?goal:cam+(goal-cam)*(1-Math.exp(-dt*19));
   const floor=bg.height*.86;
   const cut=r.type==='corridor'?(p.i%3)*.115:0,sw=bg.width*(1-cut);
   const sx=p.i%2?bg.width*cut:0;
   const junction=AXIS_JUNCTIONS.find(j=>j.gate>1&&j.segment===p.i);
   const projectX=x=>(x-sx)/sw*worldW-cam;
   const gallery=drawMuralWall(g,art,p.i,worldW,cam,muralFx);
   if(junction){
    drawJoinedSide(g,art.gateSide,art.joinery,worldW,sideScreenX(r,junction.progress),cam,gateAmount);
   }else if(!gallery){
    g.drawImage(bg,sx,0,sw,floor,-cam,0,worldW,301);
    g.drawImage(bg,sx,floor,sw,bg.height-floor,-cam,301,worldW,44);
   }
   const dark=g.createLinearGradient(0,328,0,376);dark.addColorStop(0,'#140d1200');dark.addColorStop(.58,'#120c11');dark.addColorStop(1,'#100c11');
   g.fillStyle=dark;g.fillRect(0,328,W,66);
   if(junction){
    const join=sideScreenX(r,junction.progress)-cam;
    paintLight(g,[[join-86,260],[join+86,260]],([x,y])=>({x,y}),fx,reducedMotion.matches,vw,304);
   }else if(!gallery)paintLight(g,SHRINE_LIGHTS[r.type],([x,y])=>({x:projectX(x),y:y/floor*301}),fx,reducedMotion.matches,vw,318);
   if(r.type==='mural'){
    // A faint join in the floor is all that's visible on first arrival.
    const x=sideScreenX(r,muralHatchPoint(r.len))-cam;
    g.fillStyle='#4b3432';g.fillRect(x-13,316,26,3);
    g.fillStyle=hatchExamined?'#ae8d5e':'#795344';g.fillRect(x-10,315,20,1);
   }
   player(sideScreenX(r,p.x)-cam,SIDE_LANE_Y-sideDepth,moving);
   for(const side of [-1,1]){
    const x=(side<0?22:worldW-45)-cam;
    if(x>W||x+23<0)continue;
    const shade=g.createLinearGradient(x,0,x+23,0);
    shade.addColorStop(side<0?0:1,'#140a10f5');shade.addColorStop(side<0?1:0,'#321a14df');
    g.fillStyle=shade;g.fillRect(x,43,23,285);
   }
  }
  g.restore();
  if(lastArea!==p.i)notice.hidden=true;
  const wayOut=pixel?.view==='overhead'&&pixel.x>=396&&pixel.y<255;
  const backToHall=p.i===12&&p.x<segments[12].len*.3;
  const hint=shortcutOpen?(shortcutHint(p)||(sideAxisTarget(p,'up',gateAmount>=.96)?'中央の直通路 ↑':'')):'';
  const label=r.label+(r.gate?'｜第'+r.gate+'の格子':'')+(hint?'｜'+hint:wayOut?'｜外へ ↓':backToHall?'｜壁画の回廊へ ↑':'');
  cv.dataset.shortcut=shortcutOpen?(gateAmount>=.96?'open':'opening'):'locked';
  if(area.textContent!==label)area.textContent=label;
  cv.dataset.view=pixel?.view??r.type;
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
   const z=WORLD_SCENE_ZOOM,steps=hizukiWalkDistance(elapsed,z)*z*pixelScaleForSegment(p.i);
   const door=walkSideDoor(p,input,steps,shortcutOpen&&gateAmount>=.96,sideDepth);
   if(door){
    sideDepth=door.depth;p.face=door.face;p.stride+=door.moved;moving=door.moved>0;
    if(door.target){axis=restoreAxis(door.target);dissolve();autosave();}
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
