// Original continuous pixel landscape painter. Coordinates are WORLD pixels.
// Static artwork is rasterized once; 2x2 world pixels are deliberate pixel
// clusters, not a scaled asset. No image generation, grids or repeated chips.
import {terrainAt,cascades,cliffToe,basinBank,basinSections,isWater,TERRAIN_STEP} from '../../../data/maps/waterfall/scene.mjs?v=canvas-landscape-4';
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
const moss=colors(['344132','414e38','52603d','667446','7b8952','919a5d']);
const grass=colors(['293f30','344b31','415b37','4e693d','607b45','75894f','8e9a5c']);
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
// Actual authored rock texture; sample at its native world-pixel scale.
 // Reflection is only used beyond the image's extent (no square tile grid).
 // Left and right cliffs use different offsets, with no runtime resizing.
function reflected(n,size){
 const k=((Math.floor(n)%(size*2))+size*2)%(size*2);
 return k<size?k:size*2-1-k;
}
function cliffMaterial(image){
 const c=surface(image.width,image.height),ctx=c.getContext('2d');
 ctx.drawImage(image,0,0);
 const {data,width,height}=ctx.getImageData(0,0,c.width,c.height);
 return (x,y,toe)=>{
  const sx=reflected(x<960?x+34:x-1216+179,width);
  const sy=reflected(y+61+(x<960?0:47),height);
  const i=(sy*width+sx)*4;
  // Thin contact shadow at the actual toe, rather than a fake stone strip.
  const wet=1-.18*clamp((y-toe+36)/36);
  return [Math.round(data[i]*wet),Math.round(data[i+1]*wet),Math.round(data[i+2]*wet)];
 };
}
// The same native world-space ground material covers all open land.
 // The image is a material, not a map: no object positions or collision
 // are imported from it. Only the authored water boundary controls dampness.
function groundMaterial(image,offsetX=0,offsetY=0){
 const c=surface(image.width,image.height),ctx=c.getContext('2d');
 ctx.drawImage(image,0,0);
 const {data,width,height}=ctx.getImageData(0,0,c.width,c.height);
 return (x,y)=>{
  const i=(reflected(y+offsetY,height)*width+reflected(x+offsetX,width))*4;
  return [data[i],data[i+1],data[i+2]];
 };
}
const shorelineSegments=[];
for(let i=1;i<basinSections.length;i++){
 const [y0,l0,r0]=basinSections[i-1], [y1,l1,r1]=basinSections[i];
 shorelineSegments.push([l0,y0,l1,y1],[r0,y0,r1,y1]);
}
const [lastY,lastL,lastR]=basinSections.at(-1);
shorelineSegments.push([lastL,lastY,lastR,lastY]);
function shoreDistance(x,y){
 if(y<350||y>1060||x<410||x>1510)return Infinity;
 let nearest=Infinity;
 for(const [ax,ay,bx,by] of shorelineSegments){
  const dx=bx-ax,dy=by-ay;
  const t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy));
  nearest=Math.min(nearest,(x-ax-t*dx)**2+(y-ay-t*dy)**2);
 }
 return Math.sqrt(nearest);
}
export function dampWeight(x,y){
 const near=shoreDistance(x,y);
 // Fade across an irregular 26–72px band around the actual shoreline.
 const edge=44+28*noise(x/65,y/57,26);
 return ease(clamp((edge-near)/(edge-8)));
}
export function groundColor(x,y,t,materials){
 if(t==='wood'){
  // Dense blocked forest undergrowth remains visibly distinct.
  const tuft=noise(x/9,y/8,72),leaf=noise(x/3,y/3,73);
  const mass=noise(x/22,y/17,74);
  if(tuft>.57&&leaf>.43)return pick(moss,.30+mass*.40+leaf*.19);
  return pick(grass,.025+mass*.20+tuft*.13);
 }
 const dry=materials.meadow(x,y),wet=dampWeight(x,y);
 if(wet===0)return dry;
 const bank=materials.bank(x,y);
 return dry.map((v,i)=>Math.round(lerp(v,bank[i],wet)));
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
 const q=TERRAIN_STEP,canvas=surface(width,height),sampleCliff=cliffMaterial(art.cliffTexture);
 const materials={meadow:groundMaterial(art.meadowTexture,119,83),bank:groundMaterial(art.bankTexture,73,291)};
 // Sample the same 8px occupancy cells as collision, and shade inside
 // each region with continuous world coordinates rather than square tiles.
 const toe=new Float32Array(width);for(let x=0;x<width;x++)toe[x]=cliffToe(x);
 return fillPixels(canvas,(x,py)=>{
  const y=py+originY;
  const t=y<0?'cliff':map.tiles[Math.floor(y/q)]?.[Math.floor(x/q)]??terrainAt(x,y);
  if(t==='cliff'||t==='plateau')return sampleCliff(x,y,toe[x]);
  if(isWater(t)||t==='upper-water')return basinColor(x,y,t);
  return groundColor(x,y,t,materials);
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
