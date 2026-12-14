// Shared chapter-one progression across the village, shrine and future field areas.
// Keep the legacy localStorage key for existing iPhone saves.
export const CHAPTER_ONE_KEY='kikokuno-hanamusubi-chapter-one';
export const USHIOHEI_HAMMER_KEY='kikokuno-hanamusubi-ushiohei-hammer-celebrated';
export const CHAPTER_ONE_STAGES=Object.freeze(['chief','shrine','cove','forest','waterfall','fox','foxVictory','foxReconciled','tenyoGateReady','complete']);
export function hasUshioheiCelebratedHammer(storage=globalThis.localStorage){
  try{return storage?.getItem(USHIOHEI_HAMMER_KEY)==='1';}catch{return false;}
}
export function recordUshioheiHammerCelebration(storage=globalThis.localStorage){
  try{storage?.setItem(USHIOHEI_HAMMER_KEY,'1');}catch{}
}
export function normalizeStage(value){
  return CHAPTER_ONE_STAGES.includes(value)?value:'chief';
}
export function readStoryStage(storage=globalThis.localStorage){
  try{return normalizeStage(storage?.getItem(CHAPTER_ONE_KEY));}catch{return 'chief';}
}
export function advanceStoryStage(next,storage=globalThis.localStorage){
  const current=readStoryStage(storage);
  const desired=normalizeStage(next);
  if(CHAPTER_ONE_STAGES.indexOf(desired)<=CHAPTER_ONE_STAGES.indexOf(current))return current;
  try{storage?.setItem(CHAPTER_ONE_KEY,desired);}catch{}
  return desired;
}
export function objectiveForStage(stage){
  switch(normalizeStage(stage)){
    case 'shrine':return '結び札を手に入れた。天妖の社で白妙を探そう';
    case 'cove':return '白妙の話を聞いた。海の入り江で潮平を探そう';
    case 'foxVictory':return '九尾の社で花結びの儀を執り行おう';
    case 'foxReconciled':return '天妖の社で白妙に会おう';
    case 'tenyoGateReady':return '天妖の社の水上門の中央をくぐろう';
    case 'complete':return '鬼哭の花結び　完';
    case 'fox':return '水鏡に映った九尾を訪ねよう。西の山、長い石段の先に九尾の社がある';
    case 'waterfall':return '龍神の滝で、花びらを水鏡にかざそう';
    case 'forest':return '北東の忘れの森で、旅の薬師に花びらを見せよう';
    default:return '鬼灯村の北、鐘楼のそばで里長の話を聞こう';
  }
}
