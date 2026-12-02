// Original continuous pixel landscape painter. Coordinates are WORLD pixels.
// Static artwork is rasterized once; 2x2 world pixels are deliberate pixel
// clusters, not a scaled asset. No image generation, grids or repeated chips.
import {quiltTexture} from './texture-quilt.mjs?v=canvas-landscape-7';
import {terrainAt,cascades,cliffToe,basinBank,basinSections,isWater,TERRAIN_STEP} from '../../../data/maps/waterfall/scene.mjs?v=canvas-landscape-7';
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
const water=colors(['102d45','153c56','1c5069','28677c','357e8b','479a9c','67b1a5','89c3ae','b9d5bd']);
const flow=colors(['245470','306d8b','408ba5','58a5b9','80c0ce','a8d7dc','d2e8e4','f1f6f8']);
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
// Generate native-size continuous material once from overlapping unflipped
// image crops. Terrain masks still own all visible edges. No rectangular
// seams, reflection or periodic texture coordinates at runtime.
function material(image,x0,y0,width,height,options){
 const c=surface(image.width,image.height),ctx=c.getContext('2d');
 ctx.drawImage(image,0,0);
 const source=ctx.getImageData(0,0,c.width,c.height).data;
 const q=quiltTexture(source,c.width,c.height,width,height,options);
 return (x,y)=>{
  const sx=clamp(Math.floor(x-x0),0,width-1),sy=clamp(Math.floor(y-y0),0,height-1);
  const i=(sy*q.width+sx)*4;
  return [q.data[i],q.data[i+1],q.data[i+2]];
 };
}
function cliffMaterial(image,width,originY){
 // Whole left and right faces, including the hidden part behind the fall.
 // Separate seeds avoid symmetric duplication across the cataract.
 const half=width/2,h=520-originY;
 const left=material(image,0,originY,half,h,{size:256,overlap:72,seed:421,candidates:24});
 const right=material(image,half,originY,half,h,{size:256,overlap:72,seed:812,candidates:24});
 return (x,y,toe)=>{
  const color=(x<half?left:right)(x,y);
  const wet=1-.18*clamp((y-toe+36)/36);
  return color.map(v=>Math.round(v*wet));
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
// Water depth follows the same shoreline as the land mask, but the
// surface color has directional reflected light and shallow caustics.
export function basinColor(x,y,t){
 const edge=shoreDistance(x,y);
 const depth=clamp(edge/178);
 const broad=noise(x/132,y/69,31),ripple=noise((x+noise(x/47,y/23,32)*18)/48,y/8,33);
 const shallow=1-ease(clamp(edge/86));
 const caustic=Math.abs(noise(x/23,y/12,34)-.54);
 const reflection=Math.exp(-(((x-960)/240)**2))*Math.exp(-Math.max(0,y-540)/160);
 let v=.70-depth*.53+(broad-.5)*.12+(ripple-.5)*.12+reflection*.075;
 if(t==='deep')v=clamp(v,.10,.39);else if(t==='mid')v=clamp(v,.30,.65);
 if(shallow>.10&&caustic<.042)v+=.12*shallow;
 if(edge<7)v=.76+noise(x/9,y/7,35)*.12;
 return pick(water,v);
}
export function createLandscape(width,height,originY,map,art){
 const q=TERRAIN_STEP,canvas=surface(width,height),sampleCliff=cliffMaterial(art.cliffTexture,width,originY);
 const materials={
  meadow:material(art.meadowTexture,0,400,width,height+originY-400,{size:144,overlap:48,seed:721,candidates:24}),
  bank:material(art.bankTexture,360,350,1200,720,{size:192,overlap:64,seed:982,candidates:24})
 };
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
// Full-height source, seamless in time. Long, branching ribbons are
// advected downward at the original speed, with no short repeating tile.
export function fallColor(x,y,w,h){
 y=((y%h)+h)%h;
 const phaseNoise=(xx,yy,seed,n)=>noise(xx,yy/h*n,seed,n);
 const edge=Math.min(x,w-x),bend=(phaseNoise(x/58,y,40,8)-.5)*17;
 const xx=x+bend;
 const broad=noise(xx/31,0,41);
 const ribbon=phaseNoise(xx/11,y,42,9);
 const filament=phaseNoise(xx/3.7,y,43,22);
 const churn=phaseNoise(xx/16,y,44,43);
 const core=ease(clamp(edge/62));
 const white=ease(clamp((ribbon-.53)/.32))*ease(clamp((filament-.29)/.48));
 let v=.23+broad*.22+ribbon*.26+filament*.14+(churn-.5)*.08+white*.24;
 v-=.20*(1-core);
 return pick(flow,v);
}
export function createFallingWater(f){
 const h=f.bottom-f.top,w=f.width,canvas=surface(w,h);
 return fillPixels(canvas,(x,y)=>fallColor(x,y,w,h));
}
// Contact is farther forward under the central torrents and recedes at
// the shoulders. All three water layers use the same world-space profile.
export function landingOffset(x,width){
 const u=clamp(x/width),bow=4*u*(1-u);
 return pixel(-30+46*bow+20*(noise(x/41,0,94)-.5)+12*(noise(x/13,0,95)-.5));
}
const fallMasks=new WeakMap();
function fallMask(f){
 if(fallMasks.has(f))return fallMasks.get(f);
 const path=new Path2D();
 path.moveTo(f.x,f.top);path.lineTo(f.x+f.width,f.top);
 for(let x=f.width-2;x>=0;x-=2){
  const y=f.bottom+landingOffset(x+1,f.width);
  path.lineTo(f.x+x+2,y);path.lineTo(f.x+x,y);
 }
 path.closePath();fallMasks.set(f,path);return path;
}
export function drawFallingWater(ctx,f,img,time,viewTop,viewBottom){
 const h=img.height,lo=Math.max(f.top,Math.floor(viewTop)),hi=Math.min(f.bottom+36,Math.ceil(viewBottom));
 if(hi<=lo)return;
 const offset=Math.floor(time*.16/2)*2;
 ctx.save();ctx.clip(fallMask(f));
 let y=lo;
 while(y<hi){
  const sy=((y-f.top-offset)%h+h)%h,len=Math.min(hi-y,h-sy);
  ctx.drawImage(img,0,sy,f.width,len,f.x,y,f.width,len);y+=len;
 }
 ctx.restore();
}
const pixel=n=>Math.round(n/2)*2;
// Discontinuous curved wave crests; the gaps move with the wave, not as
// random flashing pixels. Each visible segment is rasterized at 2px.
function waveArc(ctx,x,y,rx,ry,start,end,seed,color){
 ctx.fillStyle=color;
 const count=Math.ceil((end-start)*rx/3);
 for(let i=0;i<count;i++){
  const theta=start+(end-start)*i/count;
  if(noise(theta*4,seed,61)<.29)continue;
  const xx=pixel(x+Math.cos(theta)*rx),yy=pixel(y+Math.sin(theta)*ry);
  ctx.fillRect(xx,yy,4,2);
 }
}
// A continuous turbulent sheet at the foot of the waterfall. All motion
// belongs to a field of water, never to separate filled circles or sprites.
// x is relative to the left side of the falling water, y to its foot.
const foamPalette=[[75,145,165],[112,183,195],[165,214,216],[210,234,231],[240,248,244]];
const clear=[0,0,0,0];
export function impactPixel(x,y,w,phase){
 const t=((phase%1)+1)%1;
 if(y< -24||y>=92||x< -32||x>=w+32)return clear;
 const side=Math.min(x,w-x);
 const shoulder=ease(clamp((side+20)/65));
 const lateral=side+16+Math.max(0,y)*.28+6*(noise(x/11,t*4,90,4)-.5);
 if(lateral<=0)return clear;
 const edge=ease(clamp(lateral/32));
 const lip=5+shoulder*(4+10*noise(x/15,t*4,76,4));
 const reach=4+shoulder*(4+29*noise(x/27,t*4,77,4));
 const sx=(x-w/2)/(1+Math.max(0,y)*.0019)+w/2;
 const advection=y-t*96;
 const wide=noise(sx/19,advection/12,78,8);
 const fine=noise(sx/5,advection/6,79,16);
 const streak=noise((sx+5*Math.sin(y/13))/33,advection/4,80,24);
 if(y< -lip)return clear;
 if(y<=reach){
  // Continuous contact at y=0. Thin jagged highlights are part of this sheet.
  const fade=edge*(y<0?ease(clamp((y+lip)/5)):1);
  const white=.28+wide*.38+fine*.23+shoulder*.10+(y<5?.08:0);
  const color=pick(foamPalette,white);
  return [...color,Math.round(255*fade*(.32+.68*ease(clamp((reach-y)/Math.max(4,reach)))))];
 }
 if(y<0)return clear;
 // The sheet spreads and thins into open, elongated foam streaks.
 // White quickly becomes translucent pale blue; no closed solid blobs.
 const distance=Math.max(0,y-reach);
 const decay=clamp(1-distance/60);
 const margin=ease(clamp((lateral+1)/16));
 const coverage=streak*.70+wide*.19+fine*.11;
 const threshold=.34+(1-decay)*.45;
 if(coverage<threshold||decay<=0)return clear;
 const intensity=ease(clamp((coverage-threshold)/.19));
 const alpha=Math.round(180*decay*decay*intensity*edge*margin);
 if(alpha<12)return clear;
 const color=pick(foamPalette,.20+decay*.43+fine*.12);
 return [...color,alpha];
}
// Each burst emits a short fan. Successive parcels follow the same arc,
// so the base grows from the impact and the leading edge breaks into spray.
const sprayHeight=132;
function paintSpray(ctx,width,phase){
 for(let burst=0;burst<Math.ceil(width/23);burst++){
  const center=32+(burst+.15+.7*hash(burst,1,81))*23;
  const height=34+44*hash(burst,2,81);
  const direction=hash(burst,3,81)<.5?-1:1;
  const span=18+36*hash(burst,4,81);
  const age=(phase+hash(burst,5,81))%1;
  for(let jet=0;jet<7;jet++){
   const lift=height*(.50+.50*hash(burst,jet,82));
   const drift=direction*span*(.35+hash(burst,jet,83));
   const start=center+(jet-3)*2;
   for(let parcel=0;parcel<12;parcel++){
    const flight=(age-parcel*.015-jet*.008)/.62;
    if(flight<0||flight>=1)continue;
    const x=pixel(start+drift*flight);
    const y=pixel(sprayHeight+landingOffset(start-32,width)+4-4*lift*flight*(1-flight));
    const size=parcel<3?2:4;
    ctx.fillStyle=parcel<3?'#ecf7f4':jet%3===0?'#92cbd2':'#cae7e6';
    ctx.fillRect(x,y,size,size+(flight<.22?4:0));
   }
  }
 }
}
// Pre-render native 2px clusters into a compact animation cache once.
export function createImpactFrames(f){
 const width=f.width+64,height=sprayHeight+128,frames=[];
 for(let k=0;k<16;k++){
  const c=surface(width,height),ctx=c.getContext('2d'),im=ctx.createImageData(width,height),d=im.data;
  for(let x=0;x<width;x+=2){
   const landing=sprayHeight+landingOffset(x+1-32,f.width);
   for(let y=landing-24;y<landing+92;y+=2){
    const rgba=impactPixel(x+1-32,y+1-landing,f.width,k/16);
    for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++)d.set(rgba,((y+dy)*width+x+dx)*4);
   }
  }
  ctx.putImageData(im,0,0);paintSpray(ctx,f.width,k/16);frames.push(c);
 }
 return frames;
}
function drawImpact(ctx,f,time,clip,frames){
 const image=frames[Math.floor(time/54)%frames.length],x=f.x-32,y=f.bottom-sprayHeight;
 // Airborne spray can cross the sides of the curtain. The lower
 // wash stays within the basin.
 const split=sprayHeight-48;
 ctx.drawImage(image,0,0,image.width,split,x,y,image.width,split);
 ctx.save();ctx.clip(clip);
 ctx.drawImage(image,0,split,image.width,image.height-split,x,y+split,image.width,image.height-split);ctx.restore();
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
export function drawBasinMotion(ctx,f,time,clip,impact){
 ctx.save();ctx.clip(clip);
 const tick=Math.floor(time/42)*42;
 // Launch short crests along the actual contact line. Each keeps its
 // gaps as it travels, spreads out and loses its white leading edge.
 for(let i=0;i<24;i++){
  const u=(i+hash(i,1,107))/24;
  const duration=2000+hash(i,2,107)*1400;
  const age=(tick/duration+hash(i,3,107))%1;
  const travel=age*(1.6-.6*age);
  const launch=u*f.width;
  const x=f.x+launch+(u-.5)*155*travel;
  const y=f.bottom+landingOffset(launch,f.width)+8+(84+hash(i,4,107)*104)*travel;
  const radius=12+(18+hash(i,5,107)*35)*travel;
  const bend=(u-.5)*10;
  ctx.globalAlpha=.64*ease(clamp(age/.12))*(1-age)**1.3;
  ctx.fillStyle=age<.4?'#c4e4e1':'#a0d0d0';
  for(let dx=-radius;dx<=radius;dx+=4){
   const part=dx/radius;
   if(noise(part*3,i,108)<.31+age*.17)continue;
   const depth=(1-part*part)*(3+7*travel)-bend*part;
   const chop=(noise(part*4,i,109)-.5)*5;
   ctx.fillRect(pixel(x+dx),pixel(y+depth+chop),4,2);
  }
 }
 // Small local ripples across the pool, with gentler motion near the shore.
 for(let i=0;i<30;i++){
  const x=555+hash(i,1,58)*810,y=575+hash(i,2,58)*380;
  if(!isWater(terrainAt(x,y)))continue;
  const phase=(tick/2600+hash(i,3,58))%1;
  const rx=9+hash(i,4,58)*25+phase*10;
  const strength=.15+.14*clamp(shoreDistance(x,y)/80);
  ctx.globalAlpha=strength*Math.sin(phase*Math.PI);
  waveArc(ctx,x,y,rx,2+phase*4,.15,Math.PI-.15,i+17,'#c0e1dc');
 }
 ctx.restore();
 // Foam is drawn last, continuous with the waterfall and pool.
 drawImpact(ctx,f,time,clip,impact);

}
