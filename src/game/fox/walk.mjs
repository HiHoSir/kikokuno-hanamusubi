import {ENTRY_ROOF_FOREGROUND} from '../../../data/maps/fox-shrine/entry-foreground.mjs';
import {segments,createWalk,pointAt,CENTER_ZOOM} from './layout.mjs';
import {WORLD_SCENE_ZOOM,WORLD_ACTOR_FRAME,WORLD_ACTOR_FOOT} from '../ui/world-scale.mjs';
import {hizukiWalkDistance} from '../village/movement.mjs';
import {readStoryStage} from '../story/chapter-one.mjs';
import {consumeRestorePosition} from '../save/save-game.mjs';
import {BATTLE_REQUEST_KEY,chooseEncounter} from '../battle/rules.mjs';

const cv=document.querySelector('#scene'),g=cv.getContext('2d',{alpha:false});
const load=document.querySelector('#load'),notice=document.querySelector('#notice'),area=document.querySelector('#area');
const root=new URL('../../../',import.meta.url);
const W=852,H=394,GROUND=323;
const paths={
 base:'assets/fox-shrine/shrine-1672x941.webp',mural:'assets/fox-shrine/mural-1704x788.webp',
 corridor:'assets/fox-shrine/corridor-1254x604.webp',grille:'assets/fox-shrine/grille-1254x617.webp',
 hero:'assets/characters/hizuki/walk-4dir-80x112.png'
};
const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'};
const reverse={up:'down',left:'right',right:'left'};

async function start(){
 const art=Object.fromEntries(await Promise.all(Object.entries(paths).map(async ([key,path])=>{
  const img=new Image();img.src=new URL(path,root).href;await img.decode();return [key,img];
 })));
 const model=createWalk(),p=model.state,held=new Map(),portrait=matchMedia('(orientation: portrait)');
 let cam=0,lastArea=-1,lastTime=0,pending=null,paused=false,leaving=false,encounterDistance=nextEncounter();
 const quest=readStoryStage(),restored=consumeRestorePosition('fox'); model.restore(restored);
 function nextEncounter(){return 9+Math.floor(Math.random()*5);}
 function clear(){held.clear();pending=null;}
 function announce(text){notice.value=text;notice.hidden=false;}
 window.KIKOKU_SAVE_SNAPSHOT=()=>({scene:'fox',position:model.position()});
 function player(x,y,moving){
  g.fillStyle='#110e1499';g.beginPath();g.ellipse(x,y-1,9,2.5,0,0,Math.PI*2);g.fill();
  const [fw,fh]=WORLD_ACTOR_FRAME,[ax,ay]=WORLD_ACTOR_FOOT;
  const col=moving?[0,1,0,2][Math.floor(p.stride/13)%4]:0,z=WORLD_SCENE_ZOOM;
  g.imageSmoothingEnabled=false;
  g.drawImage(art.hero,col*fw,p.face*fh,fw,fh,x-z*ax,y-z*ay,z*fw,z*fh);
  g.imageSmoothingEnabled=true;
 }
 function draw(dt,moving){
  const rect=cv.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
  const width=Math.max(1,Math.round(rect.width*dpr)),height=Math.max(1,Math.round(rect.height*dpr));
  if(cv.width!==width||cv.height!==height){cv.width=width;cv.height=height;}
  const scale=Math.min(width/W,height/H),left=(width-W*scale)/2,top=(height-H*scale)/2;
  g.resetTransform();g.fillStyle='#100d13';g.fillRect(0,0,width,height);
  g.setTransform(scale,0,0,scale,left,top);g.save();g.beginPath();g.rect(0,0,W,H);g.clip();
  const r=segments[p.i];
  if(r.type==='entry'||r.type==='altar'){
   const pos=pointAt(p),end=r.type==='altar',z=end?CENTER_ZOOM:W/1070,w=W/z,h=H/z;
   const sx=end?530+(pos.x-752)*.4:Math.max(0,Math.min(art.base.width-w,pos.x-w/2));
   const sy=end?143+(pos.y-355)*.2:Math.max(0,Math.min(art.base.height-h,pos.y-319));
   g.drawImage(art.base,sx,sy,w,h,0,0,W,H);
   player((pos.x-sx)*z,(pos.y-sy)*z,moving);
   if(r.type==='entry'){
    // Repaint the solid roof at the exact same projection, in front of the actor.
    // The lower edge is open so the hero's feet can still be seen under the eaves.
    g.save();g.beginPath();
    for(const [i,[x,y]] of ENTRY_ROOF_FOREGROUND.entries()){
      const px=(x-sx)*z,py=(y-sy)*z;
      if(i===0)g.moveTo(px,py);else g.lineTo(px,py);
    }
    g.closePath();g.clip();
    g.drawImage(art.base,sx,sy,w,h,0,0,W,H);g.restore();
   }
  }else{
   const bg=art[r.type],worldW=r.len+90,goal=Math.max(0,Math.min(worldW-W,p.x+45-W/2));
   cam=lastArea!==p.i?goal:cam+(goal-cam)*(1-Math.exp(-dt*19));
   const floor=bg.height*(r.type==='mural'?.72:.86);
   const cut=r.type==='corridor'?(p.i%3)*.115:0,sw=bg.width*(1-cut),sx=p.i%2?bg.width*cut:0;
   g.drawImage(bg,sx,0,sw,floor,-cam,0,worldW,301);
   g.drawImage(bg,sx,floor,sw,bg.height-floor,-cam,301,worldW,44);
   const dark=g.createLinearGradient(0,324,0,376);dark.addColorStop(0,'#140d1200');dark.addColorStop(.58,'#120c11');dark.addColorStop(1,'#100c11');
   g.fillStyle=dark;g.fillRect(0,324,W,70);
   player(45+p.x-cam,GROUND,moving);
   for(const side of [-1,1]){
    const x=(side<0?22:worldW-45)-cam;
    if(x>W||x+23<0)continue;
    const shade=g.createLinearGradient(x,0,x+23,0);
    shade.addColorStop(side<0?0:1,'#140a10f5');shade.addColorStop(side<0?1:0,'#321a14df');
    g.fillStyle=shade;g.fillRect(x,43,23,285);
   }
  }
  g.restore();
  if(lastArea!==p.i){area.textContent=r.label+(r.gate?'｜第'+r.gate+'の格子':'');notice.hidden=true;}
  cv.dataset.segment=String(p.i);cv.dataset.arrived=String(p.i===13&&p.x===r.len);
  lastArea=p.i;
 }
 function encounter(){
  clear();
  sessionStorage.setItem(BATTLE_REQUEST_KEY,JSON.stringify({...chooseEncounter('fox-approach',Math.random),at:Date.now(),foxPosition:model.position()}));
  leaving=true;window.KIKOKU_ROUTE.go(new URL('../battle/',import.meta.url));
 }
 function frame(now){
  if(leaving)return;
  const elapsed=Math.min(40,Math.max(0,now-(lastTime||now)));lastTime=now;
  if(portrait.matches){requestAnimationFrame(frame);return;}
  let moving=false;
  const input=pending??[...held.values()].at(-1);pending=null;
  if(input&&!paused){
   const r=segments[p.i],dir=input===r.forward?1:input===reverse[r.forward]?-1:0;
   if(dir){
    const z=WORLD_SCENE_ZOOM,steps=hizukiWalkDistance(elapsed,z)*z;
    const out=model.advance(dir,steps);moving=out.moved>0;
    if(out.exit){leaving=true;window.KIKOKU_ROUTE.go(new URL('../../field/?from=fox',import.meta.url));return;}
    if(out.changed)clear();
    if(moving&&!out.changed&&r.encounters&&quest==='fox'){
     encounterDistance-=(out.moved/r.len)*r.gridSteps;
     if(encounterDistance<=0){encounter();return;}
    }
   }
  }
  draw(elapsed/1000,moving);requestAnimationFrame(frame);
 }
 for(const btn of document.querySelectorAll('[data-dir]')){
  btn.addEventListener('pointerdown',e=>{if(e.button!==0||paused||portrait.matches)return;e.preventDefault();btn.setPointerCapture(e.pointerId);pending=btn.dataset.dir;held.set(e.pointerId,pending);});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])btn.addEventListener(event,e=>{held.delete(e.pointerId);if(event==='pointercancel')pending=null;});
 }
 function interact(){
  if(paused||portrait.matches)return;
  if(p.i===13&&p.x===segments[13].len)announce('祭壇の前に立った。');
  else if(p.i===11)announce('壁画に、縁側で向かい合う二人が描かれている。');
 }
 document.querySelector('#action-a').addEventListener('click',interact);
 addEventListener('keydown',e=>{if(paused||portrait.matches||e.repeat||e.metaKey||e.ctrlKey||e.altKey)return;if(keys[e.key]){e.preventDefault();pending=keys[e.key];held.set(e.key,pending);}else if(['Enter','z',' '].includes(e.key)&&e.target?.tagName!=='BUTTON'){e.preventDefault();interact();}});
 addEventListener('keyup',e=>held.delete(e.key));
 addEventListener('blur',clear);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 portrait.addEventListener('change',clear);
 addEventListener('game-menu-open',()=>{paused=true;clear();});
 addEventListener('game-menu-close',()=>{paused=false;});
 load.hidden=true;draw(0,false);window.parent.KIKOKU_GAME.autosave(window);requestAnimationFrame(frame);
}
if(window.KIKOKU_ROUTE.admitted)start().catch(error=>{load.hidden=false;load.textContent='祠を読み込めませんでした。';console.error(error);});
