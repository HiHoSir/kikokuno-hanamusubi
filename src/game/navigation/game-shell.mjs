// The browser stays on /src/game/ while independent scene renderers swap.
// Only this parent document owns the BGM player and the sound toggle.
import {makeAudioEngine} from '../audio/audio.mjs?v=inn-morning-1-shrine-bell-1-fox-shrine-bgm-4-water-gate-movie-1';
import {pendingRestoreLocation,routeForSavedGame,saveAutoGame,saveManualGame}
  from '../save/save-game.mjs?v=save-slots-1-shiomachi-gear-1-cave-quest-1-ushiohei-hammer-1-finds-1-guardian-1-kozuene-1-mountain-tunnel-1-tunnel-puzzle-1-tunnel-floors-1-inn-rescue-1-ff-area-1-forest-gear-kozuene-shop-waterfall-1-kyubi-1-fox-overlook-1-gear-set-1-fox-shrine-polish-1-fox-open-floor-1-fox-shortcut-1-fox-scroll-gallery-1-tenyo-ending-1';

import {bindEndingMovie} from './ending-movie.mjs?v=water-gate-movie-1';

import {playEpilogue} from '../story/epilogue.mjs?v=1';
const epilogueMode=new URL(location.href).searchParams.get('epilogue')==='1';

const root = new URL('../../../', import.meta.url);
// Scene HTML itself needs a fresh URL, not just the top-level title page.
const build = new URL(location.href).searchParams.get('build');
const frame = document.querySelector('#game-scene');
const curtain = document.querySelector('#scene-transition');
const innCurtain = document.querySelector('#inn-curtain');
innCurtain?.addEventListener('cancel', event => event.preventDefault());
const audio = makeAudioEngine('village', document.querySelector('#sound-toggle'));
globalThis.KIKOKU_AUDIO = audio;

const routes = new Map([
  [new URL('src/game/village/', root).pathname, {track:'village', label:'鬼灯村'}],
  [new URL('src/game/interiors/', root).pathname, {track:'village', label:'室内'}],
  [new URL('src/field/', root).pathname, {track:'field', label:'花霞野'}],
  [new URL('src/game/tenyo/', root).pathname, {track:'prologue', label:'天妖の社'}],
  [new URL('src/game/cove/', root).pathname, {track:'field', label:'海の入り江'}],
  [new URL('src/game/shiomachi/', root).pathname, {track:'field', label:'潮待村'}],
  [new URL('src/game/kozuene/', root).pathname, {track:'village', label:'梢音村'}],
  [new URL('src/game/forest/', root).pathname, {track:'field', label:'忘れの森'}],
  [new URL('src/game/fox/ascent/', root).pathname, {track:'foxAscent', label:'九尾の社の石段'}],
  [new URL('src/game/fox/ring/', root).pathname, {track:'foxShrine', label:'九尾の社'}],
  [new URL('src/game/fox/', root).pathname, {track:'foxShrine', label:'九尾の社'}],
  [new URL('src/game/waterfall/', root).pathname, {track:'field', label:'龍神の滝'}],
  [new URL('src/game/cave/', root).pathname, {track:'dungeon', label:'社西の洞窟'}],
  [new URL('src/game/battle/', root).pathname, {track:'battle', label:'戦闘'}],
]);
let active = '';
function normalize(url) {
  const target = new URL(url, location.href);
  if (target.origin !== root.origin || !routes.has(target.pathname)) {
    throw new Error('ゲーム本編以外への画面切替は禁止: ' + target.href);
  }
  if(epilogueMode)target.searchParams.set('epilogue','1');
  if(build) target.searchParams.set('build',build);
  return target;
}
function acceptsChild(url, sourceWindow) {
  if (sourceWindow !== frame.contentWindow || !active) return false;
  try {
    const candidate = normalize(url);
    return candidate.pathname + candidate.search === active;
  } catch { return false; }
}
function navigate(target, sourceWindow) {
  if (sourceWindow && sourceWindow !== frame.contentWindow) {
    throw new Error('現在のゲーム画面からのみ遷移できます');
  }
  if(epilogueMode&&sourceWindow)return;
  if(sourceWindow) autosave(sourceWindow);
  const next = normalize(target);
  const route = next.pathname + next.search;
  if (route === active) return;
  active = route;
  curtain.hidden = false;
  frame.title = '鬼哭の花結び ' + routes.get(next.pathname).label;
  const nextTrack = routes.get(next.pathname).track;
  if(!epilogueMode){
    if (audio.trackName !== nextTrack) audio.switchTrack(nextTrack);
  }
  frame.src = next.href;
}
// The scene's own state is the only reliable position source (village pixels,
// field world pixels, sanctuary tiles). Never infer location from DOM offsets.
function snapshot(sourceWindow){
  try{
    if(sourceWindow&&sourceWindow!==frame.contentWindow)return null;
    const scene=normalize(frame.contentWindow.location.href);
    if(scene.pathname+scene.search!==active)return null;
    const getter=frame.contentWindow.KIKOKU_SAVE_SNAPSHOT;
    return typeof getter==='function'?getter():null;
  }catch{return null;}
}
function autosave(sourceWindow){
  if(epilogueMode)return {accepted:false};
  const position=snapshot(sourceWindow);
  if(!position)return {accepted:false,message:'自動保存できる場面ではありません。'};
  return saveAutoGame(position);
}
function manualSave(){
  if(epilogueMode)return {accepted:false};
  const position=snapshot();
  if(!position)return {accepted:false,message:'読み込み中は記録できません。'};
  return saveManualGame(position);
}
async function playInnMorning(sourceWindow, onWake){
  if(!acceptsChild(sourceWindow.location.href,sourceWindow)||innCurtain.open)return;
  audio.unlock(); // Resume Web Audio during the confirmation gesture on iOS.
  innCurtain.showModal();
  let night,dawn;
  try{
    night=innCurtain.animate([
      {opacity:0},{opacity:1,offset:.32},{opacity:1}
    ],{duration:1000,fill:'forwards'});
    await night.finished;
    onWake();
    if(acceptsChild(sourceWindow.location.href,sourceWindow))audio.se('rooster');
    dawn=innCurtain.animate([{opacity:1},{opacity:0}],{duration:480,fill:'forwards'});
    await dawn.finished;
  }finally{
    innCurtain.close();
    night?.cancel();
    dawn?.cancel();
  }
}
const ending = bindEndingMovie({
  dialog:document.querySelector('#water-gate-ending'),
  video:document.querySelector('#ending-video'),
  play:document.querySelector('#ending-play'),skip:document.querySelector('#ending-skip'),
  finish:document.querySelector('#ending-finish'),title:document.querySelector('#ending-title'),
  orientation:matchMedia('(orientation: landscape)'),doc:document,
  enabled:()=>audio.enabled,url:new URL('assets/ending/water-gate.mp4',root).href
});
function playWaterGateEnding(sourceWindow){
  if(!acceptsChild(sourceWindow.location.href,sourceWindow)||
     new URL(sourceWindow.location.href).pathname!==new URL('src/game/tenyo/',root).pathname)return;
  audio.suspendForCutscene();
  void ending.start();
}
document.querySelector('#ending-epilogue')?.addEventListener('click',()=>{
  window.KIKOKU_ROUTE.go('./?build=story-epilogue-1&epilogue=1');
});
window.KIKOKU_GAME = Object.freeze({acceptsChild, navigate, audio, autosave,manualSave,playInnMorning,playWaterGateEnding});
globalThis.setInterval?.(()=>{
  if(!document.hidden)autosave();
},15000);
frame.addEventListener('load', () => {
  try {
    const target = normalize(frame.contentWindow.location.href);
    if (target.pathname + target.search === active) curtain.hidden = true;
  } catch {
    // Keep the transition cover if a scene was unexpectedly replaced.
  }
});
if(epilogueMode){
  playEpilogue({frame,doc:document,navigate:route=>navigate(new URL(route,location.href)),settle:()=>{curtain.hidden=true;},audio});
}else{
  const restore=pendingRestoreLocation();
  navigate((restore&&routeForSavedGame({location:restore},root))||new URL('src/game/village/',root));
}
