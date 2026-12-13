export const SHRINE_PROGRESS_KEY='kikokuno-hanamusubi-fox-shrine-quest';
export function normalizeShrineProgress(value){
 const coin=[1,2].includes(value?.coin)?value.coin:0;
 return {coin,torn:coin>0||value?.torn===true};
}
export function readShrineProgress(storage=globalThis.localStorage){
 try{return normalizeShrineProgress(JSON.parse(storage?.getItem(SHRINE_PROGRESS_KEY)||'null'));}catch{return normalizeShrineProgress(null);}
}
export function writeShrineProgress(value,storage=globalThis.localStorage){
 const state=normalizeShrineProgress(value);
 if(!state.coin&&!state.torn)storage.removeItem(SHRINE_PROGRESS_KEY);
 else storage.setItem(SHRINE_PROGRESS_KEY,JSON.stringify(state));
 return state;
}
