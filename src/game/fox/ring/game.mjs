import {projectHero} from './scale.mjs';
import {start,step,act,restore,links,names,COIN_X} from './route.mjs';
import {readShrineProgress,writeShrineProgress} from './progress.mjs';
import {readStoryStage} from '../../story/chapter-one.mjs';
import {altarAction,foxBossRequest,foxEndingLines,finishFoxEnding} from '../../story/fox-finale.mjs';
import {BATTLE_REQUEST_KEY} from '../../battle/rules.mjs';
import {RESTORE_POSITION_KEY,consumeRestorePosition} from '../../save/save-game.mjs';
import {PASSAGE_SEGMENT} from '../../../../data/maps/fox-shrine/secret.mjs';
const q=s=>document.querySelector(s), c=q('#game'), full=document.createElement('canvas'), g=full.getContext('2d',{alpha:false}), display=c.getContext('2d',{alpha:false});
full.width=768;
const paths=['','precinct','south-offering-hall','west-conflict','north-rite','east-bond','main-hall-exterior','main-hall-interior'];
const artRoot='../../../../assets/fox-shrine/'
const image=async url=>{const a=new Image;a.src=url;await a.decode();return a};
const restorePosition=consumeRestorePosition('foxRing'), progress=readShrineProgress();
const from=new URLSearchParams(location.search).get('from');
let state=restore({...start(),...(from==='hatch'?{id:5,x:575,y:455}:{}),...restorePosition,...progress}),msgEnd=0,fadeUntil=0,last=0,paused=false,leaving=false,ending=-1;
const held=new Map();
const save=()=>window.parent?.KIKOKU_GAME?.autosave?.(window);
const persist=()=>{try{writeShrineProgress(state)}catch{}save()};
const point=()=>({id:state.id,x:Math.round(state.x),y:Math.round(state.y),face:state.face});
window.KIKOKU_SAVE_SNAPSHOT=()=>({scene:'foxRing',position:point()});
const go=url=>{leaving=true;clear();window.KIKOKU_ROUTE.go(new URL(url,import.meta.url));};
function showEnding(){
 const next=++ending,panel=q('#finale'),line=foxEndingLines[next];clear();
 if(!line){panel.hidden=true;ending=-1;delete c.dataset.ending;return;}
 const [speaker,message,beat]=line;
 panel.hidden=false;panel.dataset.end=String(beat==='curtain');c.dataset.ending=beat;
 q('#finale-speaker').textContent=speaker;q('#finale-line').textContent=message;
 if(beat==='curtain'&&finishFoxEnding())save();
}
function clear(){held.clear();for(const b of document.querySelectorAll('[data-held]'))delete b.dataset.held}
const bind={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',a:'left',d:'right',w:'up',s:'down'};
function show(text){if(!text)return;q('#message').textContent=text;q('#message').hidden=false;msgEnd=performance.now()+3550}
function use(){
 if(paused||leaving)return;
 if(ending>=0){showEnding();return;}
 const old=state;
 if(old.id===7&&Math.abs(old.x-384)<=82&&old.y<=410){
  const action=altarAction(readStoryStage(),true);
  if(action==='boss'){
   const req=foxBossRequest(point());
   if(req){sessionStorage.setItem(BATTLE_REQUEST_KEY,JSON.stringify({...req,inariRebuild:true}));go('../../battle/');}
  }else if(action==='ending')showEnding();
  else if(action==='finished')show('祭壇の狐火は、静かに燃えている。');
  return;
 }
 if(old.id===5&&old.torn&&old.coin>0&&old.fx===0&&Math.abs(old.x-575)<31){
  sessionStorage.setItem(RESTORE_POSITION_KEY,JSON.stringify({scene:'fox',position:{x:4,y:PASSAGE_SEGMENT,face:1,foxRing:true}}));
  go('../');return;
 }
 state=act(state);if(state.note)show(state.note);
 if(old.coin!==state.coin){persist();if(state.coin===2)fadeUntil=performance.now()+170}
}
addEventListener('game-menu-open',()=>{paused=true;clear();});
addEventListener('game-menu-close',()=>{paused=false;});
addEventListener('keydown',e=>{if(paused||e.altKey||e.ctrlKey||e.metaKey)return;const d=bind[e.key];if(d){e.preventDefault();held.set(e.key,d)}else if(['z','Z','x','X','Enter',' '].includes(e.key)&&!['BUTTON','A'].includes(document.activeElement?.tagName)){e.preventDefault();if(!e.repeat)use()}});
addEventListener('keyup',e=>held.delete(e.key));addEventListener('blur',()=>{clear();save()});
document.addEventListener('visibilitychange',()=>{clear();save()});addEventListener('pagehide',save);window.visualViewport?.addEventListener('resize',clear);
for(const b of document.querySelectorAll('[data-dir]')){
 b.onpointerdown=e=>{if(paused||ending>=0||e.button!==0)return;e.preventDefault();b.setPointerCapture(e.pointerId);held.set(e.pointerId,b.dataset.dir);b.dataset.held='1'};
 for(const k of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(k,e=>{held.delete(e.pointerId);delete b.dataset.held});
 b.oncontextmenu=e=>e.preventDefault();
}
q('#act').onclick=use;
function enterStairs(){go('../ascent/?from=shrine');}
try{
 const [maps,hero,torn,shadow,open,exteriorOpen]=await Promise.all([Promise.all(paths.map((p,i)=>i?image(artRoot+'compound/'+p+'.webp'):null)),image('../../../../assets/characters/hizuki/walk-4dir-80x112.png'),image(artRoot+'compound/torn.webp'),image(artRoot+'shadow-nine-tail-soft-360x198.webp'),image(artRoot+'compound/front-open.webp'),image(artRoot+'compound/precinct-open.webp')]);
 q('#load').hidden=true;
 function tick(t){
  const dt=last?(t-last)/1000:0;last=t;
  const ds=[...held.values()],dx=+ds.includes('right')-+ds.includes('left'),dy=+ds.includes('down')-+ds.includes('up');
  const before=state, old=state.id;
  if(leaving)return;
  if(t>=fadeUntil&&!paused&&ending<0)state=step(state,dx,dy,dt);
  else if(paused||ending>=0)state={...state,moving:false};
  if(state.exit==='stairs'){enterStairs();return}
  if(old!==state.id){fadeUntil=t+118;q('#message').hidden=true;save()}
  if(!before.torn&&state.torn){show(state.note);persist()}
  if(state.id===5&&before.fx>0&&state.fx===0&&state.coin===0)show('絵巻の下の床が、かすかに光っている。');
  if(msgEnd&&t>msgEnd){msgEnd=0;q('#message').hidden=true}
  const {id,x,y,fx}=state, art=maps[id], h=Math.round(full.width*art.height/art.width);
  if(full.height!==h)full.height=h;
  const scale=h/512, feet=y*scale, heroView=projectHero(id,y), spriteScale=heroView.scale;
  g.imageSmoothingEnabled=false;g.drawImage(art,0,0,full.width,h);
  if(id===1&&state.coin===2)g.drawImage(exteriorOpen,615/1672*768,455/941*h,440/1672*768,315/941*h);
  if(id===2&&state.coin===2&&open)g.drawImage(open,232,202*scale,305,230*scale);
  if(id===5&&(state.torn&&fx<.40))g.drawImage(torn,238,224*scale,300,118*scale);
  if(id===5&&state.torn&&fx===0&&state.coin===0){
   const cy=457*scale,alpha=.60+.40*Math.sin(t/205)**2;
   g.save();g.globalAlpha=alpha*.38;g.fillStyle='#ffb45e';g.beginPath();g.ellipse(COIN_X,cy,24,10*scale,0,0,Math.PI*2);g.fill();
   g.globalAlpha=alpha;g.fillStyle='#ffe6a0';g.fillRect(COIN_X-2,cy-12,4,16);g.fillRect(COIN_X-8,cy-6,16,4);
   g.fillStyle='#fff5cc';g.fillRect(COIN_X-2,cy-6,4,4);if(Math.sin(t/230)>.1){g.fillRect(COIN_X+13,cy-12,3,3);g.fillRect(COIN_X-14,cy+3,3,3)}g.restore();
  }
  if(id===5&&fx>.40){g.save();g.globalAlpha=.83*Math.min(1,(1.45-fx)*4,(fx-.40)*3);g.drawImage(shadow,234,180*scale,307,169*scale);g.restore()}
  g.fillStyle='#120d0b88';g.beginPath();g.ellipse(x,feet,18*spriteScale+5,5*spriteScale+1,0,0,Math.PI*2);g.fill();
  const sw=80*spriteScale,sh=112*spriteScale,col=state.moving?[0,1,0,2][Math.floor(state.phase*4)%4]:0;
  g.drawImage(hero,col*80,state.face*112,80,112,Math.round(x-sw/2),Math.round(feet-106*spriteScale),Math.round(sw),Math.round(sh));
  if(id===1&&y<408){
   for(const [u,v,w,k] of [[725,568,210,16],[678,632,105,52]]){
    g.drawImage(art,u*art.width/1672,v*art.height/941,w*art.width/1672,k*art.height/941,u/1672*768,v/941*h,w/1672*768,k/941*h);
   }
  }
  if(t<fadeUntil){g.fillStyle='rgba(9,13,13,'+((fadeUntil-t)/200)+')';g.fillRect(0,0,768,h)}
  const fitted=Math.max(250,Math.min(h,Math.round(full.width*innerHeight/Math.max(1,innerWidth))));
  if(c.height!==fitted)c.height=fitted;
  const crop=Math.round((h-fitted)*.91);
  display.imageSmoothingEnabled=false;
  display.drawImage(full,0,crop,768,fitted,0,0,768,fitted);
  const area=names[id],coin=['古銭なし','古銭あり','柵 開'][state.coin];if(q('#area').textContent!==area)q('#area').textContent=area;if(q('#coin').textContent!==coin)q('#coin').textContent=coin;
  c.dataset.map=id;c.dataset.x=Math.round(x);c.dataset.y=Math.round(y);c.dataset.torn=String(state.torn);c.dataset.heroHeight=Math.round(heroView.visibleHeight);
  q('#act').disabled=fx>0;
  requestAnimationFrame(tick);
 }
 requestAnimationFrame(tick);
}catch(e){console.error(e);q('#area').textContent='読み込めませんでした';show('再読み込みしてください。')}
