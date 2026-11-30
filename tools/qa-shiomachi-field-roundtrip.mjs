// Live shell smoke test: cove-side field grass -> Shiomachi -> same field cell.
// Uses real UI keydown/field movement, not direct scene loading or preview routes.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,relative,extname} from 'node:path';

const root=resolve('.');
const mime={'.html':'text/html;charset=utf-8','.mjs':'text/javascript;charset=utf-8',
 '.js':'text/javascript;charset=utf-8','.css':'text/css;charset=utf-8',
 '.json':'application/json','.png':'image/png','.webp':'image/webp',
 '.jpg':'image/jpeg','.ogg':'audio/ogg','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');
  const path=resolve(root,'.'+(url.pathname.endsWith('/')?url.pathname+'index.html':url.pathname));
  if(relative(root,path).startsWith('..')){res.writeHead(403);res.end();return;}
  const data=await readFile(path);
  res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream',
    'Cache-Control':'no-store'});res.end(data);
 }catch{res.writeHead(404);res.end('Not Found');}
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
await mkdir('artifacts',{recursive:true});
const origin='http://127.0.0.1:'+server.address().port;
let browser,page;
try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 page=await browser.newPage({viewport:{width:874,height:402},deviceScaleFactor:2});
 page.setDefaultTimeout(45000);
 const failures=[];
 page.on('pageerror',e=>failures.push('JS '+e.message));
 page.on('response',r=>{
  if(r.status()>=400&&r.url().startsWith(origin))failures.push('HTTP '+r.status()+' '+r.url());
 });
 await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{
  sessionStorage.setItem('kikokuno-hanamusubi-next-entry',JSON.stringify({
   route:'/src/game/',expiresAt:Date.now()+120000}));
 });
 await page.goto(origin+'/src/game/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>Boolean(window.KIKOKU_GAME?.navigate));
 // QA-only starting checkpoint. It is known walkable grass WEST of (53,51)
 // and must not become a fabricated permanent game spawn.
 await page.evaluate(()=>{
  const [x,y]=[52*32+16,51*32+16];
  sessionStorage.setItem('kikokuno-hanamusubi-restore-position',JSON.stringify({
   scene:'field',position:{x,y,row:2}}));
  window.KIKOKU_GAME.navigate(new URL('/src/field/?from=cove',location.href).href);
 });
 await page.waitForFunction(()=>{
  const f=document.querySelector('iframe')?.contentWindow;
  return Boolean(f?.YK_WORLD&&f.document?.querySelector('#load')?.hidden===true&&
    f.document.querySelector('#scene')?.dataset.x==='52');
 });
 const field=page.frames().find(f=>f.url().includes('/src/field/'));
 assert.ok(field,'authorized field must be in the persistent game shell');
 const before=await field.evaluate(()=>{
  const w=window.YK_WORLD,t=window.YK_AREA_TRANSITIONS;
  const a=[52*32+16,51*32+16],b=[53*32+16,51*32+16];
  const villageArt=Object.fromEntries(['village','shiomachi'].map(id=>{
   const {kind,width,height}=w.mapData.decorations.find(o=>o.destination===id);
   return [id,{asset:window.YK_FIELD_ASSETS.landscape[kind],width,height}];
  }));
  return {cove:w.places.cove.point,shiomachi:w.places.shiomachi.point,
   surface:w.tileAt(...b),walkable:w.canMove(...a,...b),
   contact:t.contact(w,...b),priorContact:t.contact(w,...a),
   rightContact:t.contact(w,54*32+16,51*32+16),
   adjacentContact:t.contact(w,55*32+16,51*32+16),villageArt};
 });
 assert.equal(before.contact,'shiomachi');
 assert.equal(before.priorContact,null);
 assert.equal(before.surface,'grass');
 assert.equal(before.walkable,true);
 assert.equal(before.rightContact,'shiomachi','the right half opens the village');
 assert.equal(before.adjacentContact,null,'the cell beyond the art does not open the village');
 assert.deepEqual(before.villageArt.shiomachi,before.villageArt.village);
 assert.deepEqual(before.villageArt.shiomachi,{
  asset:'assets/field/objects/village.png',width:64,height:32});
 await page.screenshot({path:'artifacts/shiomachi-field-village-marker.png'});
 await field.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',
  {key:'ArrowRight',bubbles:true})));
 await page.waitForFunction(()=>{
  const f=document.querySelector('iframe')?.contentWindow;
  return Boolean(f?.__SHIOMACHI_QA?.ready&&
   f.location.pathname==='/src/game/shiomachi/');
 });
 const embedded=page.frames().find(f=>f.url().includes('/src/game/shiomachi/'));
 assert.ok(embedded,'official village is a valid embedded route');
 const found=await embedded.evaluate(()=>({
  previewOnly:window.__SHIOMACHI_QA.previewOnly,
  state:window.__SHIOMACHI_QA.position(),
  loadHidden:document.querySelector('#load').hidden,
  reviewMenu:document.querySelector('.review-tools')?.hidden??true,
  signs:window.__SHIOMACHI_QA.renderer.visibleSigns,
  objects:window.__SHIOMACHI_QA.renderer.buildings,
  scrollWidth:document.documentElement.scrollWidth,screenWidth:innerWidth,
  snapshot:window.KIKOKU_SAVE_SNAPSHOT?.()
 }));
 assert.equal(found.previewOnly,false);
 assert.equal(found.loadHidden,true);
 assert.equal(found.reviewMenu,true);
 assert.equal(found.objects,4);
 assert.equal(found.signs,3);
 assert.equal(found.snapshot.scene,'shiomachi');
 assert.ok(found.scrollWidth<=found.screenWidth+1);
 await page.screenshot({path:'artifacts/shiomachi-field-connected.png'});
 const save=await page.evaluate(()=>window.KIKOKU_GAME.manualSave());
 assert.equal(save.accepted,true);
 assert.equal(save.save.location.scene,'shiomachi');
 await embedded.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',
  {key:'ArrowDown',bubbles:true})));
 await page.waitForFunction(()=>{
  const f=document.querySelector('iframe')?.contentWindow;
  return Boolean(f?.YK_WORLD&&f.location.pathname==='/src/field/'&&
   new URL(f.location.href).searchParams.get('from')==='shiomachi'&&
   f.document.querySelector('#load')?.hidden===true);
 },null,{timeout:45000});
 const after=await page.frames().find(f=>f.url().includes('/src/field/')).evaluate(()=>{
  const scene=document.querySelector('#scene');
  return {x:Number(scene.dataset.x),y:Number(scene.dataset.y),
   contact:window.YK_AREA_TRANSITIONS.contact(window.YK_WORLD,
      Number(scene.dataset.x)*32+16,Number(scene.dataset.y)*32+16)};
 });
 assert.deepEqual(after,{x:53,y:51,contact:'shiomachi'});
 // Verify the armory after the roundtrip so the shop test cannot move our exit spawn.
 await page.evaluate(async()=>{
   const {DEFAULT_PLAYER,savePlayer}=await import('./battle/rules.mjs');
   savePlayer({...DEFAULT_PLAYER,gold:208,shells:{bag:{white:2,spiral:1}}});
 });
 const returnedField=page.frames().find(f=>f.url().includes('/src/field/'));
 await returnedField.evaluate(()=>{
  for(const type of ['keydown','keyup'])
   window.dispatchEvent(new KeyboardEvent(type,{key:'ArrowLeft'}));
 });
 await returnedField.waitForFunction(()=>document.querySelector('#scene').dataset.x==='52');
 await returnedField.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',
  {key:'ArrowRight',bubbles:true})));
 await page.waitForFunction(()=>{
   const f=document.querySelector('iframe')?.contentWindow;
   return Boolean(f?.__SHIOMACHI_QA?.ready&&
     f.location.pathname==='/src/game/shiomachi/');
 });
 const villageAgain=page.frames().find(f=>f.url().includes('/src/game/shiomachi/'));
 const openStore=async room=>{
   assert.equal(await villageAgain.evaluate(room=>window.__SHIOMACHI_QA.enterRoom(room),room),true);
   const clerk=await villageAgain.evaluate(()=>window.__SHIOMACHI_QA.indoorResident());
   const walkUp=type=>villageAgain.evaluate(type=>
     window.dispatchEvent(new KeyboardEvent(type,{key:'ArrowUp',bubbles:true})),type);
   if(room==='inn'){
     const left=type=>villageAgain.evaluate(type=>
       window.dispatchEvent(new KeyboardEvent(type,{key:'ArrowLeft',bubbles:true})),type);
     await left('keydown');
     await villageAgain.waitForFunction(x=>window.__SHIOMACHI_QA.indoorPosition()?.x<=x,clerk.x+5);
     await left('keyup');
   }
   await walkUp('keydown');
   await villageAgain.waitForFunction(y=>window.__SHIOMACHI_QA.indoorPosition()?.y<=y,clerk.talkPoint[1]+42);
   await walkUp('keyup');
   await villageAgain.locator('#action-a').click();
   await villageAgain.locator('#next.hasLastLine').click();
   await villageAgain.locator('#shop-panel').waitFor({state:'visible'});
 };
 await openStore('armory');
 assert.match(await villageAgain.locator('#shop-wallet').textContent(),/^所持金 208両$/);
 const prices=await villageAgain.locator('#shop-options button').allTextContents();
 assert.deepEqual(prices.slice(0,4).map(text=>Number(text.match(/(\d+)両/)[1])),[80,64,40,24]);
 const blade=villageAgain.locator('[data-shop-item="shiomachi-tide-blade"]');
 await blade.click();
 assert.match(await villageAgain.locator('#shop-message').textContent(),/装備/);
 await blade.click();
 assert.match(await villageAgain.locator('#shop-message').textContent(),/もう持っています/);
 assert.match(await villageAgain.locator('#shop-wallet').textContent(),/^所持金 128両$/);
 await villageAgain.locator('[data-shop-item="shiomachi-tide-armor"]').click();
 await villageAgain.locator('#action-b').click();
 const player=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('kikokuno-hanamusubi-battle-player')));
 const purchased=await player();
 assert.equal(purchased.gold,64);
 assert.equal(purchased.equipmentInventory['shiomachi-tide-blade'],1);
 assert.equal(purchased.equipmentInventory['shiomachi-tide-armor'],1);
 assert.equal(purchased.equipment.weapon,'starter-weapon');
 assert.equal(purchased.equipment.body,'starter-body');
 assert.equal(await villageAgain.evaluate(()=>window.__SHIOMACHI_QA.trial()),null);

 await page.locator('#field-menu-toggle').click();
 await page.locator('[data-menu-command="items"]').click();
 await page.locator('#field-menu-detail button').filter({hasText:'潮切りの太刀'}).click();
 assert.match(await page.locator('.equipment-stat-preview').innerText(),/攻撃 9 → 21/);
 await page.locator('#field-menu-action-a').click();
 await page.locator('[data-equipment-slot="body"]').click();
 assert.match(await page.locator('.equipment-stat-preview').innerText(),/守備 6 → 16/);
 await page.locator('#field-menu-action-a').click();
 const savedGear=await page.evaluate(()=>window.KIKOKU_GAME.manualSave());
 assert.equal(savedGear.accepted,true);
 assert.equal(savedGear.save.location.scene,'shiomachi');
 const equipped=savedGear.save.player;
 assert.equal(equipped.equipmentTier,'T0');
 assert.equal(equipped.attack,21);
 assert.equal(equipped.defense,16);
 assert.equal(equipped.equipment.weapon,'shiomachi-tide-blade');
 assert.equal(equipped.equipment.body,'shiomachi-tide-armor');
 assert.deepEqual((await player()).equipment,equipped.equipment);
 await page.locator('#field-menu-toggle').click();
 await villageAgain.evaluate(()=>window.__SHIOMACHI_QA.exitRoom());

 await openStore('teahouse');
 const sell=villageAgain.locator('[data-shop-item="sell-shells"]');
 assert.match(await sell.textContent(),/3個（13両）/);
 await sell.click();
 assert.equal((await player()).gold,77);
 assert.deepEqual((await player()).shells.bag,{sakura:0,spiral:0,white:0});
 await sell.click();
 assert.equal((await player()).gold,77,'an empty bag cannot be sold twice');
 await villageAgain.locator('[data-shop-item="onigiri"]').click();
 assert.equal((await player()).gold,69);
 assert.equal((await player()).foods.onigiri,1);
 await villageAgain.evaluate(()=>window.__SHIOMACHI_QA.exitRoom());

 // Each playable inn must charge once, autosave, and play the same overnight sequence.
 await page.evaluate(()=>{
  const audio=window.KIKOKU_GAME.audio;
  const play=audio.se;
  window.innSounds=[];
  audio.se=name=>{
   if(name!=='rooster'){play(name);return;}
   const curtain=document.querySelector('#inn-curtain');
   const start=OscillatorNode.prototype.start;
   let started=0;
   OscillatorNode.prototype.start=function(...args){started++;return start.apply(this,args);};
   try{play(name);}finally{OscillatorNode.prototype.start=start;}
   window.innSounds.push({covered:curtain.open&&getComputedStyle(curtain).opacity==='1',started});
  };
 });
 const curtain=page.locator('#inn-curtain');
 const sounds=()=>page.evaluate(()=>window.innSounds);
 const checkInn=async(frame,{muted=false}={})=>{
  const count=(await sounds()).length;
  const snapshot=()=>page.evaluate(()=>document.querySelector('#game-scene').contentWindow.KIKOKU_SAVE_SNAPSHOT());
  const before=await snapshot();
  await frame.locator('[data-shop-item="sleep"]').click();
  assert.match(await frame.locator('#shop-message').textContent(),/両が足りません/);
  assert.deepEqual([(await player()).gold,(await player()).hp,(await player()).mp],[19,7,3]);
  assert.equal(await curtain.isVisible(),false);
  assert.equal((await sounds()).length,count);
  await page.evaluate(async()=>{
   const {readPlayer,savePlayer}=await import('./battle/rules.mjs');
   savePlayer({...readPlayer(),gold:40});
  });
  if(muted)await page.evaluate(()=>window.KIKOKU_GAME.audio.setEnabled(false));
  await frame.locator('[data-shop-item="sleep"]').click();
  await curtain.waitFor({state:'visible'});
  await page.keyboard.press('Escape');
  await frame.locator('[data-shop-item="sleep"]').dispatchEvent('click');
  await page.waitForFunction(()=>{
   const cover=document.querySelector('#inn-curtain');
   const style=getComputedStyle(cover);
   return cover.open&&style.backgroundColor==='rgb(0, 0, 0)'&&style.opacity==='1'&&
    document.elementFromPoint(1,1)===cover&&document.elementFromPoint(innerWidth-2,innerHeight-2)===cover;
  });
  await curtain.waitFor({state:'hidden'});
  assert.match(await frame.locator('#shop-message').textContent(),/おはようございます。体力と術力が回復/);
  assert.deepEqual(await snapshot(),before,'wake in the same inn at the same position');
  assert.deepEqual((await sounds()).slice(count),[{covered:true,started:muted?0:2}]);
  const healed=await player();
  assert.deepEqual([healed.gold,healed.hp,healed.mp],[20,healed.maxhp,healed.maxmp]);
  const checkpoint=await page.evaluate(async()=>{
   const {readAutoGame}=await import('./save/save-game.mjs');
   return readAutoGame()?.player;
  });
  assert.deepEqual([checkpoint.gold,checkpoint.hp,checkpoint.mp],[20,healed.maxhp,healed.maxmp]);
  if(muted)await page.evaluate(()=>window.KIKOKU_GAME.audio.setEnabled(true));
 };
 const injureForInn=()=>page.evaluate(async()=>{
  const {readPlayer,savePlayer}=await import('./battle/rules.mjs');
  savePlayer({...readPlayer(),gold:19,hp:7,mp:3});
 });
 await injureForInn();
 await openStore('inn');
 await checkInn(villageAgain);
 await villageAgain.evaluate(()=>window.__SHIOMACHI_QA.exitRoom());

 await page.evaluate(()=>window.KIKOKU_GAME.navigate(new URL('/src/game/interiors/?building=inn-southeast',location.href)));
 const hozukiInn=page.frameLocator('#game-scene');
 await hozukiInn.locator('#load').waitFor({state:'hidden'});
 await injureForInn();
 const innFrame=page.frames().find(frame=>new URL(frame.url()).pathname==='/src/game/interiors/');
 const walkInn=async(key,axis,limit)=>{
  await innFrame.evaluate(key=>window.dispatchEvent(new KeyboardEvent('keydown',{key})),key);
  try{
   await innFrame.waitForFunction(({axis,limit})=>Number(document.querySelector('#scene').dataset[axis])<=limit,{axis,limit},{timeout:5000});
  }finally{
   await innFrame.evaluate(key=>window.dispatchEvent(new KeyboardEvent('keyup',{key})),key);
  }
 };
 await walkInn('ArrowLeft','x',207);
 await walkInn('ArrowUp','y',586);
 await hozukiInn.locator('#action-a').click();
 await hozukiInn.locator('#next.hasLastLine').click();
 await checkInn(hozukiInn);
 await injureForInn();
 await checkInn(hozukiInn,{muted:true});

 // Restore at the Kozuene inn counter and use the same guest-facing menu.
 await page.evaluate(()=>{
  sessionStorage.setItem('kikokuno-hanamusubi-restore-position',JSON.stringify({
   scene:'kozuene',position:{x:202,y:578,face:1,inn:true}
  }));
  window.KIKOKU_GAME.navigate(new URL('./kozuene/',location.href));
 });
 const kozueneInn=page.frameLocator('#game-scene');
 await page.waitForFunction(()=>document.querySelector('#game-scene').contentWindow
  .KIKOKU_SAVE_SNAPSHOT?.()?.scene==='kozuene');
 await injureForInn();
 await kozueneInn.locator('#action-a').click();
 await kozueneInn.locator('#next.hasLastLine').click();
 assert.doesNotMatch(await kozueneInn.locator('#shop-title').textContent(),/試用/);
 await checkInn(kozueneInn);

 // Visit the actual Kozuene shop with coastal gear already owned.
 await page.evaluate(async()=>{
  const r=await import('./battle/rules.mjs');
  const hero=r.readPlayer();
  r.savePlayer({...hero,gold:1600,equipmentInventory:{...hero.equipmentInventory,
   'shiomachi-tide-armor':1,'shiomachi-reef-gaiters':1}});
  sessionStorage.setItem('kikokuno-hanamusubi-restore-position',JSON.stringify({
   scene:'kozuene',position:{x:1120,y:1104,face:1}
  }));
  window.KIKOKU_GAME.navigate(new URL('./kozuene/?qa=armory',location.href));
 });
 await page.waitForFunction(()=>document.querySelector('iframe').contentWindow
  .KIKOKU_SAVE_SNAPSHOT?.()?.position.y===1104);
 const kozuene=page.frames().find(f=>f.url().includes('qa=armory'));
 async function walkToCounter(condition){
  await kozuene.evaluate(()=>dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp'})));
  try{await kozuene.waitForFunction(condition,null,{timeout:5000});}
  finally{await kozuene.evaluate(()=>dispatchEvent(new KeyboardEvent('keyup',{key:'ArrowUp'})));}
 }
 await walkToCounter(()=>document.querySelector('#scene').dataset.room==='armory');
 await walkToCounter(()=>Number(document.querySelector('#scene').dataset.y)<=430);
 await kozuene.locator('#action-a').click();
 await kozuene.locator('#next.hasLastLine').click();
 assert.equal(await kozuene.locator('#shop-title').innerText(),'梢音の兵具屋');
 for(const [id,balance] of [['kozuene-bark-armor',600],['kozuene-brush-gaiters',0]]){
  const item=kozuene.locator('[data-shop-item="'+id+'"]');
  await item.click();
  assert.equal((await player()).gold,balance);
  assert.equal((await player()).equipmentInventory[id],1);
  await item.click();
  assert.match(await kozuene.locator('#shop-message').innerText(),/もう持っています/);
 }
 const auto=await page.evaluate(async()=>(await import('./save/save-game.mjs')).readAutoGame());
 assert.equal(auto.player.gold,0);
 assert.equal(auto.player.equipmentInventory['kozuene-brush-gaiters'],1);
 await kozuene.locator('[data-shop-item="exit"]').click();
 await page.locator('#field-menu-toggle').click();
 await page.locator('[data-menu-command="equipment"]').click();
 await page.locator('[data-equipment-slot="body"]').click();
 await page.locator('[data-equipment-id="kozuene-bark-armor"]').click();
 assert.equal((await player()).equipment.body,'kozuene-bark-armor');
 await page.keyboard.press('Escape');
 await page.keyboard.press('Escape');

 // Place the hero on ordinary ground near each fence, then hold an actual
 // movement input far enough to cross the map edge if the fence were absent.
 const villageAt=async(scene,x,y)=>{
  const path='/src/game/'+scene+'/';
  await page.evaluate(({scene,x,y,path})=>{
   sessionStorage.setItem('kikokuno-hanamusubi-restore-position',JSON.stringify({
    scene,position:{x,y,face:0}}));
   window.KIKOKU_GAME.navigate(new URL(path+'?qa-boundary='+x,location.href).href);
  },{scene,x,y,path});
  await page.waitForFunction(({path,x,y})=>{
   const f=document.querySelector('iframe')?.contentWindow;
   if(f?.location.pathname!==path||!f.document.querySelector('#load')?.hidden)return false;
   const position=f.KIKOKU_SAVE_SNAPSHOT?.()?.position;
   return position?.x===x&&position.y===y;
  },{path,x,y});
  return page.frames().find(f=>new URL(f.url()).pathname===path);
 };
 const towardSouth=(frame,type)=>frame.evaluate(type=>
  window.dispatchEvent(new KeyboardEvent(type,{key:'ArrowDown',bubbles:true})),type);
 for(const [scene,x,y,fenceLine] of [
  ['shiomachi',536,1660,1712],['village',1008,2160,2224]
 ]){
  const village=await villageAt(scene,x,y);
  await towardSouth(village,'keydown');
  await village.waitForFunction(line=>window.KIKOKU_SAVE_SNAPSHOT().position.y>line-20,fenceLine);
  await page.waitForTimeout(400);
  await towardSouth(village,'keyup');
  const stopped=await village.evaluate(()=>window.KIKOKU_SAVE_SNAPSHOT().position);
  assert.ok(stopped.y<fenceLine,scene+' fence stops the hero before leaving the map');
  assert.equal(stopped.x,x);
 }
 const hozuki=await villageAt('village',1140,2172);
 await page.screenshot({path:'artifacts/hozuki-south-exit.png'});
 await towardSouth(hozuki,'keydown');
 await page.waitForFunction(()=>{
  const f=document.querySelector('iframe')?.contentWindow;
  return f?.location.pathname==='/src/field/'&&
   new URL(f.location.href).searchParams.get('from')==='village'&&
   f.document.querySelector('#load')?.hidden===true;
 });
 const hozukiField=page.frames().find(f=>f.url().includes('/src/field/'));
 assert.equal(await hozukiField.evaluate(()=>{
  const {x,y}=document.querySelector('#scene').dataset;
  return window.YK_AREA_TRANSITIONS.contact(window.YK_WORLD,Number(x)*32+16,Number(y)*32+16);
 }),'village','Hozuki field arrival stays on the marker without re-entry');

 // Real movement from just south of each painted entrance tile.
 for(const [x,y,destination] of [[37,70,'village'],[38,70,'village'],[54,52,'shiomachi']]){
  await page.evaluate(({x,y})=>{
   sessionStorage.setItem('kikokuno-hanamusubi-restore-position',JSON.stringify({
    scene:'field',position:{x:x*32+16,y:y*32+16,row:1}}));
   window.KIKOKU_GAME.navigate(new URL('/src/field/?qa-entrance='+x,location.href));
  },{x,y});
  await page.waitForFunction(({x,y})=>{
   const f=document.querySelector('#game-scene')?.contentWindow;
   const p=f?.KIKOKU_SAVE_SNAPSHOT?.();
   return f?.location.pathname==='/src/field/'&&
    new URL(f.location.href).searchParams.get('qa-entrance')===String(x)&&
    p?.scene==='field'&&p.position.x===x*32+16&&p.position.y===y*32+16;
  },{x,y});
  await page.evaluate(()=>{
   const field=document.querySelector('#game-scene').contentWindow;
   field.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true}));
  });
  await page.waitForFunction(destination=>{
   const f=document.querySelector('#game-scene')?.contentWindow;
   return f?.KIKOKU_SAVE_SNAPSHOT?.()?.scene===destination;
  },destination);
 }

 // Use field checkpoints, then walk all three cave maps with real input.
 const snapshotAt=async(scene,position,path)=>{
  await page.evaluate(({scene,position,path})=>{
   sessionStorage.setItem('kikokuno-hanamusubi-restore-position',JSON.stringify({scene,position}));
   window.KIKOKU_GAME.navigate(new URL(path,location.href));
  },{scene,position,path});
  await page.waitForFunction(({scene,position,path})=>{
   const f=document.querySelector('#game-scene')?.contentWindow;
   if(!f)return false;
   const actual=new URL(f.location.href),expected=new URL(path,location.href);
   if(actual.pathname!==expected.pathname||
     ![...expected.searchParams].every(([key,value])=>actual.searchParams.get(key)===value))return false;
   const snapshot=f.KIKOKU_SAVE_SNAPSHOT?.();
   return snapshot?.scene===scene&&snapshot.position.x===position.x&&snapshot.position.y===position.y;
  },{scene,position,path});
  return page.frames().find(frame=>frame.url()===origin+path||frame.url().startsWith(origin+path+'&'));
 };
 const fieldCheckpoint=(x,y,row,tag)=>snapshotAt('field',{x:x*32+16,y:y*32+16,row},'/src/field/?qa-cave='+tag);
 const nearRock=await fieldCheckpoint(48,44,1,'locked');
 await nearRock.locator('#action-a').click();
 assert.match(await nearRock.locator('#field-notice').textContent(),/砕く道具/);
 assert.equal(await nearRock.evaluate(()=>window.YK_WORLD.mapData.occupiedTiles.has('48,43')),true);
 await page.screenshot({path:'artifacts/cave-bridge-blocked.png'});

 const outside=await fieldCheckpoint(15,47,0,'entrance');
 await outside.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true})));
 await page.waitForFunction(()=>{
  const f=document.querySelector('#game-scene')?.contentWindow;
  return f?.KIKOKU_SAVE_SNAPSHOT?.()?.scene==='cave'&&f.document.querySelector('#load').hidden;
 });
 const cave=page.frameLocator('#game-scene');
 const caveButton=cave.locator('#action-a');
 const caveFloor=number=>cave.locator('#scene[data-floor="'+number+'"]').waitFor();
 const climbWithPad=async(floor,direction='right')=>{
  const pad=await cave.locator('#'+direction).boundingBox();
  assert.ok(pad,'the selected direction button must be visible');
  await page.mouse.move(pad.x+pad.width/2,pad.y+pad.height/2);
  await page.mouse.down();
  try{await cave.locator('#scene[data-floor="'+floor+'"]').waitFor({timeout:3500});}
  finally{await page.mouse.up();}
 };
 const caveBattleReturn=async(expectedEnemy)=>{
  const battle=page.frameLocator('#game-scene');
  await battle.locator('#encounter[hidden]').waitFor({state:'attached',timeout:5000});
  assert.equal(await battle.locator('main').getAttribute('data-battle-terrain'),'cave');
  const enemy=await battle.locator('#enemy-label').textContent();
  if(expectedEnemy)assert.equal(enemy,expectedEnemy);
  else assert.notEqual(enemy,'岩守の鬼');
  for(let turn=0;turn<8&&!await battle.locator('[data-command="return"]').count();turn++){
   await battle.locator('[data-command="attack"]').click();
   const target=battle.locator('[data-command="target-0"]:enabled,[data-command="target-1"]:enabled').first();
   if(await target.count())await target.click();
   await page.waitForFunction(()=>{
    const doc=document.querySelector('#game-scene')?.contentDocument;
    return Boolean(doc?.querySelector('[data-command="attack"]:not(:disabled),[data-command="return"]'));
   });
  }
  assert.match(await battle.locator('[data-command="return"]').textContent(),/洞窟/);
  await battle.locator('[data-command="return"]').click();
  await page.waitForFunction(()=>{
   const frame=document.querySelector('#game-scene')?.contentWindow;
   return frame?.location.search.includes('from=encounter')&&frame.KIKOKU_SAVE_SNAPSHOT?.()?.scene==='cave';
  });
 };
 let caveEncounters=0;
 const walkCave=async(waypoints,expectedEnemy)=>{
  for(const [col,row] of waypoints){
   const target=[col*48+24,row*48+24];
   let reached=false;
   for(let retry=0;retry<5&&reached!==true;retry++){
    const frame=page.frames().find(frame=>frame.url().includes('/src/game/cave/'));
    try{
     reached=await frame.evaluate(target=>new Promise(resolve=>{
      const {position}=window.KIKOKU_SAVE_SNAPSHOT();
      const values=[position.x,position.y];
      const axis=Math.abs(values[0]-target[0])>12?0:1;
      if(Math.abs(values[axis]-target[axis])<=5){resolve(true);return;}
      const sign=Math.sign(target[axis]-values[axis]);
      const key=axis===0?(sign>0?'ArrowRight':'ArrowLeft'):(sign>0?'ArrowDown':'ArrowUp');
      const deadline=performance.now()+5500;
      window.dispatchEvent(new KeyboardEvent('keydown',{key}));
      function check(now){
       const {position}=window.KIKOKU_SAVE_SNAPSHOT();
       const current=axis===0?position.x:position.y;
       const arrived=sign*(target[axis]-current)<=5;
       if(arrived||now>deadline){
        window.dispatchEvent(new KeyboardEvent('keyup',{key}));
        resolve(arrived?true:position);
       }else requestAnimationFrame(check);
      }
      requestAnimationFrame(check);
     }),target);
    }catch(error){
     if(!/context was destroyed|frame was detached/i.test(String(error)))throw error;
     await caveBattleReturn(expectedEnemy);
     caveEncounters++;
    }
    if(reached!==false)break;
   }
   assert.equal(reached,true,'cave route blocked before '+[col,row]+': '+JSON.stringify(reached));
  }
 };
 const takeCaveCache=async(id,name)=>{
  await caveButton.click();
  assert.match(await cave.locator('#notice').textContent(),new RegExp(name));
  assert.ok((await player()).foundItems.includes(id));
  await caveButton.click();
  assert.equal((await player()).foundItems.filter(item=>item===id).length,1);
 };
 await page.evaluate(async()=>{
  const {readPlayer,savePlayer}=await import('./battle/rules.mjs');
  savePlayer({...readPlayer(),lv:5,hp:58});
 });
 await walkCave([[9,17],[5,17],[5,14],[3,14],[3,10],[7,10],[7,7],[4,7],[4,3],[6,3],[6,4],[6,3]]);
 await takeCaveCache('cave-entry-shelf','薬草');
 await walkCave([[4,3],[4,5],[10,5],[10,6],[10,5]]);
 await caveButton.click();
 assert.match(await cave.locator('#notice').textContent(),/白を沈めよ/);
 await walkCave([[12,5],[12,3],[18,3],[18,7],[20,7],[20,6]]);
 await page.screenshot({path:'artifacts/cave-first-floor.png'});
 await climbWithPad(2);
 await page.screenshot({path:'artifacts/cave-ascending-stair.png'});
 // Both walking onto the stair and pressing A at its foot work.
 await caveButton.click();
 await caveFloor(1);
 await walkCave([[20,6.25]]);
 await climbWithPad(2);
 await walkCave([[7,14],[20,14],[20,8],[24,8]]);
 await page.screenshot({path:'artifacts/cave-second-floor.png'});
 await climbWithPad(3);

 await page.evaluate(async()=>{
  const {readPlayer,savePlayer}=await import('./battle/rules.mjs');
  savePlayer({...readPlayer(),lv:5,hp:58});
 });
 await walkCave([[19,16],[19,14],[15,14],[15,11],[9,11],[9,12]]);
 await takeCaveCache('cave-guardian-alcove','おにぎり');
 await walkCave([[9,11],[11,11],[11,7]]);
 await page.screenshot({path:'artifacts/cave-deepest-floor.png'});
 await caveButton.click();
 await cave.locator('#dialogue').waitFor({state:'visible'});
 assert.equal(await cave.locator('#speaker').textContent(),'岩守の鬼');
 const revealed=await cave.locator('#dialogue').evaluate(panel=>{
  const next=panel.querySelector('#next');
  const line=panel.querySelector('#line');
  const lines=[];
  for(let i=0;i<3;i++){
   if(!next.classList.contains('hasNextLine')&&!next.classList.contains('hasLastLine'))next.click();
   lines.push(line.textContent);
   if(i<2)next.click();
  }
  return lines;
 });
 assert.match(revealed.join(' '),/槌.*潮待村.*受け止める覚悟/);
 const beforeGuardian=await cave.locator('#scene').evaluate(()=>window.KIKOKU_SAVE_SNAPSHOT());
 await cave.locator('#next').click();
 const battle=page.frameLocator('#game-scene');
 await battle.locator('#encounter[hidden]').waitFor({state:'attached'});
 assert.equal(await battle.locator('#enemy-label').textContent(),'岩守の鬼');
 const bossAct=async command=>{
  if(command==='bloom')await battle.locator('[data-command="magic"]').click();
  await battle.locator('[data-command="'+command+'"]').click();
  await page.waitForFunction(()=>{
   const doc=document.querySelector('#game-scene')?.contentDocument;
   return Boolean(doc?.querySelector('[data-command="attack"]:not(:disabled),[data-command="return"]'));
  });
 };
 await bossAct('bloom');
 assert.match(await battle.locator('#battle-message').textContent(),/大槌を高く掲げた/);
 await bossAct('guard');
 assert.match(await battle.locator('#battle-message').textContent(),/岩砕き/);
 await bossAct('bloom');
 await bossAct('bloom');
 assert.match(await battle.locator('#battle-message').textContent(),/岩砕きの槌/);
 const guardianSave=await page.evaluate(async()=>{
  const {readAutoGame}=await import('./save/save-game.mjs');
  return readAutoGame()?.location;
 });
 assert.deepEqual(guardianSave,beforeGuardian,'victory autosave must retain the encounter position');
 await battle.locator('[data-command="return"]').click();
 await page.waitForFunction(()=>document.querySelector('#game-scene')?.contentWindow
   ?.KIKOKU_SAVE_SNAPSHOT?.()?.position.floor===2);
 assert.equal((await player()).caveQuest.rockBreaker,true);
 assert.deepEqual(await cave.locator('#scene').evaluate(()=>window.KIKOKU_SAVE_SNAPSHOT()),beforeGuardian,
  'return must retain the encounter position and facing');
 await page.screenshot({path:'artifacts/cave-guardian-return.png'});

 await walkCave([[11,11],[15,11],[15,14],[19,14],[19,16],[18,16]]);
 await climbWithPad(2,'left');
 await walkCave([[20,8],[20,5],[17,5],[17,4],[15,4],[15,3],[9,3]]);
 // Enter the cache's facing direction after approaching from the east.
 await walkCave([[9,4],[9,3]]);
 await takeCaveCache('cave-upper-passage','団子');
 await walkCave([[11,3],[11,3.3],[11,3]]);
 await caveButton.click();
 assert.match(await cave.locator('#notice').textContent(),/白い石が沈んだ/);
 await walkCave([[6,3],[6,13],[12,13],[12,14]]);
 await caveButton.click();
 assert.match(await cave.locator('#notice').textContent(),/抜け道が開いた/);
 await walkCave([[8,14],[8,7],[15,7]]);
 // Turn north next to the newly revealed alcove without colliding with the cache.
 await walkCave([[15,6.55]]);
 await takeCaveCache('cave-sealed-passage','団子');
 await walkCave([[15,7],[8,7],[6,7],[6,14],[7,14],[7,16]]);

 await climbWithPad(1,'left');
 await walkCave([[20,7],[22,7],[22,11],[19,11],[19,11.2]]);
 const beforeDrop=await cave.locator('#scene').evaluate(()=>window.KIKOKU_SAVE_SNAPSHOT().position);
 await caveButton.click();
 assert.match(await cave.locator('#notice').textContent(),/岩段を飛び降りた/);
 const afterDrop=await cave.locator('#scene').evaluate(()=>window.KIKOKU_SAVE_SNAPSHOT().position);
 assert.equal(afterDrop.floor,beforeDrop.floor);
 assert.ok(afterDrop.y>beforeDrop.y+48*3);
 await caveButton.click();
 assert.deepEqual(await cave.locator('#scene').evaluate(()=>window.KIKOKU_SAVE_SNAPSHOT().position),afterDrop);
 await walkCave([[16,16],[16,17],[9,17],[9,19]]);
 assert.ok(caveEncounters>=1);
 await page.frames().find(frame=>frame.url().includes('/src/game/cave/')).evaluate(()=>{
  window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown'}));
 });
 await page.waitForFunction(()=>document.querySelector('#game-scene')?.contentWindow
   ?.KIKOKU_SAVE_SNAPSHOT?.()?.scene==='field');

 const unlock=await fieldCheckpoint(48,44,1,'unlock');
 await unlock.locator('#action-a').click();
 assert.match(await unlock.locator('#field-notice').textContent(),/橋を渡れる/);
 assert.equal(await unlock.evaluate(()=>window.YK_WORLD.mapData.occupiedTiles.has('48,43')),false);
 const reloaded=await fieldCheckpoint(48,44,1,'reloaded');
 await reloaded.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true})));
 await reloaded.waitForFunction(()=>Number(document.querySelector('#scene').dataset.y)<=43);
 assert.deepEqual((await player()).caveQuest,{rockBreaker:true,bridgeCleared:true});
 // Reopen the title and use the same replay control exposed to players.
 await page.goto(new URL('/',page.url()).href,{waitUntil:'domcontentloaded'});
 const openingBuild=await page.locator('.title-start').evaluate(link=>new URL(link.href).searchParams.get('build'));
 assert.ok(openingBuild);
 await page.locator('#title-continue:enabled').click();
 page.once('dialog',dialog=>dialog.accept());
 await page.locator('[data-guardian-rematch="auto"]').click();
 await caveFloor(3);
 assert.equal(new URL(page.url()).searchParams.get('build'),openingBuild);
 const resumedCave=page.frames().find(frame=>new URL(frame.url()).pathname.endsWith('/src/game/cave/'));
 assert.equal(new URL(resumedCave.url()).searchParams.get('build'),openingBuild);
 assert.deepEqual((await player()).caveQuest,{rockBreaker:false,bridgeCleared:false});
 await caveButton.click();
 await cave.locator('#dialogue:not([hidden])').waitFor();
 assert.equal(await cave.locator('#speaker').textContent(),'岩守の鬼');
 await page.evaluate(()=>{
  const key='kikokuno-hanamusubi-battle-player';
  const hero=JSON.parse(localStorage.getItem(key));
  hero.caveQuest={rockBreaker:true,bridgeCleared:true};
  localStorage.setItem(key,JSON.stringify(hero));
 });
 const forestApproach=await fieldCheckpoint(55,35,2,'kozuene');
 assert.deepEqual(await forestApproach.evaluate(()=>Array.from(
   {length:4},(_,i)=>window.YK_AREA_TRANSITIONS.contact(window.YK_WORLD,(55+i)*32+16,35*32+16))),
   [null,'kozuene','kozuene',null]);
 for(const direction of ['ArrowRight','ArrowDown']){
  const approach=direction==='ArrowRight'?forestApproach:await fieldCheckpoint(57,34,0,'kozuene-north');
  await approach.evaluate(key=>window.dispatchEvent(new KeyboardEvent('keydown',{key})),direction);
  await page.waitForFunction(()=>document.querySelector('#game-scene')?.contentWindow
    ?.KIKOKU_SAVE_SNAPSHOT?.()?.scene==='kozuene');
  assert.equal(await page.frameLocator('#game-scene').locator('#village-name').textContent(),'梢音村');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('kikokuno-hanamusubi-auto-save')).location.scene),'kozuene');
  const villageFrame=page.frames().find(frame=>new URL(frame.url()).pathname==='/src/game/kozuene/');
  await towardSouth(villageFrame,'keydown');
  await page.waitForFunction(()=>{
   const f=document.querySelector('#game-scene')?.contentWindow;
   if(f?.location.pathname!=='/src/field/'||!f.location.search.includes('from=kozuene'))return false;
   const position=f.KIKOKU_SAVE_SNAPSHOT?.()?.position;
   return position?.x===56*32+16&&position.y===35*32+16&&position.row===0&&
     f.YK_AREA_TRANSITIONS.contact(f.YK_WORLD,position.x,position.y)==='kozuene';
  });
  const returned=page.frames().find(frame=>new URL(frame.url()).searchParams.get('from')==='kozuene');
  if(direction==='ArrowRight'){
   const heroInFront=await returned.evaluate(()=>new Promise(resolve=>{
    const ctx=document.querySelector('#scene').getContext('2d');
    const draw=ctx.drawImage;
    let markerPainted=false;
    const timeout=setTimeout(()=>{
     delete ctx.drawImage;
     resolve(false);
    },2000);
    ctx.drawImage=function(image,...args){
     draw.call(this,image,...args);
     if(image.src?.includes('/assets/field/objects/village.png'))markerPainted=true;
     if(image.src?.includes('/assets/characters/hizuki/walk-sd-32.png')){
      clearTimeout(timeout);
      delete ctx.drawImage;
      resolve(markerPainted&&args[1]===0);
     }
    };
   }));
   assert.equal(heroInFront,true,'the front-facing hero is rendered over the village marker');
  }
  await returned.locator('#action-a').click();
  await returned.evaluate(()=>{
   for(const type of ['keydown','keyup'])
    window.dispatchEvent(new KeyboardEvent(type,{key:'ArrowRight'}));
  });
  await returned.waitForFunction(()=>document.querySelector('#scene').dataset.x==='57');
 }
 // Enter each tunnel mouth from a legal adjacent field tile, then cross
 // the actual cave and use the west exit after a normal battle.
 await page.evaluate(async()=>{
  const {readPlayer,savePlayer}=await import('./battle/rules.mjs');
  savePlayer({...readPlayer(),lv:40,hp:330});
 });
 const enterTunnel=async(place,cell)=>{
  const approach=await page.evaluate(({cell,place})=>{
   const field=document.querySelector('#game-scene').contentWindow;
   const world=field.YK_WORLD;
   const point=cell.map(n=>n*32+16);
   for(const [dx,dy,key] of [[0,1,'ArrowDown'],[-1,0,'ArrowLeft'],[1,0,'ArrowRight'],[0,-1,'ArrowUp']]){
    const from=[point[0]-dx*32,point[1]-dy*32];
    if(world.walkable(...from)&&world.canMove(...from,...point))
     return {x:cell[0]-dx,y:cell[1]-dy,key};
   }
   throw Error('No field approach to '+place);
  },{cell,place});
  const field=await fieldCheckpoint(approach.x,approach.y,0,place);
  await field.evaluate(key=>window.dispatchEvent(new KeyboardEvent('keydown',{key})),approach.key);
  await page.waitForFunction(place=>{
   const f=document.querySelector('#game-scene').contentWindow;
   return new URL(f.location.href).searchParams.get('from')===place&&
    f.KIKOKU_SAVE_SNAPSHOT?.()?.scene==='cave'&&f.document.querySelector('#load').hidden;
  },place);
  assert.equal(await cave.locator('main').getAttribute('aria-label'),'山越えの洞窟');
 };
 const exitTunnel=async(place,[x,y])=>{
  const frame=page.frames().find(f=>new URL(f.url()).pathname==='/src/game/cave/');
  await frame.evaluate(()=>window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown'})));
  await page.waitForFunction(({place,x,y})=>{
   const f=document.querySelector('#game-scene').contentWindow;
   const position=f.KIKOKU_SAVE_SNAPSHOT?.()?.position;
   return f.location.pathname==='/src/field/'&&new URL(f.location.href).searchParams.get('from')===place&&
    position?.x===x*32+16&&position.y===y*32+16&&position.row===0;
  },{place,x,y});
 };
 await enterTunnel('tunnel-east',[59,21]);
 await exitTunnel('tunnel-east',[59,21]);
 await enterTunnel('tunnel-east',[59,21]);
 const beforeTunnel=caveEncounters;
 const tunnelEnemy='晶殻ヤドカリ';
 const stairsTo=async(level)=>{
  await caveButton.click();
  await cave.locator('#scene[data-floor="'+level+'"]').waitFor();
 };
 await walkCave([[41,21],[35,21],[35,17]],tunnelEnemy);
 await stairsTo(5);
 await walkCave([[40,17],[40,13],[41,13],[41,12]],tunnelEnemy);
 await cave.locator('#scene').evaluate(()=>{
  dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}));
  dispatchEvent(new KeyboardEvent('keyup',{key:'ArrowRight'}));
 });
 await page.waitForFunction(()=>document.querySelector('#game-scene').contentWindow
  .KIKOKU_SAVE_SNAPSHOT().position.face===2);
 await caveButton.click();
 assert.match(await cave.locator('#notice').textContent(),/根は岩の裂け目/);
 await walkCave([[41,13],[40,13],[36,13],[36,9],[41,9],[41,4],[33,4],[33,7],[28,7],[28,10]],tunnelEnemy);
 await stairsTo(6);
 await walkCave([[31,18],[35,18],[35,15],[28,15],[28,12],[27,12],[27,10],[26,10]],tunnelEnemy);
 let panelRow=10;
 const stone=async(row,message)=>{
  // Approach the panel from the east to put the stone in front of the hero.
  await walkCave([[27,panelRow],[27,row],[26,row]],tunnelEnemy);
  panelRow=row;
  await caveButton.click();
  assert.match(await cave.locator('#notice').textContent(),message);
 };
 await stone(10,/初めから/);
 await stone(12,/水紋が響いた/);
 await stone(14,/根紋が響いた/);
 await stone(10,/岩戸が開いた/);
 const puzzlePosition=await cave.locator('#scene').evaluate(()=>window.KIKOKU_SAVE_SNAPSHOT().position);
 await snapshotAt('cave',puzzlePosition,'/src/game/cave/?qa=tunnel-puzzle-reload');
 await walkCave([[26,11],[23,11],[23,12],[21,12],[21,11],[17,11],[17,12],[16,12],[16,15],[9,15],[9,18],[13,18],[13,23]],tunnelEnemy);
 await stairsTo(5);
 await walkCave([[16,7],[11,7],[11,4],[3,4],[3,8],[8,8],[8,13],[5,13],[5,18],[10,18]],tunnelEnemy);
 await stairsTo(4);
 await walkCave([[10,22],[3,22],[3,25]],tunnelEnemy);
 assert.ok(caveEncounters>beforeTunnel,'the tunnel produced its own battle and restored the walk');
 await exitTunnel('tunnel-west',[46,14]);
 await page.screenshot({path:'artifacts/mountain-tunnel-west.png'});
 await enterTunnel('tunnel-west',[46,14]);
 await exitTunnel('tunnel-west',[46,14]);

 await page.goto(origin+'/previews/cave-prototype/?v=stairs-side-2#downstairs');
 await page.waitForFunction(()=>window.__ready&&window.__caveWalkTest.status.includes('下り階段付近'));
 const previewStair=await page.evaluate(()=>{
  const {player}=window.__caveWalkTest;
  const portal=META.portals.explore.find(p=>p.id==='stairs_down');
  return [player.x/T-portal.x,player.y/T-portal.y];
 });
 assert.deepEqual(previewStair,[-.5,.5]);
 await page.locator('#walkScreen').screenshot({path:'artifacts/cave-preview-downstairs.png'});
 assert.deepEqual(failures,[]);
 console.log('SHIOMACHI_FIELD_ROUNDTRIP '+JSON.stringify({before,found,purchasedGold:purchased.gold,equipped:equipped.equipment,
   returned:after,errors:failures}));
}finally{
 if(page)await page.close();
 if(browser)await browser.close();
 await new Promise(done=>server.close(done));
}
