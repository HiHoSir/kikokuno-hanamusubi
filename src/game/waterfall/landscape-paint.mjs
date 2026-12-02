// Original continuous pixel landscape painter. Coordinates are WORLD pixels.
// Static artwork is rasterized once; 2x2 world pixels are deliberate pixel
// clusters, not a scaled asset. No image generation, grids or repeated chips.
import {quiltTexture} from './texture-quilt.mjs?v=canvas-landscape-6';
import {terrainAt,cascades,cliffToe,basinBank,basinSections,isWater,TERRAIN_STEP} from '../../../data/maps/waterfall/scene.mjs?v=canvas-landscape-6';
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
const pixel=n=>Math.round(n/2)*2;
// Pixelated ellipse silhouette, no anti-aliased blur or rectangular blocks.
function foamLobe(ctx,x,y,rx,ry,seed,color){
 ctx.fillStyle=color;
 for(let dy=-ry;dy<=ry;dy+=2){
  const span=rx*Math.sqrt(Math.max(0,1-(dy/ry)**2));
  const offset=(hash(seed,dy,67)-.5)*5;
  const half=Math.max(1,pixel(span+offset));
  ctx.fillRect(pixel(x-half),pixel(y+dy),half*2,2);
 }
}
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
export function impactFoam(f,time){
 // Fixed particle identities give continuous motion through each lifetime.
 return Array.from({length:38},(_,i)=>{
  const phase=(time/(540+hash(i,0,60)*440)+hash(i,1,60))%1;
  const u=hash(i,2,60),power=.52+.48*Math.sin(Math.PI*u);
  const x=f.x+u*f.width+(u-.5)*phase*66;
  const y=f.bottom+phase*(35+45*power)-4;
  return {x,y,rx:9+hash(i,3,60)*15+phase*12,ry:3+power*4*(1-phase),alpha:Math.sin(Math.PI*phase)*.88};
 });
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
 ctx.save();ctx.clip(clip);
 const tick=Math.floor(time/42)*42;
 // Broken elliptical crests spread away from the impact. Clip to the
 // true basin, including shallows, so no wave touches solid ground.
 for(let i=0;i<6;i++){
  const phase=(tick/2800+i/6)%1;
  const rx=96+phase*365,ry=11+phase*117;
  ctx.globalAlpha=(1-phase)*.40*Math.sin(Math.PI*phase)**.45;
  waveArc(ctx,f.x+f.width/2,f.bottom+5,rx,ry,.10,Math.PI-.10,i,'#b2dcd8');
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
 // Stable irregular overlapping foam at the foot, with bright crowns
 // and shadowed blue-green undersides. No full-width straight foam strip.
 ctx.globalAlpha=1;
 for(let i=0;i<29;i++){
  const u=(i+.5)/29,power=.56+.44*Math.sin(Math.PI*u);
  const x=f.x+u*f.width;
  const phase=tick/145+hash(i,0,64)*6.283;
  const y=f.bottom+5+hash(i,1,64)*13+Math.sin(phase)*3;
  const rx=10+hash(i,2,64)*12,ry=5+power*7;
  foamLobe(ctx,x,y+5,rx+5,ry+3,i,'#62a8bc');
  foamLobe(ctx,x,y,rx,ry,i+60,'#a0d2d7');
  foamLobe(ctx,x-2,y-2,rx*.67,Math.max(3,ry*.58),i+120,'#e8f4ec');
 }
 for(const [i,p] of impactFoam(f,tick).entries()){
  ctx.globalAlpha=p.alpha;
  foamLobe(ctx,p.x,p.y,p.rx,p.ry,i+200,'#96cbd0');
  foamLobe(ctx,p.x-1,p.y-1,p.rx*.70,Math.max(2,p.ry*.65),i+250,'#e7f3eb');
 }
 ctx.restore();
 // Small upward spray droplets; constrained to the fall footprint above
 // the landing line. The pool clipping is not applied to this layer.
 ctx.save();ctx.beginPath();ctx.rect(f.x,f.bottom-52,f.width,52);ctx.clip();
 for(let i=0;i<52;i++){
  const phase=(tick/(460+hash(i,1,68)*440)+hash(i,2,68))%1;
  const u=hash(i,3,68),power=.5+.5*Math.sin(Math.PI*u);
  const x=f.x+u*f.width+(u-.5)*phase*32;
  const y=f.bottom-4-Math.sin(phase*Math.PI)*(10+35*hash(i,4,68))*power;
  ctx.globalAlpha=Math.sin(phase*Math.PI)*.64;
  ctx.fillStyle=i%3===0?'#f1f7ed':'#b8dfe1';
  ctx.fillRect(pixel(x),pixel(y),i%5===0?4:2,i%4===0?6:2);
 }
 ctx.restore();
}
