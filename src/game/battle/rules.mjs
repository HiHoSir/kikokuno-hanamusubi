import {FOX_BOSS_ID} from '../story/fox-finale.mjs';
import {FOX_ARMOR_CACHE,FOX_SET_CACHE} from '../../../data/maps/fox-shrine/secret.mjs?v=fox-gear-set-1-fox-shrine-polish-1';
import {ARTS,findArt} from './arts.mjs';
import {KOZUENE_ARMORY_STOCK} from '../../../data/maps/kozuene-village/armory.mjs';
import {forestCache,forestGaiters} from '../../../data/maps/forest/finds.mjs';
import {encounterFormations,fieldRegionAt} from '../../../data/maps/field/encounter-pools.mjs?v=forest-palettes-1';
import {REGIONAL_ENEMIES} from '../../../data/maps/field/regional-enemies.mjs?v=promotion-pace-1-balance-1-pools-1-forest-palettes-1-facing-1';
// First-game one-hero B-formula v2 rules. Pure game logic: no DOM, timers, or assets.
// Approved base/growth/T0–T6 values must match data/characters/hizuki-status.json.
import {VILLAGE_FINDS} from '../../../data/maps/hozuki-village/finds.mjs';
import {CAVE_FINDS} from '../../../data/maps/cave/finds.mjs?v=guardian-1-tunnel-puzzle-1-supplies-1';
import {normalizeCoveShells} from '../../../data/maps/sea-cove/shells.mjs';
import {SHIOMACHI_ARMORY_STOCK} from '../../../data/maps/shiomachi-village/armory.mjs?v=shiomachi-gear-1';

import {CAVE_BOSS_ID} from '../../../data/maps/cave/floors.mjs?v=guardian-1-tunnel-puzzle-1-tunnel-floors-1';

export const PLAYER_KEY='kikokuno-hanamusubi-battle-player';
const FINDS={...VILLAGE_FINDS,...CAVE_FINDS,[forestCache.id]:forestCache,[FOX_ARMOR_CACHE.id]:FOX_ARMOR_CACHE,[FOX_SET_CACHE.id]:FOX_SET_CACHE};
export const BATTLE_REQUEST_KEY='kikokuno-hanamusubi-battle-request';
export const FIELD_RETURN_KEY='kikokuno-hanamusubi-battle-field-return';
export const STATUS_V2=Object.freeze({
  base:Object.freeze({hp:26,mp:12,attack:9,defense:6,speed:9}),
  growth:Object.freeze({hp:8,mp:3,attack:2.6,defense:1.6,speed:2}),
  equipment:Object.freeze([
    Object.freeze({id:'T0',attack:0,defense:0}),
    Object.freeze({id:'T1',attack:20,defense:14}),
    Object.freeze({id:'T2',attack:42,defense:30}),
    Object.freeze({id:'T3',attack:64,defense:46}),
    Object.freeze({id:'T4',attack:88,defense:64}),
    Object.freeze({id:'T5',attack:114,defense:84}),
    Object.freeze({id:'T6',attack:140,defense:104})
  ]),
  maxLevel:99
});
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const nonNegative=(n,defaultValue)=>Number.isFinite(n)?Math.max(0,Math.floor(n)):defaultValue;
const halfUp=n=>Math.floor(n+.5);
const roll=random=>clamp(Number(random()),0,.999999999);
// Each entry is the heart required to advance from the current level (1–39).
const REQUIRED_HEART_BY_LEVEL=Object.freeze([
  80, 180, 360, 440, 540, 660, 810, 1000, 1230, 1490,
  1770, 2100, 2290, 2490, 2700, 2910, 3130, 3360, 3650, 3950,
  4270, 4600, 4950, 5270, 5600, 5940, 6290, 6650, 6990, 7350,
  7720, 8090, 8470, 8850, 9250, 9660, 10070, 10490, 10920,
]);
export function nextLevelXp(lv){
  const level=clamp(Math.floor(lv),1,99);
  return REQUIRED_HEART_BY_LEVEL[level-1]??Math.round(80*Math.pow(level,1.35));
}
export function levelStats(lv=1,equipmentTier='T0',awakening=0){
  lv=clamp(nonNegative(lv,1),1,99);
  const t=STATUS_V2.equipment.find(x=>x.id===equipmentTier)||STATUS_V2.equipment[0];
  const n=lv-1,b=STATUS_V2.base,g=STATUS_V2.growth;
  const stats={
    maxhp:halfUp(b.hp+g.hp*n),maxmp:halfUp(b.mp+g.mp*n),
    attack:halfUp(b.attack+g.attack*n)+t.attack,
    defense:halfUp(b.defense+g.defense*n)+t.defense,
    speed:halfUp(b.speed+g.speed*n)
  };
  if(awakening>=1){stats.maxhp+=20;stats.attack+=8;}
  if(awakening>=2){stats.defense+=8;stats.speed+=6;}
  // The third awakening remains story-defined and has no approved numeric bonus.
  return stats;
}
export function physicalDamage(attack,defense,random=Math.random){
  const atk=Math.max(0,Number(attack)||0),def=Math.max(0,Number(defense)||0);
  const base=Math.floor(atk/2-def/4);
  const withVariance=Math.floor(base*(1+(roll(random)-.5)/8));
  return Math.max(1,Math.floor(atk*.1),withVariance);
}
// Provisional first-village food stock: bought in the teahouse and usable in battle.
export const FOOD_ITEMS=Object.freeze({
  onigiri:Object.freeze({id:'onigiri',name:'おにぎり',price:8,heal:12}),
  dango:Object.freeze({id:'dango',name:'団子',price:16,heal:22})
});
// Four approved village-shop pieces replace the trial T1 bundle.
// The historical T0–T6 aggregate table above remains unchanged for reference.
export const EQUIPMENT_SLOTS=Object.freeze({weapon:'武器',body:'胴',head:'頭',feet:'足'});
export const STARTER_EQUIPMENT=Object.freeze({weapon:'starter-weapon',body:'starter-body',head:null,feet:null});
// Optional shrine cache: +42 attack / +46 defense in total, bounded by the
// existing progression benchmarks. No tier is auto-granted or stacked.
const cacheGear=(id,name,slot,attack,defense,attributes={})=>Object.freeze({id,name,slot,attack,defense,price:null,...attributes});
export const FOX_SET_GEAR=Object.freeze([
 cacheGear(FOX_SET_CACHE.equipmentSet[0],'狐火祓いの太刀','weapon',42,0,{matchup:'nine-tail'}),
 cacheGear(FOX_SET_CACHE.equipmentSet[1],'狐火除けの胴当て','body',0,26,{ward:'nine-tail-arts'}),
 cacheGear(FOX_SET_CACHE.equipmentSet[2],'狐火除けの鉢金','head',0,8),
 cacheGear(FOX_SET_CACHE.equipmentSet[3],'狐火除けの脚絆','feet',0,12)
]);
export const EQUIPMENT_ITEMS=Object.freeze({
 [forestGaiters.id]:forestGaiters,
 ...Object.fromEntries(FOX_SET_GEAR.map(item=>[item.id,item])),
 'starter-weapon':Object.freeze({id:'starter-weapon',name:'手持ちの刀',slot:'weapon',attack:0,defense:0,price:null}),
 'starter-body':Object.freeze({id:'starter-body',name:'緋月の旅装',slot:'body',attack:0,defense:0,price:null}),
 wakizashi:Object.freeze({id:'wakizashi',name:'脇差',slot:'weapon',attack:4,defense:0,price:40}),
 'padded-body':Object.freeze({id:'padded-body',name:'厚布の胴当て',slot:'body',attack:0,defense:4,price:32}),
 headband:Object.freeze({id:'headband',name:'鉢巻',slot:'head',attack:0,defense:2,price:20}),
 tabi:Object.freeze({id:'tabi',name:'足袋',slot:'feet',attack:0,defense:1,price:12}),
 ...Object.fromEntries([...SHIOMACHI_ARMORY_STOCK,...KOZUENE_ARMORY_STOCK].map(item=>[item.id,item]))
});
export const ARMORY_STOCK=Object.freeze(['wakizashi','padded-body','headband','tabi'].map(id=>EQUIPMENT_ITEMS[id]));
function applyEquipmentStats(stats,equipment){
 const result={...stats};
 for(const [slot,id] of Object.entries(equipment||{})){
  const item=EQUIPMENT_ITEMS[id];
  if(item?.slot===slot){result.attack+=item.attack;result.defense+=item.defense;}
 }
 return result;
}
export function equipmentPreview(player,slot,id){
 const hero=normalizePlayer(player);
 if(!Object.hasOwn(EQUIPMENT_SLOTS,slot)||(id===null&&['weapon','body'].includes(slot))||
   (id!==null&&(EQUIPMENT_ITEMS[id]?.slot!==slot||!hero.equipmentInventory[id])))return null;
 return applyEquipmentStats(levelStats(hero.lv,hero.equipmentTier,hero.awakening),{...hero.equipment,[slot]:id});
}
export const HERB=Object.freeze({name:'薬草',heal:26});
export const ENEMIES=Object.freeze({
  ...REGIONAL_ENEMIES,
  [FOX_BOSS_ID]:Object.freeze({id:FOX_BOSS_ID,name:'九尾の狐',asset:'assets/fox-shrine/compound/boss-beast.webp',hp:585,attack:122,defense:57,xp:1900,gold:530}),
  // Approve the new shrine silhouette without introducing new enemy balance.
  'shrine-scroll-spirit':Object.freeze({...REGIONAL_ENEMIES['ridge-fox'],
    id:'shrine-scroll-spirit',name:'絵巻狐',asset:'assets/enemies/shrine-scroll-spirit-128.png',pixelArt:true}),
  // Initial field only. These are provisional first-area numbers, not the planned late regions.
  'field-oni':Object.freeze({id:'field-oni',name:'野の小鬼',asset:'assets/enemies/field-oni.png',hp:12,attack:7,defense:2,xp:24,gold:8}),
  // Scripted chamber guardian. This encounter never enters the field pool.
  [CAVE_BOSS_ID]:Object.freeze({id:CAVE_BOSS_ID,name:'岩守の鬼',asset:'assets/enemies/cave-guardian.png',hp:68,attack:18,defense:4,xp:48,gold:16}),
  'tanuki':Object.freeze({id:'tanuki',name:'化け狸',asset:'assets/enemies/tanuki.png',hp:6,attack:6,defense:2,xp:12,gold:4}),
  'onibi':Object.freeze({id:'onibi',name:'鬼火',asset:'assets/enemies/onibi.png',hp:16,attack:8,defense:2,xp:27,gold:8})
});
export const ACTIONS=Object.freeze(['attack',...ARTS.map(art=>art.id),'herb','food','guard','flee']);
export const DEFAULT_PLAYER=Object.freeze({
  lv:1,hp:26,maxhp:26,mp:12,maxmp:12,attack:9,defense:6,speed:9,
  equipmentTier:'T0',awakening:0,balanceVersion:2,
  xp:0,gold:0,potions:3,foods:Object.freeze({onigiri:0,dango:0}),wins:0,completedBattles:0
});
export function normalizePlayer(input={}){
  const lv=clamp(nonNegative(input?.lv,1),1,99);
  const equipmentTier=STATUS_V2.equipment.some(x=>x.id===input?.equipmentTier)?input.equipmentTier:'T0';
  const awakening=clamp(nonNegative(input?.awakening,0),0,3);
  // Retired bundle owners keep their purchase as all four individual pieces.
  // This migration is idempotent and preserves HP, MP, money and progression.
  const hasInventory=input?.equipmentInventory&&typeof input.equipmentInventory==='object'&&!Array.isArray(input.equipmentInventory);
  const migrateBundle=!hasInventory&&(input?.ownsArmoryGear===true||equipmentTier==='T1');
  const inventory={};
  for(const id of Object.values(STARTER_EQUIPMENT))if(id)inventory[id]=1;
  for(const item of ARMORY_STOCK){
   inventory[item.id]=migrateBundle?1:clamp(nonNegative(input?.equipmentInventory?.[item.id],0),0,1);
  }
  for(const item of [...SHIOMACHI_ARMORY_STOCK,...KOZUENE_ARMORY_STOCK,forestGaiters,...FOX_SET_GEAR]){
   inventory[item.id]=clamp(nonNegative(input?.equipmentInventory?.[item.id],0),0,1);
  }
  const equippedBundle=migrateBundle&&equipmentTier==='T1';
  const savedEquipment=equippedBundle?Object.fromEntries(ARMORY_STOCK.map(item=>[item.slot,item.id])):input?.equipment;
  const equipment={};
  for(const [slot,fallback] of Object.entries(STARTER_EQUIPMENT)){
   const id=Object.hasOwn(savedEquipment||{},slot)?savedEquipment[slot]:fallback;
   equipment[slot]=((id===null&&['head','feet'].includes(slot))||
     (EQUIPMENT_ITEMS[id]?.slot===slot&&inventory[id]>0))?id:fallback;
  }
  const activeTier=equippedBundle?'T0':equipmentTier;
  const stats=applyEquipmentStats(levelStats(lv,activeTier,awakening),equipment);
  // No completed user-facing save system exists. Old battle-only data must not
  // import v1 combat stats into the approved v2 formula.
  const v2=input?.balanceVersion===2;
  const savedFinds=input?.foundItems??input?.roomFinds;
  return {
    lv,...stats, hp:v2?clamp(nonNegative(input.hp,stats.maxhp),0,stats.maxhp):stats.maxhp,
    mp:v2?clamp(nonNegative(input.mp,stats.maxmp),0,stats.maxmp):stats.maxmp,
    equipmentTier:activeTier,equipment,equipmentInventory:inventory,awakening,balanceVersion:2,
    foundItems:Array.isArray(savedFinds)?Object.keys(FINDS).filter(id=>savedFinds.includes(id)):[],
    xp:nonNegative(input?.xp,0),gold:nonNegative(input?.gold,0),
    potions:nonNegative(input?.potions,3),
    foods:Object.fromEntries(Object.keys(FOOD_ITEMS).map(id=>[id,clamp(nonNegative(input?.foods?.[id],0),0,99)])),
    wins:nonNegative(input?.wins,0),
    caveQuest:{
      rockBreaker:input?.caveQuest?.rockBreaker===true,
      bridgeCleared:input?.caveQuest?.rockBreaker===true&&input?.caveQuest?.bridgeCleared===true
    },
    // The same authoritative counter handles both all combat outcomes and
    // replenishing shells at five-fight milestones.
    completedBattles:nonNegative(input?.completedBattles,nonNegative(input?.wins,0)),
    shells:normalizeCoveShells(input?.shells,
      nonNegative(input?.completedBattles,nonNegative(input?.wins,0)))
  };
}
export function readPlayer(storage=globalThis.localStorage){
  try{return normalizePlayer(JSON.parse(storage?.getItem(PLAYER_KEY)||'null'));}catch{return normalizePlayer();}
}
export function savePlayer(player,storage=globalThis.localStorage){
  const value=normalizePlayer(player);
  try{storage?.setItem(PLAYER_KEY,JSON.stringify(value));}catch{}
  return value;
}
export function carriedConsumables(hero){
  return [
    {...HERB,kind:'herb',id:'herb',count:hero.potions},
    ...Object.values(FOOD_ITEMS).map(item=>({...item,kind:'food',count:hero.foods[item.id]}))
  ].filter(item=>item.count>0);
}
export function collectFind(player,id){
  const hero=normalizePlayer(player);
  if(!Object.hasOwn(FINDS,id))
    return {accepted:false,player:hero,message:'何も見つからなかった。'};
  const site=FINDS[id];
  if(hero.foundItems.includes(id)){
    return {accepted:false,player:hero,message:site.building?'もう何も入っていない。':'もう何も見つからない。'};
  }
  if(site.message){
    hero.foundItems.push(id);
    return {accepted:true,player:hero,message:site.message};
  }
  if(site.equipmentSet){
    const missing=site.equipmentSet.filter(gear=>!hero.equipmentInventory[gear]);
    for(const gear of missing)hero.equipmentInventory[gear]=1;
    hero.foundItems.push(id);
    const heading=missing.length===site.equipmentSet.length
      ?'武具一式を手に入れた！':'残りの武具'+missing.length+'点を手に入れた！';
    const names=missing.map(gear=>EQUIPMENT_ITEMS[gear].name);
    const message=names.length?[heading,...names].join('\n'):'武具はすでに揃っている。';
    return {accepted:true,player:hero,message};
  }
  let name;
  if(site.equipment){
    hero.equipmentInventory[site.equipment]=1;
    name=EQUIPMENT_ITEMS[site.equipment].name;
  }else if(site.gold){
    hero.gold+=site.gold;
    name=site.gold+'両';
  }else if(site.item==='herb'){
    ++hero.potions;
    name=HERB.name;
  }else{
    name=FOOD_ITEMS[site.item].name;
    if(hero.foods[site.item]>=99)
      return {accepted:false,player:hero,message:name+'を見つけた。持ちきれない。'};
    ++hero.foods[site.item];
  }
  hero.foundItems.push(id);
  return {accepted:true,player:hero,message:name+'を見つけた！'};
}
// Field consumables share the official battle recovery amounts.
export function useExplorationResource(player,kind,id=''){
  const hero=normalizePlayer(player);
  if(hero.hp>=hero.maxhp)return {accepted:false,player:hero,message:'体力は満ちている。'};
  let heal=0,source='';
  if(kind==='herb'){
    if(hero.potions===0)return {accepted:false,player:hero,message:'薬草がない。'};
    hero.potions--;heal=HERB.heal;source=HERB.name;
  }else if(kind==='food'&&Object.hasOwn(FOOD_ITEMS,id)){
    if(hero.foods[id]===0)return {accepted:false,player:hero,message:'持っていない。'};
    hero.foods[id]--;heal=FOOD_ITEMS[id].heal;source=FOOD_ITEMS[id].name;
  }else if(findArt(kind)?.target==='self'){
    const art=findArt(kind);
    if(hero.lv<art.level)return {accepted:false,player:hero,message:'まだ習得していない。'};
    if(hero.mp<art.cost)return {accepted:false,player:hero,message:'技が足りません。'};
    hero.mp-=art.cost;heal=Math.ceil(hero.maxhp*art.power);source=art.name;
  }else return {accepted:false,player:hero,message:'使用できません。'};
  const amount=Math.min(heal,hero.maxhp-hero.hp);
  hero.hp+=amount;
  return {accepted:true,player:hero,message:source+'で体力を'+amount+'回復した。'};
}
export function purchaseFood(player,id){
  const hero=normalizePlayer(player),item=FOOD_ITEMS[id];
  if(!Object.hasOwn(FOOD_ITEMS,id))return {accepted:false,player:hero,message:'商品を選んでください。'};
  if(hero.foods[id]>=99)return {accepted:false,player:hero,message:'もう持ちきれません。'};
  if(hero.gold<item.price)return {accepted:false,player:hero,message:'両が足りません。'};
  hero.gold-=item.price;hero.foods[id]++;
  return {accepted:true,player:hero,message:item.name+'を買いました。'};
}
export function purchaseArmory(player,id,stock=ARMORY_STOCK){
 const hero=normalizePlayer(player),item=stock.find(entry=>entry.id===id);
 if(!item)return {accepted:false,player:hero,message:'商品を選んでください。'};
 if(hero.equipmentInventory[id])return {accepted:false,player:hero,message:'その兵具はもう持っています。'};
 if(hero.gold<item.price)return {accepted:false,player:hero,message:'両が足りません。'};
 hero.gold-=item.price;
 hero.equipmentInventory[id]=1;
 return {accepted:true,player:hero,message:item.name+'を買いました。'};
}
export function changeEquipment(player,slot,id){
 const hero=normalizePlayer(player);
 if(hero.equipment[slot]===id||!equipmentPreview(hero,slot,id))
  return {accepted:false,player:hero,message:'装備を変更できない。'};
 const previous=hero.equipment[slot];
 const updated=normalizePlayer({...hero,equipment:{...hero.equipment,[slot]:id}});
 const name=id===null?EQUIPMENT_ITEMS[previous]?.name:EQUIPMENT_ITEMS[id].name;
 return {accepted:true,player:updated,message:name+(id===null?'を外した。':'を装備した。')};
}
export function chooseEnemy(steps=0){
  return ['field-oni','tanuki','onibi'][Math.floor(Math.max(0,steps)/8)%3];
}
export function fieldEncounterZone(point,world){
  if(world?.tileSize>0&&Number.isFinite(point?.x)&&Number.isFinite(point?.y)){
    const region=fieldRegionAt(Math.floor(point.x/world.tileSize),Math.floor(point.y/world.tileSize));
    if(region)return region;
  }
  const road=world?.roads?.[0];
  if(!road?.length||!Number.isFinite(point?.x)||!Number.isFinite(point?.y))
    return 'village-outskirts';
  let closest=Infinity,index=0;
  for(let i=0;i<road.length;i++){
    const d=Math.hypot(point.x-road[i][0],point.y-road[i][1]);
    if(d<closest){closest=d;index=i;}
  }
  if(closest>32*4)return 'village-outskirts';
  return index>=Math.floor(road.length*.6)?'shrine-approach':'village-outskirts';
}
export function chooseEncounter(zone,random){
  const formations=encounterFormations(zone,ENEMIES);
  let selection=roll(random)*formations.reduce((sum,[,,weight])=>sum+weight,0);
  for(const [enemyId,count,weight] of formations){
    selection-=weight;
    if(selection<0)return {enemyId,count,zone};
  }
  throw Error('No normal encounter in '+zone);
}

export function chooseFieldEncounter(point,world,random=Math.random){
  return chooseEncounter(fieldEncounterZone(point,world),random);
}

export function chooseCaveEncounter(random=Math.random,zone='shrine-cave'){
  return chooseEncounter(zone,random);
}

export function encounterAnnouncement(enemies){
 const first=enemies[0];
 if(enemies.length===1)return first.name+'が現れた！';
 return enemies.every(e=>e.id===first.id)
  ?first.name+'が'+enemies.length+'体現れた！'
  :enemies.map(e=>e.name).join('と')+'が現れた！';
}

const foxForms=[
 {name:'化け狐・九尾',asset:'assets/fox-shrine/compound/boss-beast.webp',hp:255,attack:108,defense:49},
 {name:'九尾・人の姿',asset:'assets/fox-shrine/compound/boss-human.webp',hp:315,attack:117,defense:53},
 {name:'小さな九尾',asset:'assets/fox-shrine/compound/boss-small.webp',hp:130,attack:97,defense:37},
];
const foxChanges=[
 '狐火が消え、煙の中にひとりの人影が立つ。',
 '衣がほどける。祭壇に、小さな九尾だけが残った。'
];
export function createBattle(enemyId='field-oni',player=DEFAULT_PLAYER,random=Math.random,count=1,multiPhase=false){
  const ids=Array.isArray(enemyId)?enemyId:Array(clamp(nonNegative(count,1),1,2)).fill(enemyId);
  if(ids.length<1||ids.length>2)throw Error('An encounter must contain 1–2 enemies');
  const enemies=ids.map((id,instance)=>{
    if(!Object.hasOwn(ENEMIES,id))throw Error('Unknown encounter: '+id);
    return {...ENEMIES[id],instance};
  });
  const original={...enemies[0]};
  const staged=multiPhase&&ids.length===1&&original.id===FOX_BOSS_ID;
  const form=(i)=>({...original,...foxForms[i],form:i+1,pixelArt:true});
  if(staged)enemies[0]=form(0);
  const hero=normalizePlayer(player);
  if(hero.hp===0)hero.hp=Math.max(1,Math.ceil(hero.maxhp/2));
  const state={hero,enemies,enemy:enemies[0],phase:'command',turn:1,guarding:false,events:[],outcome:null};
  const event=(text,kind='info')=>state.events.push({text,kind});
  const alive=()=>enemies.filter(e=>e.hp>0);
  let formTurn=1;
  function finish(outcome){
    // Exactly once per concluded encounter, including retreat and defeat.
    // This drives the optional beach-shell replenishment every five battles.
    if(state.outcome!==null)return;
    hero.completedBattles++;
    // Keep the in-memory battle reward and saved player snapshot identical.
    // This also grants the new shell batch exactly when fight #5, #10 ... ends.
    hero.shells=normalizeCoveShells(hero.shells,hero.completedBattles);
    state.phase='result';state.outcome=outcome;
  }
  function reward(){
    hero.wins++;
    const xp=enemies.reduce((s,e)=>s+e.xp,0),gold=enemies.reduce((s,e)=>s+e.gold,0);
    hero.xp+=xp;hero.gold+=gold;
    const name=enemies.every(e=>e.id===original.id)?original.name:'魔物たち';
    event((staged?'小さな九尾は、うつむいて尾を下ろした。　心':name+'を倒した！　心')+xp+'、'+gold+'両を獲得。','victory');
    while(hero.lv<STATUS_V2.maxLevel&&hero.xp>=nextLevelXp(hero.lv)){
      hero.xp-=nextLevelXp(hero.lv);hero.lv++;
      Object.assign(hero,applyEquipmentStats(levelStats(hero.lv,hero.equipmentTier,hero.awakening),hero.equipment));
      hero.hp=hero.maxhp;hero.mp=hero.maxmp;
      event('緋月は'+hero.lv+'段に上がった！','levelup');
    }
    if(enemyId===CAVE_BOSS_ID)hero.caveQuest.rockBreaker=true;
    finish('victory');
  }
  function enemyActions(guarding){
    for(const enemy of alive()){
      const leafAmbush=enemy.id==='forest-leaf';
      if(leafAmbush&&!enemy.hiddenInLeaves){
        enemy.hiddenInLeaves=true;
        event('落葉隠れは落ち葉に潜り、こちらをうかがっている。','warning');
        continue;
      }
      const nineTails=enemy.id===FOX_BOSS_ID;
      const rhythm=staged?formTurn:state.turn;
      const warning=enemy.form===2?'人の姿をした九尾が、袖の内で鈴を鳴らした。':enemy.form===3?'小さな九尾は耳を伏せ、残りの狐火をかき集める。':'九尾の尾に狐火が集まる。次の一撃に備えよう。';
      if(nineTails&&rhythm%3===1){event(warning,'warning');continue;}
      const fire=nineTails&&rhythm%3===2;
      const foxStrike=enemy.form===2?'の残響の鈴！ ':enemy.form===3?'の残り火！ ':'の九重の狐火！ ';
      const ward=fire&&EQUIPMENT_ITEMS[hero.equipment.body]?.ward==='nine-tail-arts';
      const hammer=enemy.id===CAVE_BOSS_ID&&state.turn%3===2;
      if(enemy.id===CAVE_BOSS_ID&&state.turn%3===1){
        event('岩守の鬼は大槌を高く掲げた。次の一撃に備えろ！','warning');
        continue;
      }
      const raw=physicalDamage(enemy.attack+(hammer?12:0),hero.defense,random);
      const strike=fire?Math.max(1,Math.floor(physicalDamage(enemy.attack+(enemy.form===3?20:35),hero.defense,()=>.5)*(ward?.72:1))):leafAmbush?raw*2:raw;
      const damage=guarding?Math.max(1,Math.floor(strike/2)):strike;
      hero.hp=Math.max(0,hero.hp-damage);
      if(leafAmbush){
        enemy.hiddenInLeaves=false;
        state.events.push({kind:'hit',ambusher:enemy.instance,
          text:'落葉隠れが飛びかかった！ '+(guarding?'緋月は受け止めた。':'')+damage+'の傷！'});
      }else event(enemy.name+(fire?foxStrike:hammer?'の岩砕き！ ':'の攻撃！ ')+'緋月は'+damage+'の傷を負った。','hit');
      if(hero.hp===0){
        // Money is deducted once, at defeat; it is not restored on town return.
        const lost=Math.floor(hero.gold*.25);hero.gold-=lost;
        event('緋月は倒れた……'+lost+'両を失った。','defeat');
        finish('defeat');return;
      }
    }
    state.turn++;formTurn++;state.phase='command';
  }
  function act(command){
    if(state.phase!=='command')return {accepted:false,events:[],outcome:state.outcome};
    const [kind,indexText]=String(command||'').split(':');
    if(!ACTIONS.includes(kind))return {accepted:false,events:[],outcome:null};
    const hasTarget=indexText!==undefined,targetIndex=hasTarget?Number(indexText):enemies.findIndex(e=>e.hp>0);
    const target=enemies[targetIndex];
    const art=findArt(kind);
    if((kind==='attack'||art?.target==='one')&&(!target||target.hp<=0||!Number.isInteger(targetIndex)))
      return {accepted:false,events:[{text:'標的を選んでください。',kind:'warning'}],outcome:null};
    state.events=[];let guarding=false;
    if(kind==='attack'){
      const damage=physicalDamage(hero.attack,target.defense,random);
      target.hp=Math.max(0,target.hp-damage);
      event('緋月の攻撃！ '+target.name+'に'+damage+'の傷を与えた。','attack');
    }else if(art){
      if(hero.lv<art.level)return {accepted:false,events:[{text:art.name+'は'+art.level+'段で習得する。',kind:'warning'}],outcome:null};
      if(hero.mp<art.cost)return {accepted:false,events:[{text:'技が足りない。',kind:'warning'}],outcome:null};
      if(art.target==='self'&&hero.hp>=hero.maxhp)return {accepted:false,events:[{text:'体力は満ちている。',kind:'warning'}],outcome:null};
      hero.mp-=art.cost;
      if(art.target==='self'){
        const amount=Math.min(hero.maxhp-hero.hp,Math.ceil(hero.maxhp*art.power));
        hero.hp+=amount;event('緋月は'+art.name+'で体力を'+amount+'回復した。','heal');
      }else{
        const targets=art.target==='all'?alive():[target];
        for(const enemy of targets)enemy.hp=Math.max(0,enemy.hp-art.power);
        event(art.name+'！ '+(targets.length>1?'敵全体':targets[0].name)+'に'+art.power+'の傷を与えた。','skill');
      }
    }else if(kind==='herb'){
      if(hero.potions===0)return {accepted:false,events:[{text:'薬草がない。',kind:'warning'}],outcome:null};
      if(hero.hp>=hero.maxhp)return {accepted:false,events:[{text:'体力は満ちている。',kind:'warning'}],outcome:null};
      hero.potions--;
      const amount=Math.min(hero.maxhp-hero.hp,HERB.heal);
      hero.hp+=amount;event('薬草を使い、体力を'+amount+'回復した。','heal');
    }else if(kind==='food'){
      if(!Object.hasOwn(FOOD_ITEMS,indexText))return {accepted:false,events:[{text:'食べ物を選んでください。',kind:'warning'}],outcome:null};
      const item=FOOD_ITEMS[indexText];
      if(!hero.foods[indexText])return {accepted:false,events:[{text:item.name+'を持っていない。',kind:'warning'}],outcome:null};
      if(hero.hp>=hero.maxhp)return {accepted:false,events:[{text:'体力は満ちている。',kind:'warning'}],outcome:null};
      hero.foods[indexText]--;
      const amount=Math.min(hero.maxhp-hero.hp,item.heal);
      hero.hp+=amount;event(item.name+'を食べ、体力を'+amount+'回復した。','heal');
    }else if(kind==='guard'){
      guarding=true;event('緋月は身構えた。','guard');
    }else if(kind==='flee'){
      if(alive().some(enemy=>enemy.id===FOX_BOSS_ID))return {accepted:false,events:[{text:'ここからは逃げられない。',kind:'warning'}],outcome:null};
      const chance=clamp(.70+(hero.speed-9)*.0015,.70,.85);
      if(roll(random)<chance){
        finish('escape');
        event('緋月はうまく逃げ出した。','escape');
        return {accepted:true,events:state.events.slice(),outcome:state.outcome};
      }
      event('逃げ道を塞がれた！','warning');
    }
    if(!alive().length){
      const defeated=enemies[0];
      if(staged&&defeated.form<foxForms.length){
        state.enemy=enemies[0]=form(defeated.form);
        formTurn=1;state.turn++;
        event(foxChanges[defeated.form-1],'transform');
      }else reward();
    }else enemyActions(guarding);
    return {accepted:true,events:state.events.slice(),outcome:state.outcome};
  }
  return {state,act};
}
