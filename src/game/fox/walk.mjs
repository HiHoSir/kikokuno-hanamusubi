import {grid,lamps,threshold,altar,entry} from './layout.mjs';
import {CAVE_TILE as tile,caveCellCenter} from '../../../data/maps/cave/floors.mjs';
import {createCaveTerrain,drawCaveRim,CAVE_DARK} from '../cave/terrain-art.mjs';
import {hizukiWalkDistance,makeWalk} from '../village/movement.mjs?v=shared-walk-1';

import {drawCharacter} from '../village/residents.mjs';
import {paddedCameraStart} from '../ui/padded-camera.mjs';
import {WORLD_SCENE_ZOOM} from '../ui/world-scale.mjs';
import {bindDialogue} from '../village/dialogue.mjs';
import {advanceStoryStage,readStoryStage} from '../story/chapter-one.mjs';
import {consumeRestorePosition} from '../save/save-game.mjs';

import {BATTLE_REQUEST_KEY,FOX_BOSS_ID} from '../battle/rules.mjs';

const revelation=[
  "白狐の使い「よく来たね、緋月。人と鬼の契りが憎しみを鎮めたとき、誰かの名も、帰る場所も、守ると誓った約束も……人々は忘れた。」",
  "緋月「だったら思い出せばいい。全部取り戻して、もう一度やり直せば！」",
  "白狐の使い「それができるなら、どれほどよかったか。……お前が忘れたのは誰かの名ではない。お前自身が交わした約束だ。」",
  "緋月「わたしの……約束？」",
  "白狐の使い「続きを知りたければ、海の向こうへ行くことだ。だが真実は、誰もが望む姿とは限らないよ。」",
  "緋月「潮平さんは、相手の名前を忘れても浜で待ってた。わたしも会いに行く。約束を交わした相手がいるんだもの。」"
];
const root=new URL('../../../',import.meta.url);
const scene=document.querySelector('#scene'),load=document.querySelector('#load');
const ctx=scene.getContext('2d',{alpha:false});
const notice=document.querySelector('#notice');

const directions={up:[0,-1,1],down:[0,1,0],left:[-1,0,3],right:[1,0,2]};
const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'};
async function image(path){
 const bitmap=new Image();
 bitmap.src=new URL(path,root);
 await bitmap.decode();
 return bitmap;
}


async function start(){
 const [floorArt,cliffArt,heroArt,gateArt,lampArt,foxArt]=await Promise.all([
  'assets/cave/floor-material-atlas.png','assets/waterfall/cliff-face-724x543.png',
  'assets/characters/hizuki/walk-4dir-80x112.png','assets/tenyo/torii-gate-v2.png',
  'assets/tenyo/tenyo-stone-lantern.png','assets/enemies/kagekyubi.png'
 ].map(image));
 const {ground,rim}=createCaveTerrain({grid,exit:[19,32]},floorArt,cliffArt);
 const {width,height}=ground,blocked=new Uint8Array(width*height);
 grid.forEach((row,j)=>[...row].forEach((cell,i)=>{
  if(cell==='#')for(let y=j*tile;y<(j+1)*tile;y++)blocked.fill(1,y*width+i*tile,y*width+(i+1)*tile);
 }));
 const walk=makeWalk(width,height,blocked,8),inputs=new Map();
 const restored=consumeRestorePosition('fox');
 let stage=readStoryStage(),lights=stage==='foxVictory'||stage==='complete'?3:(restored?.lights??0);
 let [x,y]=caveCellCenter(stage==='foxVictory'?[19,8]:entry);
 if(restored&&walk.canStand(restored.x,restored.y)){x=restored.x;y=restored.y;}
 let face=restored?.face??1,distance=0,last=0,pending=null,paused=false,leaving=false,timer;
 const clear=()=>{inputs.clear();pending=null;};
 const autosave=()=>window.parent.KIKOKU_GAME.autosave(window);
 window.KIKOKU_SAVE_SNAPSHOT=()=>({scene:'fox',position:{x,y,face,lights}});
 function tell(message){notice.textContent=message;notice.hidden=false;clearTimeout(timer);timer=setTimeout(()=>notice.hidden=true,4500);}
 const dialogue=bindDialogue(clear,()=>{
  if(stage==='fox'){
   sessionStorage.setItem(BATTLE_REQUEST_KEY,JSON.stringify({enemyId:FOX_BOSS_ID,at:Date.now(),foxPosition:{x,y,face,lights}}));
   leaving=true;window.KIKOKU_ROUTE.go(new URL('../battle/',import.meta.url));
  }else if(stage==='foxVictory'){
   stage=advanceStoryStage('complete');autosave();tell('第1章「花の声が消える里」完');
  }
 });
 const near=(cell,px,py,radius)=>{const [tx,ty]=caveCellCenter(cell);return Math.hypot(tx-px,ty-py)<radius;};
 const occupied=(px,py)=>lights!==3&&Math.floor(px/tile)===19&&Math.floor(py/tile)===12||
  lamps.some(cell=>near(cell,px,py,17))||near(altar,px,py,32);
 function interact(){
  if(paused||leaving)return;
  if(dialogue.active){dialogue.advance();return;}
  const i=lamps.findIndex(cell=>near(cell,x,y,62));
  if(i>=0){
   lights|=1<<i;autosave();
   tell(lights===3?'二つの狐火が呼び合い、奥宮の結界が消えた。':(i?'東':'西')+'の灯籠に狐火が宿った。');return;
  }
  if(near(threshold,x,y,88)&&lights!==3){tell('東西の回廊に眠る狐火を、二つとも灯せ。');return;}
  if(near(altar,x,y,84)){
   if(stage==='fox')dialogue.openLines(['九本の尾が広がり、水鏡の狐が行く手に立った。']);
   else if(stage==='foxVictory')dialogue.openLines(revelation);
   else tell(stage==='complete'?'祠には静けさが戻った。':'奥宮には気配がない。');
  }
 }
 function draw(moving){
  const rect=scene.parentElement.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,3),scale=dpr*WORLD_SCENE_ZOOM;
  const w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);
  if(scene.width!==w||scene.height!==h){scene.width=w;scene.height=h;}
  const cx=paddedCameraStart(width,w/scale,x-w/scale/2),cy=paddedCameraStart(height,h/scale,y-h/scale/2-68);
  ctx.resetTransform();ctx.fillStyle=CAVE_DARK;ctx.fillRect(0,0,w,h);ctx.imageSmoothingEnabled=false;
  ctx.setTransform(scale,0,0,scale,-Math.round(cx*scale),-Math.round(cy*scale));ctx.drawImage(ground,0,0);
  const actors=[{depth:y,draw:()=>drawCharacter(ctx,{bitmap:heroArt,x,y,face,moving,distance})}];
  function prop(cell,art,lit=false){
   const [tx,ty]=caveCellCenter(cell);
   actors.push({depth:ty,draw:()=>{ctx.drawImage(art,tx-art.width/2,ty-art.height);
    if(lit){ctx.fillStyle='#abfff3';ctx.fillRect(tx-4,ty-44,8,8);}
   }});
  }
  lamps.forEach((cell,i)=>prop(cell,lampArt,lights&(1<<i)));
  for(const cell of [[17,27],[21,27],[15,17],[23,17],[15,8],[23,8]])prop(cell,lampArt,true);
  prop([19,28],gateArt);prop(threshold,gateArt);
  if(lights!==3){const [gx,gy]=caveCellCenter(threshold);ctx.fillStyle='#9cebe988';ctx.fillRect(gx-tile/2,gy-32,tile,36);}
  if(stage==='fox')prop(altar,foxArt);else prop(altar,lampArt,true);
  actors.sort((a,b)=>a.depth-b.depth).forEach(actor=>actor.draw());
  drawCaveRim(ctx,rim,x,y);
 }
 function frame(now){
  if(leaving)return;
  const dir=pending??[...inputs.values()].at(-1);pending=null;
  let moving=false;
  if(dir&&!paused&&!dialogue.active){
   const [dx,dy,row]=directions[dir],step=hizukiWalkDistance(Math.min(40,now-(last||now)));
   const [nx,ny]=walk.move(x,y,dx*step,dy*step,occupied);
   moving=nx!==x||ny!==y;distance+=Math.hypot(nx-x,ny-y);x=nx;y=ny;face=row;
   if(dy>0&&y>32.5*tile){leaving=true;window.KIKOKU_ROUTE.go(new URL('../../field/?from=fox',import.meta.url));return;}
  }
  last=now;draw(moving);requestAnimationFrame(frame);
 }
 load.hidden=true;autosave();
 if(stage==='foxVictory')dialogue.openLines(revelation);
 else tell('九尾の祠　東西の灯籠に狐火を灯せ');
 for(const button of document.querySelectorAll('[data-dir]')){
  button.addEventListener('pointerdown',event=>{
   if(event.button!==0||paused||dialogue.active)return;
   event.preventDefault();button.setPointerCapture(event.pointerId);
   pending=button.dataset.dir;inputs.set(event.pointerId,pending);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])
   button.addEventListener(type,event=>inputs.delete(event.pointerId));
 }
 document.querySelector('#action-a').addEventListener('click',interact);
 addEventListener('keydown',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey||paused||event.repeat)return;
  if(keys[event.key]&&!dialogue.active){
   event.preventDefault();pending=keys[event.key];inputs.set(event.key,pending);
  }else if(['Enter',' ','z'].includes(event.key)&&event.target?.tagName!=='BUTTON'){
   event.preventDefault();interact();
  }
 });
 addEventListener('keyup',event=>inputs.delete(event.key));
 addEventListener('blur',clear);
 addEventListener('game-menu-open',()=>{paused=true;clear();});
 addEventListener('game-menu-close',()=>{paused=false;});
 requestAnimationFrame(frame);
}
if(window.KIKOKU_ROUTE.admitted)start().catch(error=>{load.textContent='祠を読み込めませんでした。';console.error(error);});
