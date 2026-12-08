// Shared chapter-one progression across the village, shrine and future field areas.
// Keep the legacy localStorage key for existing iPhone saves.
export const CHAPTER_ONE_KEY='kikokuno-hanamusubi-chapter-one';
export const USHIOHEI_HAMMER_KEY='kikokuno-hanamusubi-ushiohei-hammer-celebrated';
export const CHAPTER_ONE_STAGES=Object.freeze(['chief','shrine','cove','forest','waterfall','fox','foxVictory','complete']);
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
    case 'foxVictory':return '九尾の祠で白狐の使いの話を聞こう';
    case 'complete':return '第1章「花の声が消える里」完';
    case 'fox':return '水鏡に映った景色を追い、西の九尾の祠へ';
    case 'waterfall':return '旅の薬師に教わった龍神の滝で、花びらを水鏡に映そう';
    case 'forest':return '潮花の花びらを手に入れた。北東の忘れの森へ';
    default:return '里長の話を聞こう';
  }
}
