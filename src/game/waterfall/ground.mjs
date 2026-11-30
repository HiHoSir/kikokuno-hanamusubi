import {terrainAt,cascades,mirrorPoint} from '../../../data/maps/waterfall/scene.mjs';
export function paintWaterfallGround(ctx,map,art){
 const {width,height}=ctx.canvas;
 const patterns=Object.fromEntries(['wall','soil','grass','gravel','deep','shallow'].map(k=>[k,ctx.createPattern(art[k],'repeat')]));
 for(let y=0;y<height;y+=32)for(let x=0;x<width;x+=32){
  const t=terrainAt(x+16,y+16);
  if(t==='cliff'){
   ctx.fillStyle=patterns.wall;ctx.fillRect(x,y,32,32);
   if(terrainAt(x+16,y+48)!=='cliff'){ctx.fillStyle='#152d2c66';ctx.fillRect(x,y+24,32,8);}
  }else if(t==='deep'||t==='shallow'){
   ctx.fillStyle=t==='deep'?'#245e69':'#518c86';ctx.fillRect(x,y,32,32);
   ctx.fillStyle=patterns[t];ctx.fillRect(x,y,32,32);
  }else{
   ctx.fillStyle=patterns[t==='shore'?'gravel':t==='path'?'soil':'grass'];ctx.fillRect(x,y,32,32);
   if(t==='wood'){ctx.fillStyle='#19372755';ctx.fillRect(x,y,32,32);}
  }
 }
}
export function drawWaterfallSurface(ctx,map,art,time){
 const f=Math.floor(time/180)%4;
 for(const [i,{x,y}] of cascades.entries())ctx.drawImage(art.falls,((f+i)%4)*128,0,128,128,x,y,128,128);
 ctx.save();ctx.fillStyle='#c0e4cf';
 for(const {x,y,t} of map.water){
  if((x/32*7+y/32*11)%7!==0)continue;
  const phase=(time/900+x*.011+y*.007)%1;
  ctx.globalAlpha=(.14+.22*Math.sin(phase*Math.PI))*(t==='deep'?.7:1);
  const px=x+Math.floor(phase*13),py=y+12;ctx.fillRect(px,py,10,2);ctx.fillRect(px+13,py,4,2);
 }
 const [x,y]=mirrorPoint;ctx.globalAlpha=.6+.25*Math.sin(time/340);ctx.fillStyle='#f5f3ba';
 for(const [dx,dy] of [[-2,-9],[0,-11],[2,-9],[-6,-4],[6,-4],[0,1]])ctx.fillRect(x+dx,y+dy,2,2);
 ctx.restore();
}
