import {quiltTexture} from '../waterfall/texture-quilt.mjs';

// Widths of the west and east slopes at successive rows, from the two
// cascade heads down to the mouth of the valley. Units are map pixels.
const west=[245,228,165,132,169,151,98,137,188,158,119,148,196,223];
const east=[222,193,165,113,83,136,153,110,96,135,169,143,198,236];
function slopeWidth(profile,y){
  const row=Math.max(0,Math.min(profile.length-1,y/64));
  const i=Math.floor(row),u=row-i;
  return profile[i]+((profile[i+1]??profile[i])-profile[i])*u*u*(3-2*u)
    +7*Math.sin(y/21)+3*Math.sin(y/8);
}
function surface(width,height){
  const cv=document.createElement('canvas');cv.width=width;cv.height=height;return cv;
}
function pixels(image){
  const ctx=surface(image.width,image.height).getContext('2d');
  ctx.drawImage(image,0,0);
  return ctx.getImageData(0,0,image.width,image.height).data;
}
function material(image,w,h,seed){
  return quiltTexture(pixels(image),image.width,image.height,w,h,
    {size:112,overlap:28,seed,candidates:10});
}
export function buildBasinTerrain(frame,grass,cliff,sediment){
  const w=frame.width,h=frame.height,woods=pixels(frame);
  const land=surface(w,h),bed=surface(w,h);
  const landCtx=land.getContext('2d'),bedCtx=bed.getContext('2d');
  const relief=landCtx.createImageData(w,h),floor=bedCtx.createImageData(w,h);
  // Each half uses a different interval of the continuous material sheet.
  const meadow=material(grass,512,h,17),rock=material(cliff,512,h,83);
  const gravel=material(sediment,w,h,121);
  for(let y=0;y<h;y++){
    const nearBed=Math.min(1,Math.max(0,(y-96)/100));
    for(const [side,profile] of [west,east].entries()){
      const edge=slopeWidth(profile,y);
      const lip=slopeWidth(profile,y+33)-26;
      const highEdge=slopeWidth(profile,y+14)*.63;
      const highLip=slopeWidth(profile,y+61)*.63-20;
      for(let u=0;u<w/2;u++){
        const x=side?w-1-u:u,i=(y*w+x)*4;
        const d=edge-u;
        // A drowned continuation of the valley slopes grades into the bed
        // of the central processional causeway, with gravel visible in it.
        const j=(y*gravel.width+x)*4;
        floor.data[i]=gravel.data[j]*.70+10;
        floor.data[i+1]=gravel.data[j+1]*.75+25;
        floor.data[i+2]=gravel.data[j+2]*.78+31;
        floor.data[i+3]=nearBed*Math.min(205,74+Math.max(0,116-Math.abs(d))*.8
          +Math.max(0,80-Math.abs(x-w/2))*.66);
        if(d<0)continue;
        const notch=3*Math.sin(y*.29+side)+1.5*Math.sin(y*.7);
        const upper=u<highEdge,top=u<(upper?highLip:lip)+notch;
        const tex=top?meadow:rock;
        const tx=side?511-u:u;
        const k=(y*tex.width+tx)*4;
        const tone=top?(upper?.88:.99):(.74+.22*Math.min(1,(upper?highEdge-u:d)/19));
        const groveEdge=highLip-8+10*Math.sin(y/29+side)+notch;
        const cover=Math.min(1,Math.max(0,(groveEdge-u)/19))*woods[i+3]/255;
        // Retain leaf clusters on the wooded upper shelf. Original purple
        // rock facets give way to the same cliff material as Dragon Falls.
        const canopy=woods[i+1]>woods[i+2]*1.08?cover:cover*.65;
        for(let c=0;c<3;c++)relief.data[i+c]=woods[i+c]*canopy+tex.data[k+c]*tone*(1-canopy);
        relief.data[i+3]=255;
      }
    }
  }
  landCtx.putImageData(relief,0,0);bedCtx.putImageData(floor,0,0);
  return {land,bed};
}
