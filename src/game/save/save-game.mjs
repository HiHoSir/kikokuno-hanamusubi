import {SHRINE_PROGRESS_KEY,readShrineProgress,writeShrineProgress,normalizeShrineProgress} from '../fox/ring/progress.mjs';
import {FOX_MURAL_KEY,readFoxMural,writeFoxMural} from '../fox/mural.mjs?v=fox-scroll-gallery-1';
import {FOX_SHORTCUT_KEY,readFoxShortcut} from '../fox/shortcut.mjs?v=fox-shortcut-1';
import {isOverlookPoint} from '../../../data/maps/fox-shrine/secret.mjs';
// Two independent checkpoints: a user-written slot and a rotating autosave.
// Existing live player/story keys remain unchanged.
// Save data is not uploaded; Safari may erase site storage when website data is cleared.
import {CAVE_FLOORS,MOUNTAIN_TUNNEL_NAME,TUNNEL_LAYOUT_VERSION,caveCellCenter} from '../../../data/maps/cave/floors.mjs?v=maze-2-mountain-tunnel-1-tunnel-puzzle-1-tunnel-floors-1';
import {PLAYER_KEY,DEFAULT_PLAYER,normalizePlayer,readPlayer,FIELD_RETURN_KEY,BATTLE_REQUEST_KEY} from '../battle/rules.mjs?v=shiomachi-gear-1-cave-quest-1-finds-1-guardian-1-tunnel-puzzle-1-tunnel-floors-1-forest-gear-kozuene-shop-fox-overlook-1-gear-set-1-fox-shrine-polish-1';
import {CHAPTER_ONE_KEY,CHAPTER_ONE_STAGES,normalizeStage,readStoryStage,
  USHIOHEI_HAMMER_KEY,hasUshioheiCelebratedHammer
} from '../story/chapter-one.mjs?v=ushiohei-hammer-1-ff-area-1-waterfall-1-tenyo-ending-1';

import {SHIOMACHI_ARMORY_STOCK} from '../../../data/maps/shiomachi-village/armory.mjs';
import {VISITS_KEY,readVisits,knownVillages} from '../story/inn-rescue.mjs';

export const MANUAL_SAVE_KEY='kikokuno-hanamusubi-manual-save';
export const AUTO_SAVE_KEY='kikokuno-hanamusubi-auto-save';
export const RESTORE_POSITION_KEY='kikokuno-hanamusubi-restore-position';
const FIELD_PLACE_RETURN_KEY='kikokuno-hanamusubi-field-return';
const SCENES=Object.freeze({village:'鬼灯村',interiors:'室内',field:'花霞野',forest:'忘れの森',fox:'九尾の社',foxRing:'九尾の社',foxAscent:'九尾の社の石段',waterfall:'龍神の滝',
  tenyo:'天妖の社',cove:'海の入り江',shiomachi:'潮待村',kozuene:'梢音村',cave:'社西の洞窟'});
const ROUTES=Object.freeze({
  village:'src/game/village/',interiors:'src/game/interiors/',
  field:'src/field/',forest:'src/game/forest/',fox:'src/game/fox/',foxRing:'src/game/fox/ring/',foxAscent:'src/game/fox/ascent/',waterfall:'src/game/waterfall/',tenyo:'src/game/tenyo/',cove:'src/game/cove/',
  shiomachi:'src/game/shiomachi/',kozuene:'src/game/kozuene/',cave:'src/game/cave/'
});
const own=(object,key)=>Object.prototype.hasOwnProperty.call(object,key);
function normalizeLocation(source){
  if(!source||typeof source!=='object'||!own(SCENES,source.scene))return null;
  const point=source.position;
  if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y)||
     (point.x<0&&source.scene!=='foxAscent')||point.y<0||point.x>100000||point.y>100000)return null;
  const position={x:point.x,y:point.y};
  if(source.scene==='foxRing'){
    if(!Number.isInteger(point.id)||point.id<1||point.id>7||point.x>768||point.y>512)return null;
    position.id=point.id;
  }
  if(source.scene==='foxAscent'){
    if(Math.abs(point.x)>4||point.y<5||point.y>334)return null;
    if(Number.isFinite(point.encounterLeft)&&point.encounterLeft>0&&point.encounterLeft<=90)position.encounterLeft=point.encounterLeft;
  }
  if(source.scene==='fox'&&point.y===14&&point.foxRing===true)position.foxRing=true;
  if(Number.isInteger(point.face)&&point.face>=0&&point.face<=3)position.face=point.face;
  if(Number.isInteger(point.row)&&point.row>=0&&point.row<=3)position.row=point.row;
  if(source.scene==='fox'&&[0,1,12,13].includes(point.y)&&Number.isFinite(point.foxLateral)&&Math.abs(point.foxLateral)<=48)
    position.foxLateral=point.foxLateral;
  if(source.scene==='field'&&point.foxCache===true){
    if(!isOverlookPoint(point.x,point.y))return null;
    position.foxCache=true;
  }
  if(point.inn===true&&(source.scene==='shiomachi'||source.scene==='kozuene'||
     source.scene==='interiors'&&source.building==='inn-southeast')){
    position.inn=true;
    if(point.rescued===true)position.rescued=true;
  }
  if(source.scene==='cave'){
    if(!Number.isInteger(point.floor)||point.floor<0||point.floor>=CAVE_FLOORS.length)return null;
    position.floor=point.floor;
    if(CAVE_FLOORS[point.floor].name&&(point.tunnelLayout===TUNNEL_LAYOUT_VERSION||point.tunnelLayout===2))
      position.tunnelLayout=point.tunnelLayout;
  }
  if(source.scene==='interiors'){
    const building=source.building;
    // Interior entries come only from the map's fixed authored building IDs.
    if(typeof building!=='string'||!/^[a-z0-9-]{1,80}$/.test(building))return null;
    return {scene:source.scene,building,position};
  }
  return {scene:source.scene,position};
}
export function readSavedGame(slot='manual',storage=globalThis.localStorage){
  const key=slot==='manual'?MANUAL_SAVE_KEY:slot==='auto'?AUTO_SAVE_KEY:null;
  if(!key)return null;
  try{
    const raw=JSON.parse(storage?.getItem(key)||'null');
    if(raw?.version!==1||!raw.player||typeof raw.player!=='object')return null;
    const location=normalizeLocation(raw.location);
    if(!location||!CHAPTER_ONE_STAGES.includes(raw.story))return null;
    if(!Number.isFinite(Date.parse(raw.savedAt)))return null;
    const player=normalizePlayer(raw.player);
    // Before visits were recorded, a purchase from the port proves a visit there.
    const legacyVisits=SHIOMACHI_ARMORY_STOCK.some(item=>player.equipmentInventory[item.id]>0)?['shiomachi']:[];
    return {version:1,savedAt:raw.savedAt,player,
      visitedVillages:knownVillages(raw.visitedVillages??legacyVisits,location.scene),story:normalizeStage(raw.story),ushioheiHammerCelebrated:raw.ushioheiHammerCelebrated===true,
      shrineProgress:normalizeShrineProgress(raw.shrineProgress),
      ...(raw.foxMuralTorn===true?{foxMuralTorn:true}:{}),
      ...(raw.foxShortcutOpen===true?{foxShortcutOpen:true}:{}),location};
  }catch{return null;}
}
export const readManualGame=(storage=globalThis.localStorage)=>readSavedGame('manual',storage);
export const readAutoGame=(storage=globalThis.localStorage)=>readSavedGame('auto',storage);
export function saveGame(slot,location,storage=globalThis.localStorage,now=Date.now){
  const key=slot==='manual'?MANUAL_SAVE_KEY:slot==='auto'?AUTO_SAVE_KEY:null;
  if(!key)return {accepted:false,message:'保存先を選んでください。'};
  const clean=normalizeLocation(location);
  if(!clean)return {accepted:false,message:'現在地を取得できません。移動後にもう一度お試しください。'};
  const previousVisits=readVisits(storage);
  const visitedVillages=knownVillages(previousVisits,clean.scene);
  const save={visitedVillages,version:1,savedAt:new Date(now()).toISOString(),
    player:readPlayer(storage),story:readStoryStage(storage),
    ushioheiHammerCelebrated:hasUshioheiCelebratedHammer(storage),
    shrineProgress:readShrineProgress(storage),
    ...(readFoxMural(storage)?{foxMuralTorn:true}:{}),
    ...(readFoxShortcut(storage)?{foxShortcutOpen:true}:{}),location:clean};
  try{
    if(visitedVillages.length!==previousVisits.length)storage.setItem(VISITS_KEY,JSON.stringify(visitedVillages));
    storage.setItem(key,JSON.stringify(save));
    if(!readSavedGame(slot,storage))throw Error('save verification failed');
    return {accepted:true,save,message:slot==='manual'?'記録しました。':'自動保存しました。'};
  }catch{return {accepted:false,message:'記録できませんでした。Safariの保存領域を確認してください。'};}
}
export const saveManualGame=(location,storage=globalThis.localStorage,now=Date.now)=>
  saveGame('manual',location,storage,now);
export const saveAutoGame=(location,storage=globalThis.localStorage,now=Date.now)=>
  saveGame('auto',location,storage,now);
export function pendingRestoreLocation(session=globalThis.sessionStorage){
  try{return normalizeLocation(JSON.parse(session?.getItem(RESTORE_POSITION_KEY)||'null'));}catch{return null;}
}
export function consumeRestorePosition(scene,session=globalThis.sessionStorage){
  try{
    const raw=JSON.parse(session?.getItem(RESTORE_POSITION_KEY)||'null');
    if(raw?.scene!==scene)return null;
    session.removeItem(RESTORE_POSITION_KEY);
    const location=normalizeLocation(raw);
    return location?.position??null;
  }catch{
    try{session?.removeItem(RESTORE_POSITION_KEY)}catch{}
    return null;
  }
}
export function routeForSavedGame(save,root){
  const location=normalizeLocation(save?.location);
  if(!location)return null;
  const url=new URL(ROUTES[location.scene],root);
  if(location.building)url.searchParams.set('building',location.building);
  return url;
}
export function restoreSavedGame(slot,storage=globalThis.localStorage,session=globalThis.sessionStorage,{guardianRematch=false}={}){
  const save=readSavedGame(slot,storage);
  if(!save)return {accepted:false,message:'記録されたデータがありません。'};
  const keys=[VISITS_KEY,PLAYER_KEY,CHAPTER_ONE_KEY,USHIOHEI_HAMMER_KEY,FOX_SHORTCUT_KEY,FOX_MURAL_KEY,SHRINE_PROGRESS_KEY];
  let location=save.location,editedSlot=null;
  if(guardianRematch){
    if(!save.player.caveQuest.rockBreaker)return {accepted:false,message:'岩守の鬼を倒した記録がありません。'};
    editedSlot=slot==='manual'?MANUAL_SAVE_KEY:AUTO_SAVE_KEY;
    keys.push(editedSlot);
    // Removing the tool also restores the bridge obstruction and its related conversation.
    save.player.caveQuest={rockBreaker:false,bridgeCleared:false};
    save.ushioheiHammerCelebrated=false;
    const floor=CAVE_FLOORS.findIndex(area=>area.boss);
    const [col,row]=CAVE_FLOORS[floor].boss;
    const [x,y]=caveCellCenter([col,row+1]);
    location={scene:'cave',position:{x,y,floor,face:1}};
  }
  let previous;
  try{
    previous=keys.map(key=>storage.getItem(key));
    // A one-time position is consumed only by the selected scene on arrival.
    session.setItem(RESTORE_POSITION_KEY,JSON.stringify(location));
    storage.setItem(VISITS_KEY,JSON.stringify(save.visitedVillages));
    storage.setItem(PLAYER_KEY,JSON.stringify(save.player));
    storage.setItem(CHAPTER_ONE_KEY,save.story);
    if(save.ushioheiHammerCelebrated)storage.setItem(USHIOHEI_HAMMER_KEY,'1');
    else storage.removeItem(USHIOHEI_HAMMER_KEY);
    if(save.foxShortcutOpen)storage.setItem(FOX_SHORTCUT_KEY,'1');
    else storage.removeItem(FOX_SHORTCUT_KEY);
    writeFoxMural(save.foxMuralTorn===true,storage);
    writeShrineProgress(save.shrineProgress,storage);
    if(editedSlot)storage.setItem(editedSlot,JSON.stringify(save));
    // A prior encounter/return must never hijack the checkpoint's location.
    for(const key of [FIELD_RETURN_KEY,BATTLE_REQUEST_KEY,FIELD_PLACE_RETURN_KEY])
      try{session.removeItem(key)}catch{}
    return {accepted:true,save,message:'記録した場所へ戻ります。'};
  }catch{
    try{
      if(previous)keys.forEach((key,index)=>{
        if(previous[index]===null)storage.removeItem(key);
        else storage.setItem(key,previous[index]);
      });
      session?.removeItem(RESTORE_POSITION_KEY);
    }catch{}
    return {accepted:false,message:'読み込みできませんでした。'};
  }
}
export function startNewGame(storage=globalThis.localStorage,session=globalThis.sessionStorage){
  try{
    storage.setItem(PLAYER_KEY,JSON.stringify(normalizePlayer(DEFAULT_PLAYER)));
    storage.removeItem(VISITS_KEY);
    storage.setItem(CHAPTER_ONE_KEY,'chief');
    storage.removeItem(USHIOHEI_HAMMER_KEY);
    writeFoxMural(false,storage);
    storage.removeItem(SHRINE_PROGRESS_KEY);
    storage.removeItem(FOX_SHORTCUT_KEY);
    for(const key of [RESTORE_POSITION_KEY,FIELD_RETURN_KEY,BATTLE_REQUEST_KEY,FIELD_PLACE_RETURN_KEY])
      session?.removeItem(key);
    return {accepted:true};
  }catch{return {accepted:false,message:'保存領域を使用できません。'};}
}
export function manualSaveLabel(save){
  if(!save)return '記録なし';
  const area=save.location.scene==='cave'&&CAVE_FLOORS[save.location.position.floor]?.name
    ?MOUNTAIN_TUNNEL_NAME:SCENES[save.location.scene];
  return area+'　'+save.player.lv+'段　'+save.player.gold+'両';
}
