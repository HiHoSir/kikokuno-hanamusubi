// Original continuous pixel landscape painter. Coordinates are WORLD pixels.
// Static artwork is rasterized once; 2x2 world pixels are deliberate pixel
// clusters, not a scaled asset. No image generation, grids or repeated chips.
import {terrainAt,cascades,cliffToe,basinBank,isWater,TERRAIN_STEP} from '../../../data/maps/waterfall/scene.mjs?v=canvas-landscape-2';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
function hash(x,y,s=0){
 let n=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(s+19,1274126177);
 n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;
}
function noise(x,y,s=0,periodY=0){
 const i=Math.floor(x),j=Math.floor(y),u=ease(x-i),v=ease(y-j);
 const yy=k=>periodY?((k%periodY)+periodY)%periodY:k;
 return lerp(lerp(hash(i,yy(j),s),hash(i+1,yy(j),s),u),lerp(hash(i,yy(j+1),s),hash(i+1,yy(j+1),s),u),v);
}
const colors=a=>a.map(h=>[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]);
const rock=colors(['232b32','303941','42494a','50594f','62695c','747b6a','8e917b','a5a68c','c0bda1']);
const moss=colors(['344132','414e38','52603d','667446','7b8952','919a5d']);
const grass=colors(['293f30','344b31','415b37','4e693d','607b45','75894f','8e9a5c']);
const shore=colors(['595b50','706f5c','87816a','9c9077','b3a386','c8b99b','d5c7a9']);
const water=colors(['173d52','204d64','2a6074','377d86','48938f','68aa9c','8fc2ae','bed6b6']);
const flow=colors(['26647f','317f9b','4497ad','65adbf','8dc8d2','b2dfe1','d4eee9','f2f7ec']);
const pick=(palette,v)=>palette[Math.floor(clamp(v,0,.999999)*palette.length)];
function surface(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
function fillPixels(canvas,fn){
 const ctx=canvas.getContext('2d'),im=ctx.createImageData(canvas.width,canvas.height),d=im.data,w=canvas.width,h=canvas.height;
 for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
  const c=fn(x+1,y+1);
  for(let dy=0;dy<2&&y+dy<h;dy++)for(let dx=0;dx<2&&x+dx<w;dx++){
   const i=((y+dy)*w+x+dx)*4;d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255;
  }
 }
 ctx.putImageData(im,0,0);return canvas;
}
// Broad irregular rock masses with fracture lines, lit sloping faces,
// shadowed sides and fine clusters. Warped Voronoi field spans the WHOLE cliff.
function rockColor(x,y,toe){
 const wx=x+44*(noise(x/105,y/143,3)-.5)+20*(noise(x/37,y/71,4)-.5);
 const wy=y+50*(noise(x/101,y/119,5)-.5);
 const gx=wx/91,gy=wy/142,i=Math.floor(gx),j=Math.floor(gy);
 let d1=Infinity,d2=Infinity,bx=0,by=0,shade=0;
 for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
  const px=a+.15+.7*hash(a,b,6),py=b+.15+.7*hash(a,b,7);
  const dx=gx-px,dy=gy-py,d=dx*dx+dy*dy;
  if(d<d1){d2=d1;d1=d;bx=dx;by=dy;shade=hash(a,b,8);}
  else if(d<d2)d2=d;
 }
 const seam=Math.sqrt(d2)-Math.sqrt(d1),detail=noise(x/10,y/15,9),grain=noise(x/3,y/4,10);
 const ridge=noise(x/31,y/58,11),strata=noise((x+y*.28)/73,y/29,12);
 const wet=clamp((y-toe+122)/122);
 let v=.43+shade*.23-bx*.29-by*.23+(ridge-.5)*.25+(strata-.5)*.16+(detail-.5)*.16+(grain-.5)*.075-wet*.20;
 if(seam<.048)v-=.30;
 else if(seam<.10&&bx<.18)v+=.16;
 const fracture=noise((x+y*.19)/16,y/90,13);
 if(fracture>.79&&seam>.07)v-=.18;
 const mossField=noise(x/42,y/66,14)*.65+noise(x/12,y/19,15)*.35;
 if(mossField>.66&&v>.32&&seam>.09)return pick(moss,.26+v*.57+(grain-.5)*.16);
 return pick(rock,v);
}
// Navigation routes do not prescribe painted roads. Meadow and path share
// the same material; damp gravel appears only near the existing waterline.
export function groundColor(x,y,t){
 const a=noise(x/70,y/62,20),b=noise(x/14,y/11,21),c=noise(x/4,y/3,22);
 const detail=.54*a+.31*b+.15*c;
 const bank=basinBank(y);
 const edge=bank?Math.min(Math.abs(x-bank[0]),Math.abs(x-bank[1])):Infinity;
 const near=Math.min(edge,Math.hypot(x-960,y-968));
 const damp=clamp(1-near/(38+24*a));
 const patch=noise(x/53,y/43,26)*.7+noise(x/17,y/19,27)*.3;
 if(t==='shore'&&damp>.06&&patch+damp*.64>.65){
  const v=.48+(a-.5)*.33+(b-.5)*.32+(c-.5)*.20-damp*.16;
  const peb=noise(x/9,y/5,23);
  if(peb>.76&&b>.51)return pick(shore,.40+(c-.5)*.4);
  if(peb>.69&&peb<.73&&b>.58)return pick(shore,.24);
  return pick(shore,v);
 }
 const v=(t==='wood'?.22:.42)+(detail-.38)*.65;
 if(b>.73&&c>.54)return pick(moss,.46+detail*.32);
 return pick(grass,v);
}
function basinColor(x,y,t){
 const bank=basinBank(y);
 const e=bank?Math.min(x-bank[0],bank[1]-x,968-y):0;
 const depth=clamp(e/160);
 const ripple=noise((x+noise(x/43,y/22,31)*17)/47,y/9,32);
 const caustic=noise(x/29,y/13,33);
 let v=.74-depth*.60+(ripple-.5)*.10+(caustic-.5)*.065;
 if(t==='deep')v=Math.min(v,.36);else if(t==='mid')v=clamp(v,.30,.62);
 if(e<6)v=.76+noise(x/8,y/5,34)*.13;
 return pick(water,v);
}
export function createLandscape(width,height,originY,map,art){
 const q=TERRAIN_STEP,canvas=surface(width,height);
 // Sample the same 8px occupancy cells as collision, and shade inside
 // each region with continuous world coordinates rather than square tiles.
 const toe=new Float32Array(width);for(let x=0;x<width;x++)toe[x]=cliffToe(x);
 return fillPixels(canvas,(x,py)=>{
  const y=py+originY;
  const t=y<0?'cliff':map.tiles[Math.floor(y/q)]?.[Math.floor(x/q)]??terrainAt(x,y);
  if(t==='cliff'||t==='plateau')return rockColor(x,y,toe[x]);
  if(isWater(t)||t==='upper-water')return basinColor(x,y,t);
  return groundColor(x,y,t);
 });
}
// A full-width, full-height waterfall texture with periodic Y noise.
// The period is the entire height (not a small repeat chip). Animate by
// translating the actual water pixels downwards; no changing rock edges.
export function createFallingWater(f){
 const h=f.bottom-f.top,w=f.width,canvas=surface(w,h);
 const phaseNoise=(x,y,s,n)=>noise(x,y/h*n,s,n);
 return fillPixels(canvas,(x,y)=>{
  const edge=Math.min(x,w-x),bend=(phaseNoise(x/46,y,40,9)-.5)*15;
  const broad=noise((x+bend)/27,0,41);
  const ribbon=phaseNoise((x+bend)/7,y,42,14);
  const filament=phaseNoise((x+bend)/2.5,y,43,29);
  const churn=phaseNoise(x/14,y,44,51);
  let v=.29+broad*.34+(ribbon-.5)*.43+(filament-.5)*.27+(churn-.5)*.13;
  if(ribbon>.75&&filament>.51)v+=.23;
  if(edge<18)v-=.18*(1-edge/18);
  return pick(flow,v);
 });
}
export function drawFallingWater(ctx,f,img,time,viewTop,viewBottom){
 const h=img.height,lo=Math.max(f.top,Math.floor(viewTop)),hi=Math.min(f.bottom,Math.ceil(viewBottom));
 if(hi<=lo)return;
 const offset=Math.floor(time*.16/2)*2;
 let y=lo;
 while(y<hi){
  const sy=((y-f.top-offset)%h+h)%h,len=Math.min(hi-y,h-sy);
  ctx.drawImage(img,0,sy,f.width,len,f.x,y,f.width,len);y+=len;
 }
}
function pixelBand(ctx,x0,x1,y,width,thick,seed,color){
 ctx.fillStyle=color;
 for(let x=x0;x<x1;x+=2){
  const u=(x-x0)/Math.max(1,x1-x0),v=Math.sin(Math.PI*u);
  const yy=Math.round((y+noise(x/19,seed,50)*width+Math.sin(x*.047+seed)*width*.3)/2)*2;
  const hh=Math.max(2,Math.round(thick*v/2)*2);
  ctx.fillRect(Math.round(x/2)*2,yy,2,hh);
 }
}
export function createBasinClip(){
 const clip=new Path2D();
 // Build exact occupancy once, combining contiguous cells per row.
 for(let y=400;y<968;y+=8){
  const b=basinBank(y+4);if(!b)continue;
  let run=null;
  const lo=Math.floor(b[0]/8)*8,hi=Math.ceil(b[1]/8)*8;
  for(let x=lo;x<=hi;x+=8){
   const wet=x<hi&&isWater(terrainAt(x+4,y+4));
   if(wet&&run===null)run=x;
   if(!wet&&run!==null){clip.rect(run,y,x-run,8);run=null;}
  }
 }
 return clip;
}
export function drawBasinMotion(ctx,f,time,clip){
 ctx.save();
 const tick=Math.floor(time/85),p=tick*.12;
 ctx.clip(clip);
 for(let k=0;k<3;k++){
  const ph=(p*.29+k/3)%1,y=f.bottom+ph*(30+k*12),spread=ph*30;
  pixelBand(ctx,f.x-12-spread,f.x+f.width+12+spread,y,9+k*4,17*(1-ph)+4,k+ph*.2,['#c1e4de','#8dc9d1','#65a9bf'][k]);
 }
 for(let i=0;i<32;i++){
  const phase=(p*.19+hash(i,1,55))%1,x=f.x-12+hash(i,2,55)*(f.width+24);
  const y=f.bottom+phase*68,span=10+hash(i,3,55)*34;
  ctx.globalAlpha=(1-phase)*.85;
  pixelBand(ctx,x-span/2,x+span/2,y,4,8*(1-phase)+2,i+phase*.4,i%3===0?'#f1f6e9':'#b9e0df');
 }
 // Curved wavelets disperse along the pool; highlights stay horizontal.
 for(let i=0;i<45;i++){
  const x=560+hash(i,1,58)*800,y=595+hash(i,2,58)*350;
  const phase=(p*.09+hash(i,3,58))%1;
  const len=14+hash(i,4,58)*38;
  if(!isWater(terrainAt(x,y)))continue;
  ctx.globalAlpha=.10+.22*Math.sin(phase*Math.PI);
  pixelBand(ctx,x+phase*6,x+phase*6+len,y,2,2,i,'#b5d9d6');
 }
 ctx.restore();
}
