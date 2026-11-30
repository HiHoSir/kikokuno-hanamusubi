// Original native-resolution pixel chips for the waterfall landscape.
// Coordinates are authored in 2px units, rasterized without antialiasing.
// No field atlas, image resizing, filter overlays, or copied game sprites.
const ROCK=['#242b32','#394148','#515957','#69716b','#8b9181','#b0b3a0','#c7c9b1'];
const MOSS=['#343f2e','#536144','#68784d','#83915b'];
const FLOW=['#235a7c','#3982a2','#66a9bd','#a0d5db','#d4eeea','#f4faf2'];
function surface(w,h){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;return {canvas,c};
}
// Integer scan conversion guarantees native pixel steps even on Retina.
function poly(c,points,color){
 const min=Math.floor(Math.min(...points.map(p=>p[1]))/2)*2;
 const max=Math.ceil(Math.max(...points.map(p=>p[1]))/2)*2;
 c.fillStyle=color;
 for(let y=min;y<max;y+=2){
  const yy=y+1,edges=[];
  for(let i=0,j=points.length-1;i<points.length;j=i++){
   const a=points[j],b=points[i];
   if((a[1]>yy)===(b[1]>yy))continue;
   edges.push(a[0]+(b[0]-a[0])*(yy-a[1])/(b[1]-a[1]));
  }
  edges.sort((a,b)=>a-b);
  for(let i=0;i+1<edges.length;i+=2){
   const x=Math.round(edges[i]/2)*2,xx=Math.round(edges[i+1]/2)*2;
   if(xx>x)c.fillRect(x,y,xx-x,2);
  }
 }
}
// 4 shapes, each with a dark seam, broad lit facet and a narrower side.
// The top and shaft variants connect at the same x coordinates.
const ridges=[
 [[0,22],[8,12],[20,6],[38,0],[56,12],[64,26]],
 [[0,20],[12,4],[32,0],[46,10],[56,6],[64,22]],
 [[0,12],[14,18],[28,4],[46,0],[60,8],[64,18]],
 [[0,26],[8,14],[24,0],[42,6],[54,18],[64,20]]
];
function faceChip(v,part){
 const {canvas,c}=surface(64,64);const shift=[0,8,-6,4][v];
 const edge=18+shift,spine=40+shift;
 c.fillStyle=ROCK[1];c.fillRect(0,0,64,64);
 if(part==='cap'){
  c.clearRect(0,0,64,64);
  const top=ridges[v];
  poly(c,[...top,[64,64],[0,64]],ROCK[3]);
  poly(c,[...top,[64,26],[48,34],[34,30],[20,42],[8,30],[0,38]],ROCK[5]);
  poly(c,[[0,38],[8,30],[20,42],[edge,64],[0,64]],ROCK[1]);
  poly(c,[[20,42],[34,30],[48,34],[spine,64],[edge,64]],ROCK[4]);
  poly(c,[[48,34],[64,26],[64,64],[spine,64]],ROCK[2]);
  poly(c,[[8,18],[22,8],[34,6],[26,14],[16,16],[12,24]],ROCK[6]);
  poly(c,[[4,28],[12,22],[18,24],[22,32],[14,34],[10,30]],MOSS[2]);
 }else{
  poly(c,[[0,0],[edge,0],[edge+6,20],[edge-2,40],[edge,64],[0,64]],ROCK[1]);
  poly(c,[[edge,0],[spine,0],[spine+8,24],[spine-4,48],[spine,64],[edge,64],[edge-2,40],[edge+6,20]],ROCK[3]);
  poly(c,[[spine,0],[64,0],[64,64],[spine,64],[spine-4,48],[spine+8,24]],ROCK[2]);
  poly(c,[[edge+2,0],[edge+8,0],[edge+14,20],[edge+8,36],[edge+2,40],[edge+6,20]],ROCK[4]);
  poly(c,[[spine+2,0],[spine+6,0],[spine+12,24],[spine+2,44],[spine+8,24]],ROCK[4]);
  poly(c,[[4,0],[8,0],[14,18],[8,40],[12,64],[8,64],[4,40],[10,18]],ROCK[0]);
  poly(c,[[52,28],[58,22],[62,26],[60,34],[54,40],[50,38]],ROCK[1]);
  if(part==='toe'){
   poly(c,[[0,40],[10,42],[20,36],[32,44],[44,38],[54,44],[64,40],[64,64],[0,64]],ROCK[0]);
   poly(c,[[4,44],[14,40],[24,46],[20,54],[8,56],[0,52]],ROCK[2]);
   poly(c,[[30,50],[42,44],[52,48],[48,56],[34,58]],ROCK[3]);
  }else if(v%2===0){
   poly(c,[[4,48],[12,44],[20,48],[16,54],[8,56],[2,52]],MOSS[1]);
   poly(c,[[6,48],[12,46],[14,50],[8,52]],MOSS[2]);
  }
 }
 return canvas;
}
function flowChip(frame,kind,v){
 const {canvas,c}=surface(32,64);
 const edge=kind==='left'||kind==='right';
 // Draw full-width contiguous flow: highlights are long ribbons, not dots.
 for(let x=0;x<32;x+=2){
  const taper=kind==='left'?Math.max(0,10-x):kind==='right'?Math.max(0,x-20):0;
  const col=taper>=8?0:taper>=4?1:2+((x/2+v)%3);
  c.fillStyle=FLOW[col];c.fillRect(x,0,2,64);
 }
 for(let j=0;j<9;j++){
  const x=((j*10+v*6)%28)+2;
  const y=(j*22+frame*16+v*8)%64;
  const len=14+(j%4)*10;
  c.fillStyle=FLOW[edge?3+(j%2):4+(j%2)];
  c.fillRect(x,y,j%3===0?4:2,Math.min(len,64-y));
  if(y+len>64)c.fillRect(x,0,j%3===0?4:2,y+len-64);
 }
 return canvas;
}
function waterChip(depth,v){
 const {canvas,c}=surface(64,64);
 const colors={deep:['#17435b','#20516a','#2a6278'],mid:['#2b687d','#387c8b','#4b929b'],shallow:['#5b9891','#6ba99b','#88bba3']}[depth];
 c.fillStyle=colors[0];c.fillRect(0,0,64,64);
 for(let j=0;j<16;j++){
  const x=(j*26+v*14)%64,y=(j*18+v*8)%64;
  c.fillStyle=colors[1+j%2];c.fillRect(x,y,Math.min(64-x,8+(j%3)*4),2);
  if(j%4===0)c.fillRect(x+2,y+2,4,2);
 }
 return canvas;
}
export function createTerrainChips(){
 return {
  rock:Object.fromEntries(['cap','face','toe'].map(k=>[k,Array.from({length:4},(_,v)=>faceChip(v,k))])),
  flow:Array.from({length:4},(_,f)=>Object.fromEntries(['left','core','right'].map(k=>[k,Array.from({length:4},(_,v)=>flowChip(f,k,v))]))),
  water:Object.fromEntries(['deep','mid','shallow'].map(k=>[k,Array.from({length:4},(_,v)=>waterChip(k,v))]))
 };
}
