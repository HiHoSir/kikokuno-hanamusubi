import {terrainAt,cascades,mirrorWaterPoint,cliffTop,cliffToe,isWater,TERRAIN_STEP} from '../../../data/maps/waterfall/scene.mjs?v=great-fall-4';
import {createTerrainChips} from './terrain-chips.mjs?v=great-fall-4';
function cropPattern(ctx,img,x,y,w,h){
 const tile=document.createElement('canvas');tile.width=w;tile.height=h;
 const c=tile.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(img,x,y,w,h,0,0,w,h);
 return ctx.createPattern(tile,'repeat');
}
const hash=(x,y)=>Math.abs((Math.imul(x+7,73856093)^Math.imul(y+13,19349663))|0);
export function paintWaterfallGround(ctx,map,art){
 const {width,height}=ctx.canvas,q=TERRAIN_STEP;
 const chips=map.chips=createTerrainChips();
 const patterns={grass:cropPattern(ctx,art.grass,0,0,32,32),soil:ctx.createPattern(art.soil,'repeat'),
 gravel:cropPattern(ctx,art.gravel,128,192,32,32)};
 const tile=(x,y)=>map.tiles[Math.floor(y/q)]?.[Math.floor(x/q)];
 for(let y=0;y<height;y+=q)for(let x=0;x<width;x+=q){
  const t=tile(x,y);
  if(t==='cliff'||t==='plateau'){
   // Base is rock. Actual connected rock modules are composed in the next pass.
   ctx.fillStyle=t==='plateau'?'#59674c':'#394148';ctx.fillRect(x,y,q,q);
  }else if(isWater(t)||t==='upper-water'){
   const k=t==='upper-water'?'mid':t,v=hash(x>>6,y>>6)%4;
   ctx.drawImage(chips.water[k][v],x%64,y%64,q,q,x,y,q,q);
   // A contiguous light shoreline band is defined by the SAME water mask.
   if(t!=='upper-water'){
    const dry=(dx,dy)=>!isWater(tile(x+dx,y+dy))&&tile(x+dx,y+dy)!=='cliff';
    ctx.fillStyle='#a1bfa2';
    if(dry(0,-q))ctx.fillRect(x,y,q,2);
    if(dry(q,0))ctx.fillRect(x+q-2,y,2,q);
    if(dry(0,q))ctx.fillRect(x,y+q-2,q,2);
    if(dry(-q,0))ctx.fillRect(x,y,2,q);
   }
  }else{
   ctx.fillStyle=patterns[t==='shore'?'gravel':t==='path'?'soil':'grass'];ctx.fillRect(x,y,q,q);
   if(t==='wood'){ctx.fillStyle='#23452f55';ctx.fillRect(x,y,q,q);}
   if(t==='shore'){
    const wet=(dx,dy)=>isWater(tile(x+dx,y+dy));
    ctx.fillStyle='#657a65';
    if(wet(0,-q))ctx.fillRect(x,y,q,2);
    if(wet(q,0))ctx.fillRect(x+q-2,y,2,q);
    if(wet(0,q))ctx.fillRect(x,y+q-2,q,2);
    if(wet(-q,0))ctx.fillRect(x,y,2,q);
   }
  }
 }
 // Vertical rock columns with matching cap, shaft and toe. Vary the
 // phase of shaft joints so no horizontal brick-like seams cross the cliff.
 for(let x=0;x<width;x+=64){
  const v=hash(x>>6,3)%4,top=cliffTop(x+32),toe=cliffToe(x+32);
  const [f]=cascades;
  if(x>=f.x&&x+64<=f.x+f.width)continue;
  const capY=top-22;
  ctx.drawImage(chips.rock.cap[v],x,capY);
  for(let y=capY+64;y<toe-48;){
   const h=Math.min(64,toe-48-y);
   ctx.drawImage(chips.rock.face[v],0,0,64,h,x,y,64,h);y+=h;
  }
  ctx.drawImage(chips.rock.toe[v],0,16,64,48,x,toe-48,64,48);
 }
}
function drawFall(ctx,map,f,time){
 const frame=Math.floor(time/120)%4,tiles=map.chips.flow[frame];
 // River ends at the same x range as the fall. The flow is assembled
 // out of native 32x64 chips, with a distinct lip and submerged foot.
 for(let x=f.x;x<f.x+f.width;x+=32){
  const kind=x===f.x?'left':x===f.x+f.width-32?'right':'core';
  const v=((x-f.x)/32)%4;
  for(let y=f.top;y<f.bottom;y+=64){
   const h=Math.min(64,f.bottom-y);ctx.drawImage(tiles[kind][v],0,0,32,h,x,y,32,h);
  }
  ctx.fillStyle='#d4eeea';ctx.fillRect(x,f.top,32,4);
  ctx.fillStyle='#f4faf2';ctx.fillRect(x+4,f.top+4,18,2);
 }
 // Dense irregular white breakers at the foot. Pixel-aligned, no blur.
 for(let i=0;i<Math.ceil(65*f.width/224);i++){
  const p=(time/720+i*.127)%1;
  const x=Math.floor((f.x-16+(i*47)%(f.width+32)+Math.sin(i*2)*12*p)/2)*2;
  const y=Math.floor((f.bottom-12+p*(16+(i%4)*10))/2)*2;
  if(!isWater(terrainAt(x,y)))continue;
  ctx.fillStyle=['#72b2c5','#a6d9dd','#e5f4ed','#f5faf2'][i%4];
  ctx.fillRect(x,y,6+(i%3)*4,2+(i%3)*2);
 }
}
export function drawWaterfallSurface(ctx,map,art,time){
 for(const f of cascades)drawFall(ctx,map,f,time);
 ctx.save();
 for(const {x,y,t} of map.water){
  if(hash(x>>5,y>>5)%5!==0)continue;
  const phase=(time/960+x*.011+y*.007)%1;
  const px=x+Math.floor(phase*12),py=y+12;
  if(!isWater(terrainAt(px+16,py)))continue;
  ctx.fillStyle=t==='deep'?'#9ac4d1':'#c0e4cf';
  ctx.globalAlpha=(.1+.23*Math.sin(phase*Math.PI))*(t==='deep'?.7:1);
  ctx.fillRect(px,py,10,2);ctx.fillRect(px+13,py,4,2);
 }
 const [x,y]=mirrorWaterPoint;
 ctx.globalAlpha=.38+.28*Math.sin(time/360);ctx.fillStyle='#d2f6fa';
 for(const [dx,dy] of [[-20,0],[-12,-4],[0,-6],[12,-4],[20,0],[-12,4],[0,6],[12,4]]){
  if(isWater(terrainAt(x+dx,y+dy)))ctx.fillRect(x+dx,y+dy,8,2);
 }
 ctx.globalAlpha=.7+.25*Math.sin(time/340);
 for(const [dx,dy] of [[-2,-17],[0,-19],[2,-17],[-6,-12],[6,-12],[0,-7]])ctx.fillRect(x+dx,y+dy,2,2);
 ctx.restore();
}
