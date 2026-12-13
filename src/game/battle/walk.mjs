import {isFoxBossRequest,applyFoxBattleOutcome,FOX_BOSS_ID} from '../story/fox-finale.mjs';
import {battleTerrainFor} from "./terrain.mjs";
import {findArt,learnedArts} from './arts.mjs';
import {waterfallFieldPoint} from '../../../data/maps/waterfall/scene.mjs';
import {forestFieldPoint} from '../../../data/maps/forest/scene.mjs';
import {FIELD_RETURN_KEY,BATTLE_REQUEST_KEY,ENEMIES,carriedConsumables,createBattle,encounterAnnouncement,readPlayer,savePlayer} from './rules.mjs?v=equipment-4slots-2-cove-shells-1-shiomachi-gear-1-cave-quest-1-finds-1-guardian-1-regional-1-promotion-pace-1-early-curve-1-table-1-regional-balance-1-pools-1-forest-palettes-1-facing-1-tunnel-puzzle-1-tunnel-floors-1-inn-rescue-1-leaf-ambush-forest-gear-kozuene-shop-arts30-fox-overlook-1-gear-set-1-fox-shrine-polish-1-fox-formations-1-scroll-spirit-1';
import {CAVE_BOSS_ID,CAVE_FLOORS,CAVE_TOOL_NAME,caveCellCenter} from '../../../data/maps/cave/floors.mjs?v=cave-maps-1-stair-links-1-exploration-1-guardian-1-stairs-2-rise-1-topdown-1-mountain-tunnel-1-tunnel-puzzle-1-tunnel-floors-1';
import {readVisits,nearestInn,rescueLocation,innName} from '../story/inn-rescue.mjs';
import {saveAutoGame,routeForSavedGame,RESTORE_POSITION_KEY} from '../save/save-game.mjs?v=save-slots-1-shiomachi-gear-1-cave-quest-1-ushiohei-hammer-1-finds-1-guardian-1-mountain-tunnel-1-tunnel-puzzle-1-tunnel-floors-1-inn-rescue-1-ff-area-1-forest-gear-kozuene-shop-waterfall-1-kyubi-1-fox-overlook-1-gear-set-1-fox-shrine-polish-1-fox-open-floor-1-fox-shortcut-1-fox-scroll-gallery-1';

const root=new URL('../../../',import.meta.url);
const el=id=>document.getElementById(id);
const list=el('command-list'),title=el('command-title'),message=el('battle-message');
const hero=el('hero-image'),heroFigure=el('hero-figure'),enemyFigure=el('enemy-figure');
const enemyImage=el('enemy-image'),enemyLabel=el('enemy-label');
const enemyFigure2=el('enemy-figure-2'),enemyImage2=el('enemy-image-2'),enemyLabel2=el('enemy-label-2');
const hp=el('hp-label'),mp=el('mp-label'),level=el('level-label'),resources=el('resource-label');
const hpMeter=el('hp-meter'),mpMeter=el('mp-meter'),intro=el('encounter');
const image=(path)=>new URL(path,root).href;
const posePaths=Object.freeze({
  idle:'assets/characters/hizuki/battle/idle.png',
  attack:'assets/characters/hizuki/battle/attack.png',
  skill:'assets/characters/hizuki/battle/skill.png',
  hit:'assets/characters/hizuki/battle/hit.png',
  guard:'assets/characters/hizuki/battle/guard.png',
  victory:'assets/characters/hizuki/battle/victory.png',
});
let request=null;
try{
  const value=JSON.parse(sessionStorage.getItem(BATTLE_REQUEST_KEY)||'null');
  if(value && ENEMIES[value.enemyId] && Number.isFinite(value.at) &&
    Date.now()-value.at<120000&&(value.enemyId!==FOX_BOSS_ID||isFoxBossRequest(value)))request=value;
  sessionStorage.removeItem(BATTLE_REQUEST_KEY);
}catch{}
const ids=request?.enemyIds;
const shrineLineup=request?.zone==='fox-shrine'&&(request.foxPosition||request.foxAscent)&&
 Array.isArray(ids)&&ids.length>=1&&ids.length<=2&&ids.length===request.count&&
 ids[0]===request.enemyId&&ids.every(id=>Object.hasOwn(ENEMIES,id)&&id!==CAVE_BOSS_ID&&id!==FOX_BOSS_ID);
const battle=createBattle(shrineLineup?ids:request?.enemyId||'field-oni',readPlayer(),Math.random,request?.count||1,request?.inariRebuild===true&&isFoxBossRequest(request));
const {state}=battle;
const caveBoss=request?.enemyId===CAVE_BOSS_ID,foxBoss=isFoxBossRequest(request);
const cavePosition=request?.cavePosition;
const hasCavePosition=Number.isInteger(cavePosition?.floor)&&Boolean(CAVE_FLOORS[cavePosition.floor])&&
 Number.isFinite(cavePosition.x)&&Number.isFinite(cavePosition.y);
let caveReturn=hasCavePosition?{scene:'cave',position:cavePosition}:null;
if(caveBoss&&!caveReturn){
  // Older battle requests may lack a position. Use the guardian's approach.
  const floor=CAVE_FLOORS.findIndex(area=>area.boss);
  const [col,row]=CAVE_FLOORS[floor].boss;
  const [x,y]=caveCellCenter([col,row+1]);
  caveReturn={scene:'cave',position:{x,y,floor,face:1}};
}
let fieldPoint=null;
try{fieldPoint=JSON.parse(sessionStorage.getItem(FIELD_RETURN_KEY));}catch{}
const fp=request?.forestPosition;
const forestReturn=Number.isFinite(fp?.x)&&Number.isFinite(fp?.y)?{scene:'forest',position:fp}:null;
const wp=request?.waterfallPosition;
const waterfallReturn=Number.isFinite(wp?.x)&&Number.isFinite(wp?.y)?{scene:'waterfall',position:wp}:null;
const kp=request?.foxPosition;
const foxReturn=isFoxBossRequest(request)?{scene:'foxRing',position:kp}:request?.foxAscent&&Number.isFinite(request.foxAscent.x)&&Number.isFinite(request.foxAscent.y)?{scene:'foxAscent',position:request.foxAscent}:Number.isFinite(kp?.x)&&Number.isInteger(kp?.y)?{scene:'fox',position:kp}:null;
const explorationReturn=caveReturn??forestReturn??waterfallReturn??foxReturn;
if(waterfallReturn)fieldPoint=waterfallFieldPoint;
if(forestReturn)fieldPoint=forestFieldPoint;
if(foxReturn)fieldPoint={x:40*32+16,y:5*32+16};
const rescueVillage=nearestInn(readVisits(localStorage),fieldPoint,caveReturn?.position);
const rescue=rescueLocation(rescueVillage);
const caveBattle=Boolean(caveReturn);
if(caveReturn||foxReturn){
 const scene=document.querySelector('main');
 scene.dataset.battleTerrain=foxBoss?'inari-final':foxReturn?.scene==='foxAscent'?'fox-outdoor-path':battleTerrainFor({caveReturn,foxReturn});
 scene.classList.toggle('large-enemy',caveBoss);
}
const audio=()=>globalThis.KIKOKU_AUDIO;
let mode='main',selected=0,ready=false,locked=false,targetCommand=null,targetReturn='main';
const commands={
  main:[['たたかう','attack'],['術','magic'],['道具','items'],['防御','guard'],...(foxBoss?[]:[['にげる','flee']])],
  get magic(){return [...learnedArts(state.hero.lv).map(art=>[art.name+'  技'+art.cost,art.id]),['もどる','back']];},
  items:[['薬草','herb'],['もどる','back']],
  result:[['フィールドへ戻る','return']]
};
function sound(name){audio()?.se?.(name);}
function pose(name='idle'){
  const path=posePaths[name]||posePaths.idle;
  if(hero.dataset.pose!==name){hero.src=image(path);hero.dataset.pose=name;}
}
function flash(node,cssClass){
  node.classList.remove(cssClass);
  void node.offsetWidth;
  node.classList.add(cssClass);
  setTimeout(()=>node.classList.remove(cssClass),410);
}
function updateEnemies(){
  const two=state.enemies.length>1;
  const stage=el('battle-stage');
  stage.classList.toggle('pair',two);
  stage.classList.toggle('target-mode',mode==='targets');
  const figures=[enemyFigure,enemyFigure2],images=[enemyImage,enemyImage2],labels=[enemyLabel,enemyLabel2];
  const alive=state.enemies.filter(e=>e.hp>0);
  for(let i=0;i<2;i++){
    const e=state.enemies[i],figure=figures[i],image=images[i],label=labels[i];
    figure.hidden=!e||e.hp<=0;
    const canTarget=mode==='targets'&&!!e&&e.hp>0;
    figure.classList.toggle('targetable',canTarget);
    figure.tabIndex=canTarget?0:-1;
    figure.setAttribute?.('aria-label',canTarget?e.name+' '+(i+1)+'番を標的に選ぶ':e?.name||'');
    if(!e)continue;
    figure.dataset.foxForm=e.form??'';
    if(image.dataset.enemyId!==e.id+':'+(e.form??0)){
      image.dataset.enemyId=e.id+':'+(e.form??0);
      // Approved individual 128px pixel sprites use nearest-neighbor display;
      // other enemy originals remain unchanged, never canvas-downsampled.
      image.dataset.pixelArt=String(e.pixelArt||['tanuki','field-oni','onibi',CAVE_BOSS_ID].includes(e.id));
      image.alt=e.name;
      image.style.transform=e.mirrorX?'scaleX(-1)':'';
      const source=new URL(e.asset,root);
      if(e.id==='tanuki')source.searchParams.set('v','77a93691');
      else if(e.id==='field-oni')source.searchParams.set('v','651fcddc');
      else if(e.id==='onibi')source.searchParams.set('v','4efa9446');
      image.src=source.href;
    }
    figure.classList.toggle('in-leaves',Boolean(e.hiddenInLeaves));
    label.textContent=e.name+(two?' '+(i+1):'')+(e.hiddenInLeaves?'・潜伏':'');
    figure.classList.toggle('targeted',mode==='targets'&&alive.indexOf(e)===selected);
  }
}
function updateStatus(){
  hp.textContent=state.hero.hp+' / '+state.hero.maxhp;
  mp.textContent=state.hero.mp+' / '+state.hero.maxmp;
  level.textContent=state.hero.lv+'段';
  hpMeter.style.width=(state.hero.hp/state.hero.maxhp*100)+'%';
  mpMeter.style.width=(state.hero.maxmp?state.hero.mp/state.hero.maxmp*100:0)+'%';
  resources.textContent='所持金 '+state.hero.gold+'両';
  updateEnemies();
}
function announce(text){message.textContent=text;}
function changeMode(next){mode=next;selected=0;updateMenu();}
function updateMenu(){
  title.textContent=mode==='targets'?'標的を選ぶ':mode==='magic'?'術を選ぶ':mode==='items'?'道具を選ぶ':
    mode==='result'?(state.outcome==='victory'?'勝利':state.outcome==='escape'?'退却':'敗北'):'緋月の行動';
  const rows=mode==='targets'?[...state.enemies.flatMap((enemy,i)=>enemy.hp>0?[[enemy.name+' '+(i+1),'target-'+i]]:[]),['もどる','back']]:mode==='items'?[...carriedConsumables(state.hero).map(item=>[item.name+' ×'+item.count,item.kind==='herb'?'herb':'food:'+item.id]),['もどる','back']]:mode==='result'&&state.outcome==='defeat'?[[innName(rescueVillage)+'の宿へ','return']]:mode==='result'&&explorationReturn?[[foxReturn?'九尾の社へ戻る':caveBattle?'洞窟へ戻る':waterfallReturn?'滝へ戻る':'森へ戻る','return']]:commands[mode];
  list.classList.toggle('spell-list',mode==='magic');
  list.replaceChildren();
  for(let i=0;i<rows.length;i++){
    const [label,command]=rows[i];
    const button=document.createElement('button');
    button.type='button';button.dataset.command=command;
    button.textContent=label;
    button.classList.toggle('selected',i===selected);
    button.disabled=locked||!ready;
    button.addEventListener('click',()=>{if(ready&&!locked){selected=i;choose(command);}});
    list.append(button);
  }
  updateEnemies();
}
function navigateBack(){
  if(state.outcome==='defeat'){
    sessionStorage.setItem(RESTORE_POSITION_KEY,JSON.stringify(rescue));
    window.KIKOKU_ROUTE.go(routeForSavedGame({location:rescue},root));
  }else if(foxReturn){
    sessionStorage.setItem(RESTORE_POSITION_KEY,JSON.stringify(foxReturn));
    window.KIKOKU_ROUTE.go(routeForSavedGame({location:foxReturn},root));
  }else if(waterfallReturn){
    sessionStorage.setItem(RESTORE_POSITION_KEY,JSON.stringify(waterfallReturn));
    window.KIKOKU_ROUTE.go(new URL('../waterfall/?from=encounter',import.meta.url));
  }else if(forestReturn){
    sessionStorage.setItem(RESTORE_POSITION_KEY,JSON.stringify(forestReturn));
    window.KIKOKU_ROUTE.go(new URL('../forest/?from=encounter',import.meta.url));
  }else if(caveBattle){
    sessionStorage.setItem(RESTORE_POSITION_KEY,JSON.stringify(caveReturn));
    window.KIKOKU_ROUTE.go(new URL(caveBoss?'../cave/?from=guardian':'../cave/?from=encounter',import.meta.url));
  }else{
    window.KIKOKU_ROUTE.go(new URL('../../field/?from=battle',import.meta.url));
  }
}
function perform(command){
  if(locked||!ready)return;
  locked=true;updateMenu();
  const [baseCommand,chosenTarget]=command.split(':');
  const art=findArt(baseCommand);
  const isStrike=baseCommand==='attack'||art?.target==='one'||art?.target==='all';
  // Resolve the slot before taking damage. The same slot drives HP and FX,
  // including a remaining second enemy when the command has no target suffix.
  const targetIndex=chosenTarget===undefined?state.enemies.findIndex(enemy=>enemy.hp>0):Number(chosenTarget);
  const hitSlots=art?.target==='all'?state.enemies.filter(e=>e.hp>0).map(e=>e.instance):[targetIndex];
  const result=battle.act(isStrike&&art?.target!=='all'?baseCommand+':'+targetIndex:command);
  if(!result.accepted){
    locked=false;announce(result.events[0]?.text||'行動できない。');sound('cancel');updateMenu();return;
  }
  const actionPose={attack:'attack',herb:'idle',food:'idle',
    guard:'guard',flee:'idle'}[baseCommand]||'idle';
  pose(art?'skill':actionPose);
  const receivedHit=result.events.some(e=>e.kind==='hit');
  // Timeline for a physical/skill attack: hero attack (0ms), enemy impact
  // (95ms, removed by 505ms), optional enemy retaliation and hero hit (570ms),
  // result (1060ms). Do not display hit.png while attack FX remains on screen.
  // Non-strike actions use a shorter retaliation/recovery timeline.
  announce(result.events[0]?.text||'');
  if(isStrike){
    flash(heroFigure,'attacking');
    sound('confirm');
    setTimeout(()=>{
      for(const slot of hitSlots){
        const enemyTarget=[enemyFigure,enemyFigure2][slot];
        enemyTarget.dataset.art=art?.id||'';
        flash(enemyTarget,'hit');
        flash(enemyTarget,art?'impact-magic':'impact-physical');
      }
    },95);
  }else if(baseCommand==='guard'){sound('confirm');}
  else if(baseCommand==='flee'){sound(result.outcome==='escape'?'confirm':'cancel');}
  else sound('notify');
  if(receivedHit){
    setTimeout(()=>{
      const ambushes=result.events.filter(e=>e.kind==='hit'&&Number.isInteger(e.ambusher));
      for(const attack of ambushes){
        const attacker=[enemyFigure,enemyFigure2][attack.ambusher];
        attacker.classList.remove('in-leaves');
        flash(attacker,'leaf-pounce');
      }
      pose(ambushes.length&&baseCommand==='guard'?'guard':'hit');
      flash(heroFigure,'hit');
      flash(heroFigure,'impact-hit');
      const retaliation=result.events.filter(e=>e.kind==='hit');
      announce(retaliation.at(-1)?.text||'緋月は傷を負った。');
    },isStrike?570:225);
  }
  setTimeout(()=>{
    updateStatus(); // Enemy defeated: hide only after its impact.
    if(result.events.some(e=>e.kind==='transform'))flash(enemyFigure,'inari-transform');
    if(result.outcome==='defeat'){
      state.hero.hp=state.hero.maxhp;
      state.hero.mp=state.hero.maxmp;
    }
    savePlayer(state.hero);
    const wonTool=caveBoss&&result.outcome==='victory';
    if(foxBoss)applyFoxBattleOutcome(request,result.outcome);
    if(explorationReturn&&['victory','escape'].includes(result.outcome)){
      saveAutoGame(explorationReturn);
    }
    if(result.outcome){
      if(result.outcome==='defeat'){
        saveAutoGame(rescue);
        pose('hit');
      }else pose(result.outcome==='victory'?'victory':'idle');
      mode='result';
    }else{
      pose('idle');mode='main';
    }
    // Avoid overflowing the message window with all retaliation lines.
    announce(wonTool?CAVE_TOOL_NAME+'を手に入れた！':result.events.at(-1)?.text||'');
    selected=0;locked=false;updateMenu();
  },receivedHit?(isStrike?1060:680):(isStrike?600:440));
}
function choose(command){
  if(!ready||locked)return;
  if(command==='return'){navigateBack();return;}
  if(command==='back'){
    sound('cancel');if(mode==='targets'){targetCommand=null;changeMode(targetReturn);}
    else changeMode('main');return;
  }
  if(mode==='targets'&&command?.startsWith('target-')){
    const index=Number(command.slice(7));const action=targetCommand;
    // Leave target-selection mode before animating the committed attack.
    // Otherwise a different enemy keeps the yellow cursor while hit effects
    // play on the chosen one.
    targetCommand=null;mode='main';selected=0;
    perform(action+':'+index);return;
  }
  if((command==='attack'||findArt(command)?.target==='one')&&state.enemies.filter(e=>e.hp>0).length>1){
    targetCommand=command;targetReturn=mode;sound('confirm');changeMode('targets');return;
  }
  if(command==='magic'||command==='items'){
    sound('confirm');changeMode(command);return;
  }
  perform(command);
}
function moveSelection(direction){
  if(!ready||locked)return;
  const len=list.children.length;
  if(!len)return;
  if(direction==='up'||direction==='left')selected=(selected+len-1)%len;
  else selected=(selected+1)%len;
  for(let i=0;i<len;i++)list.children[i].classList.toggle('selected',i===selected);
  updateEnemies();
  if(mode==='magic')list.children[selected]?.scrollIntoView?.({block:'nearest'});
  sound('step');
}
function confirm(){
  if(ready&&!locked)choose(list.children[selected]?.dataset.command);
}
function cancel(){
  if(!ready||locked)return;
  if(mode==='magic'||mode==='items'||mode==='targets')choose('back');
}
// Enemy art can be tapped in target mode; the D-pad and A/B use the same
// selection state, so an orientation change never recreates the battle.
for(const [index,figure] of [enemyFigure,enemyFigure2].entries()){
  const target=()=>{if(ready&&!locked&&mode==='targets'&&state.enemies[index]?.hp>0)choose('target-'+index);};
  figure.addEventListener('click',target);
  figure.addEventListener('keydown',event=>{
    if(event.key==='Enter'||event.key===' '){
      event.preventDefault?.();event.stopPropagation?.();target();
    }
  });
}
const directions=new Set(['up','down','left','right']);
for(const b of document.querySelectorAll('[data-dir]')){
  b.addEventListener('pointerdown',event=>{
    if(event.button!==0)return;
    event.preventDefault();moveSelection(b.dataset.dir);
  });
}
el('action-a').addEventListener('click',confirm);
el('action-b').addEventListener('click',cancel);
addEventListener('keydown',event=>{
  if(event.repeat||event.metaKey||event.altKey||event.ctrlKey)return;
  const map={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'};
  const direction=map[event.key];
  if(direction&&directions.has(direction)){
    event.preventDefault();moveSelection(direction);
  }else if(['Enter',' '].includes(event.key)){
    if(event.target?.closest?.('button'))return;
    event.preventDefault();confirm();
  }else if(event.key==='Escape'||event.key==='Backspace'){
    event.preventDefault();cancel();
  }
});
const encounterSE=new Audio(image('assets/audio/se/battle-encounter.ogg'));
encounterSE.preload='none';encounterSE.volume=.65;
document.addEventListener('visibilitychange',()=>{if(document.hidden)encounterSE.pause();});
addEventListener('pagehide',()=>encounterSE.pause());
updateEnemies();
pose('idle');
updateStatus();updateMenu();
announce(encounterAnnouncement(state.enemies));
if(audio()?.enabled!==false)void encounterSE.play().catch(()=>{});
setTimeout(()=>{
  intro.hidden=true;
  ready=true;updateMenu();
},1050);
