import {terrainAt,cascades,mirrorWaterPoint,cliffToe,basinBank,isWater,TERRAIN_STEP,NORTH_CLIFF_Y} from '../../../data/maps/waterfall/scene.mjs?v=canvas-landscape-7';
import {createLandscape,createFallingWater,drawFallingWater,drawBasinMotion,createBasinClip,createImpactFrames} from './landscape-paint.mjs?v=canvas-landscape-10';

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
