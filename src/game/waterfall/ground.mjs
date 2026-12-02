import {terrainAt,cascades,mirrorWaterPoint,cliffToe,basinBank,isWater,walkableTerrain,TERRAIN_STEP,NORTH_CLIFF_Y} from '../../../data/maps/waterfall/scene.mjs?v=canvas-landscape-7';
import {createLandscape,createFallingWater,drawFallingWater,drawBasinMotion,createBasinClip,createImpactFrames} from './landscape-paint.mjs?v=canvas-landscape-9';

// Low ground cover is painted once, underneath the actor and tree layers.
function paintGroundCover(ctx,map,art){
 // Match the foliage to the olive and ochre palette of the native meadow.
 const foliage={};
 for(const key of ['tuft','shrub','flowers']){
  const image=art[key],canvas=document.createElement('canvas');
  canvas.width=image.width;canvas.height=image.height;
  const brush=canvas.getContext('2d');brush.drawImage(image,0,0);
  const pixels=brush.getImageData(0,0,canvas.width,canvas.height),d=pixels.data;
  for(let i=0;i<d.length;i+=4){
   const r=d[i],g=d[i+1],b=d[i+2];
   if(g<=b+12||g<r)continue;
   const light=(r*.25+g*.65+b*.10)/255;
   d[i]=29+light*151;d[i+1]=36+light*140;d[i+2]=23+light*65;
  }
  brush.putImageData(pixels,0,0);foliage[key]=canvas;
 }
 const patches=[
  // Southern clearing, with an opening at the field entrance.
  [839,1444,49,26,'shrub'],[1054,1410,58,33,'tuft'],
  [794,1318,87,34,'tuft'],[1172,1284,82,38,'shrub'],[946,1194,59,22,'tuft'],
  // Darker foliage along the western grove and the western bank.
  [452,569,58,28,'shrub'],[368,747,76,36,'shrub'],[544,888,59,30,'tuft'],
  [653,1038,81,27,'shrub'],[504,1162,72,33,'tuft'],
  // Pale wildflowers occupy small clearings east of the water mirror.
  [1318,911,62,33,'flowers'],[1482,731,65,28,'tuft'],[1396,559,55,29,'shrub'],
  [1155,998,44,21,'flowers'],[1269,1104,74,32,'tuft'],[881,1043,43,17,'flowers']
 ];
 let seed=718;
 const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
 const stamps=[];
 for(const [cx,cy,rx,ry,species] of patches){
  for(let i=0;i<Math.ceil(rx/6);i++){
   const angle=random()*Math.PI*2,r=Math.sqrt(random());
   const x=Math.round(cx+rx*r*Math.cos(angle)),y=Math.round(cy+ry*r*Math.sin(angle));
   const sprite=i%3===0?'tuft':species,bitmap=foliage[sprite];
   const left=x-Math.floor(bitmap.width/2),top=y-bitmap.height;
   const onLand=(px,py)=>walkableTerrain(map.tiles[Math.floor(py/TERRAIN_STEP)]?.[Math.floor(px/TERRAIN_STEP)]);
   if(onLand(left,top)&&onLand(left+bitmap.width-1,top)&&onLand(left,y)&&onLand(left+bitmap.width-1,y))
    stamps.push({bitmap,left,top,y});
  }
 }
 stamps.sort((a,b)=>a.y-b.y);
 for(const {bitmap,left,top} of stamps)ctx.drawImage(bitmap,left,top);
}
// Static terrain is one continuous world-space Canvas. Collision remains
// owned by scene.mjs. No repeated rectangular cliff or waterfall chips.
export function paintWaterfallGround(ctx,map,art){
 const {width,height}=ctx.canvas;
 const landscape=createLandscape(width,height-NORTH_CLIFF_Y,NORTH_CLIFF_Y,map,art);
 map.landscape=landscape;
 map.flow=cascades.map(createFallingWater);
 map.basinClip=createBasinClip();
 map.impact=createImpactFrames(cascades[0]);
 ctx.drawImage(landscape,0,-NORTH_CLIFF_Y,width,height,0,0,width,height);
 paintGroundCover(ctx,map,art);
}
export function drawWaterfallSurface(ctx,map,art,time){
 const transform=ctx.getTransform(),viewTop=-transform.f/transform.d;
 const viewBottom=viewTop+ctx.canvas.height/transform.d;
 if(viewTop<0){
  const top=Math.max(NORTH_CLIFF_Y,Math.floor(viewTop));
  ctx.drawImage(map.landscape,0,top-NORTH_CLIFF_Y,map.landscape.width,-top,0,top,map.landscape.width,-top);
 }
 for(let i=0;i<cascades.length;i++)drawFallingWater(ctx,cascades[i],map.flow[i],time,viewTop,viewBottom);
 drawBasinMotion(ctx,cascades[0],time,map.basinClip,map.impact);
 const [x,y]=mirrorWaterPoint;
 ctx.save();
 ctx.globalAlpha=.45+.22*Math.sin(time/360);ctx.fillStyle='#d2f6fa';
 for(const [dx,dy] of [[-20,0],[-12,-4],[0,-6],[12,-4],[20,0],[-12,4],[0,6],[12,4]]){
  if(isWater(terrainAt(x+dx,y+dy)))ctx.fillRect(x+dx,y+dy,8,2);
 }
 ctx.globalAlpha=.8;
 for(const [dx,dy] of [[-2,-17],[0,-19],[2,-17],[-6,-12],[6,-12],[0,-7]])ctx.fillRect(x+dx,y+dy,2,2);
 ctx.restore();
}
