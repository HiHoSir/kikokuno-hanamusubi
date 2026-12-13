import {fieldViewportDimensions} from './viewport.mjs';
import {createFieldTerrainRenderer} from './terrain-renderer.mjs?v=fox-field-stairs-1-shared-field-entrances-1-ff-area-1-fox-overlook';
import {fieldMarkerPlace} from './landmarks.mjs?v=1-mountain-tunnel-1-ff-area-1-waterfall-1-kyubi-1';
import {loadTerrainChips,placeShoreTrees} from './terrain-chips.mjs?v=authored-waterfall-1';
const {YK_WORLD: world, YK_LANDSCAPE: landscape, YK_AUTOTILE: autotile,
  YK_ELEVATION: elevation, YK_CAMERA: camera, YK_MOVEMENT: movement,
  YK_AREA_TRANSITIONS: transitions, YK_FIELD_ASSETS: assets} = window;

export {world};
export const contact = (x, y) => transitions.contact(world, x, y);

export function fieldExitPosition(placeId){
  const marker=world.mapData.decorations.find(object=>fieldMarkerPlace(object)===placeId);
  const cells=world.mapData.landmarkContactTiles[placeId]??marker?.contactTiles??[];
  for(const cell of cells){
    const [x,y]=cell.map(n=>(n+.5)*world.tileSize);
    if(world.walkable(x,y)&&contact(x,y)===placeId)return [x,y];
  }
  throw Error('通行可能なフィールドの出入口がありません: '+placeId);
}

export function placeArrival(placeId) {
  const place=world.places[placeId];
  if(!place)throw new Error('不明なフィールド地点: '+placeId);
  const queue = [place.point];
  const seen = new Set(queue.map(point => point.join(',')));
  for (const [x, y] of queue) {
    if (contact(x, y) !== placeId && world.walkable(x, y)) return [x, y];
    for (const [dx, dy] of [[0, 32], [32, 0], [-32, 0], [0, -32]]) {
      const next = [x + dx, y + dy];
      const key = next.join(',');
      if (!seen.has(key) && world.canMove(x, y, ...next)) {
        seen.add(key);
        queue.push(next);
      }
    }
  }
  throw new Error(placeId+'からフィールドに戻れるセルがありません');
}

export function villageArrival(){return placeArrival('village');}

let fieldArt;
export function loadFieldArt() {
  fieldArt??=initializeFieldArt();
  return fieldArt;
}

async function initializeFieldArt() {
  const hero=new Image();
  hero.src=assets.url(assets.hero);
  const [,terrain]=await Promise.all([
    hero.decode(),
    loadTerrainChips(),
    new Promise((resolve,reject)=>{
      function check(){
        const errors={...landscape.errors,...autotile.errors};
        if(Object.keys(errors).length)reject(new Error(JSON.stringify(errors)));
        else if(landscape.ready()&&autotile.ready())resolve();
      }
      landscape.load(check);
      autotile.load(check);
      check();
    }),
  ]);
  placeShoreTrees(world,terrain['coast-mask']);
  window.YK_FIELD_ELEVATION.refreshCollision(world.mapData);
  return {hero,terrain};
}

export function fieldStep(state, dx, dy, at) {
  const {x, y} = state;
  const tx = x + dx * world.tileSize, ty = y + dy * world.tileSize;
  if (!world.canMove(x, y, tx, ty)) return null;
  const next = movement.step('field', x, y, dx, dy, 1, world.size, (px, py) => !world.walkable(px, py));
  if (next.x === x && next.y === y) return null;
  const ladder = dy && elevation.ladderBetween(world.mapData, Math.floor(x / 32), Math.floor(y / 32),
    Math.floor(x / 32), Math.floor(next.y / 32));
  return {
    ...next,
    motion: {x, y, at, duration: ladder ? 400 : movement.duration('field')},
    ladder: ladder ? {from: elevation.height(world.mapData, x, y), to: elevation.height(world.mapData, next.x, next.y)} : null,
  };
}

// Draw the projected world into a true landscape canvas: wider devices reveal
// more world to the LEFT and RIGHT. No portrait square, CSS cover or crop bar.
// Logical height is the original field renderer's 544px; changing width only
// leaves the 32px world grid, camera zoom, pixel-density and Y-perspective intact.
export function createFieldRenderer(context,{hero,terrain},props=[]) {
  const [anchorX,anchorY]=assets.heroFootAnchorPx;
  const display=context.canvas;
  let pose={row:0,column:0};
  const renderer=createFieldTerrainRenderer(world.mapData,drawHero,terrain,
    {image:hero,anchor:assets.heroFootAnchorPx,frame:()=>pose},props);
  // Profiling is opt-in for reproducible browser QA; gameplay never pays
  // timing/allocation costs or displays a debug overlay.
  const profile=typeof location!=='undefined'&&new URLSearchParams(location.search).get('profile')==='1';
  const stats=profile?{frames:0,samples:[],totalMs:0,maxMs:0,viewport:[],lastAt:0}:null;
  if(profile){
    window.__FIELD_RENDER_PROFILE=stats;
    window.__FIELD_TERRAIN_RENDERER=renderer;
  }
  function drawHero(target,px,foot,projection) {
    const {row,column}=pose;
    const z=.56*projection;
    target.save();
    target.imageSmoothingEnabled=false;
    target.save();
    target.globalAlpha=.28;
    target.fillStyle='#101820';
    target.beginPath();
    target.ellipse(px,foot,20*z,6*z,0,0,Math.PI*2);
    target.fill();
    target.restore();
    target.drawImage(hero,column*32,row*32,32,32,
      px-anchorX*projection,foot-anchorY*projection,32*projection,32*projection);
    target.restore();
    display.dataset.fieldHeroFoot=String(Math.round(foot));
  }
  return function drawField(state,frameTime){
    const started=profile?performance.now():0;
    const box=display?.getBoundingClientRect?.()||{width:display?.width||640,height:display?.height||544};
    const dims=fieldViewportDimensions(box.width,box.height);
    if(display.width!==dims.width||display.height!==dims.height){
      display.width=dims.width;
      display.height=dims.height;
    }
    const {x,y}=camera.position(state,state.motion,frameTime);
    let height;
    if(state.ladder&&state.motion){
      const t=Math.max(0,Math.min(1,(frameTime-state.motion.at)/state.motion.duration));
      height=state.ladder.from+(state.ladder.to-state.ladder.from)*t;
    }
    pose=state;
    renderer.draw(context,{x,foot:y,height},frameTime,dims.width);
    display.dataset.fieldViewportWidth=String(dims.width);
    display.dataset.fieldViewportHeight=String(dims.height);
    // Deliberately no fieldCropTop: there is no source crop.
    delete display.dataset.fieldCropTop;
    if(profile){
      const elapsed=performance.now()-started;
      stats.frames++;
      stats.totalMs+=elapsed;
      stats.maxMs=Math.max(stats.maxMs,elapsed);
      stats.lastAt=frameTime;
      stats.viewport=[dims.width,dims.height];
      stats.samples.push(Math.round(elapsed*100)/100);
      if(stats.samples.length>240)stats.samples.shift();
    }
  };
}
