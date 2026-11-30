import {terrainAt,cascades,mirrorWaterPoint,cliffTop,cliffToe,isWater,TERRAIN_STEP} from '../../../data/maps/waterfall/scene.mjs?v=terrain-2';
function cropPattern(ctx,img,x,y,w,h){
 const tile=document.createElement('canvas');tile.width=w;tile.height=h;
 const c=tile.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(img,x,y,w,h,0,0,w,h);
 return ctx.createPattern(tile,'repeat');
}
export function paintWaterfallGround(ctx,map,art){
 const {width,height}=ctx.canvas,q=TERRAIN_STEP;
 const patterns={
  grass:cropPattern(ctx,art.grass,0,0,32,32),
  soil:ctx.createPattern(art.soil,'repeat'),
  // Gravel is an edge atlas, not a full repeating texture. Use interior chip only.
  gravel:cropPattern(ctx,art.gravel,128,192,32,32),
  wall:cropPattern(ctx,art.cliff,32,32,64,64),
  deep:ctx.createPattern(art.deep,'repeat'),mid:ctx.createPattern(art.mid,'repeat'),
  shallow:ctx.createPattern(art.shallow,'repeat')
 };
 const tile=(x,y)=>map.tiles[Math.floor(y/q)]?.[Math.floor(x/q)];
 for(let y=0;y<height;y+=q)for(let x=0;x<width;x+=q){
  const t=tile(x,y);
  if(t==='cliff'){
   ctx.fillStyle=patterns.wall;ctx.fillRect(x,y,q,q);
   const toe=cliffToe(x+q/2),top=cliffTop(x+q/2);
   // Distinct cliff crown, face, and foot shadow. The rock texture remains native.
   const depth=y-top;
   ctx.fillStyle=depth<16?'#657f37aa':depth<32?'#7d9a4d55':
     toe-y<16?'#182b2fc0':toe-y<40?'#25333366':
     (Math.floor((x+16*Math.sin(y*.02))/72)%3===0?'#222b2655':'#a58a4920');
   ctx.fillRect(x,y,q,q);
   if(depth>=16&&depth<24){ctx.fillStyle='#c1b27355';ctx.fillRect(x,y,q,2);}
  }else if(isWater(t)||t==='upper-water'){
   ctx.fillStyle=t==='deep'?'#193854':t==='mid'?'#32687e':'#518c86';ctx.fillRect(x,y,q,q);
   ctx.fillStyle=patterns[t==='upper-water'?'mid':t];ctx.fillRect(x,y,q,q);
   // Paint depth seams using neighboring cells, not a separate square overlay.
   if(t!=='upper-water'&&[[q,0],[-q,0],[0,q],[0,-q]].some(([dx,dy])=>!isWater(tile(x+dx,y+dy)))){
    ctx.fillStyle='#c0d6b23b';ctx.fillRect(x,y,q,q);
   }
  }else{
   ctx.fillStyle=patterns[t==='shore'?'gravel':t==='path'?'soil':'grass'];ctx.fillRect(x,y,q,q);
   if(t==='wood'||t==='plateau'){ctx.fillStyle='#23452f55';ctx.fillRect(x,y,q,q);}
   if(t==='shore'&&[[q,0],[-q,0],[0,q],[0,-q]].some(([dx,dy])=>isWater(tile(x+dx,y+dy)))){
    ctx.fillStyle='#526b53a0';ctx.fillRect(x,y,q,q);
   }
  }
 }
 // Native rock bank clusters add relief on top of the cliff face. Draw only
 // on the blocked face so silhouettes cannot obscure a traversable route.
 for(let x=40;x<width;x+=112){
  const y=Math.round(cliffToe(x))-22;
  ctx.save();ctx.beginPath();ctx.rect(x-48,y-72,96,64);ctx.clip();
  ctx.drawImage(art.rockAtlas,0,160,96,64,x-48,y-72,96,64);
  ctx.restore();
 }
}
function drawFall(ctx,art,f,time,i){
 const frame=(Math.floor(time/180)+i)%4*128;
 // Preserve original pixel density; use top, repeatable shaft and splash rows.
 ctx.drawImage(art.falls,frame,0,128,28,f.x,f.top,128,28);
 for(let y=f.top+28;y<f.bottom-24;){
  const h=Math.min(72,f.bottom-24-y);
  ctx.drawImage(art.falls,frame,28,128,h,f.x,y,128,h);y+=h;
 }
 ctx.drawImage(art.falls,frame,100,128,28,f.x,f.bottom-24,128,28);
}
export function drawWaterfallSurface(ctx,map,art,time){
 for(const [i,f] of cascades.entries())drawFall(ctx,art,f,time,i);
 ctx.save();
 for(const {x,y,t} of map.water){
  if((x/32*7+y/32*11)%5!==0)continue;
  const phase=(time/960+x*.011+y*.007)%1;
  const px=x+Math.floor(phase*12),py=y+12;
  if(!isWater(terrainAt(px+16,py)))continue;
  ctx.fillStyle=t==='deep'?'#9ac4d1':'#c0e4cf';
  ctx.globalAlpha=(.1+.23*Math.sin(phase*Math.PI))*(t==='deep'?.7:1);
  ctx.fillRect(px,py,10,2);ctx.fillRect(px+13,py,4,2);
 }
 // Pixel-stepped foam spreads from the three toes, clipped to water.
 ctx.fillStyle='#d6f4e6';
 for(const f of cascades)for(let i=0;i<32;i++){
  const phase=(time/820+i*.127)%1;
  const x=Math.round(f.x+64+Math.sin(i*2.4)*(28+phase*65));
  const y=Math.round(f.bottom+phase*(24+(i%4)*9));
  if(!isWater(terrainAt(x,y)))continue;
  ctx.globalAlpha=.5*(1-phase);ctx.fillRect(x,y,4+(i%3)*3,2);
 }
 // The event location on land is unchanged; only the glow moves into water.
 const [x,y]=mirrorWaterPoint;
 ctx.globalAlpha=.38+.28*Math.sin(time/360);ctx.fillStyle='#d2f6fa';
 for(const [dx,dy] of [[-20,0],[-12,-4],[0,-6],[12,-4],[20,0],[-12,4],[0,6],[12,4]]){
  if(isWater(terrainAt(x+dx,y+dy)))ctx.fillRect(x+dx,y+dy,8,2);
 }
 ctx.globalAlpha=.7+.25*Math.sin(time/340);
 for(const [dx,dy] of [[-2,-17],[0,-19],[2,-17],[-6,-12],[6,-12],[0,-7]])ctx.fillRect(x+dx,y+dy,2,2);
 ctx.restore();
}
