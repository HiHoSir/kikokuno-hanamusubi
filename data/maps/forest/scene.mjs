import {forestCache,whisperTree} from './finds.mjs';
// Local walking coordinates are world pixels, shared with village-scale scenery.
export const forestEntry=[944,1472];
export const herbalistPoint=[1110,285];
export const forestFieldPoint={x:60*32+16,y:32*32+16};
const trails=[
 [[944,1540],[944,1320],[800,1240],[720,1090],[804,950],[1060,920]],
 [[1060,920],[1260,840],[1380,710],[1320,540],[1140,480],[1110,285]],
 [[1060,920],[920,780],[752,750],[650,590],[700,470],[900,412],[1140,480]],
 [[720,1090],[532,1060],[424,930]],
 [[1320,540],[1440,475],[1510,385]]
];
function segmentDistance(x,y,[ax,ay],[bx,by]){
 const dx=bx-ax,dy=by-ay;
 const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
 return Math.hypot(x-ax-t*dx,y-ay-t*dy);
}
export function trailDistance(x,y){
 let d=Math.hypot(x-herbalistPoint[0],y-herbalistPoint[1])-65;
 for(const line of trails)for(let i=1;i<line.length;i++)
  d=Math.min(d,segmentDistance(x,y,line[i-1],line[i]));
 return d;
}
export const forestRegion=y=>y>900?'forest-edge':'forest-depths';
export const herbalistLines=[
 '旅の薬師「浜で拾った花びらですか。耳を澄ましてごらんなさい。この森では、忘れられた言葉が聞こえることがあります。」',
 '声「……忘れても、迎えに行く。」',
 '緋月「潮平さんが待ってた人も、こんなふうに言ったのかな。……今の声、初めて聞いた気がしない。」',
 '旅の薬師「龍神の滝へ。その花びらを水鏡にかざせば、いまの声に結びついた景色が映るかもしれません。」',
 '緋月「行ってみる。誰かを待たせたままなのは、潮平さんだけじゃない気がする。」'
];
export function createForest(width,height){
 const objects=[],blocked=new Uint8Array(width*height);
 let seed=73419;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
 for(let y=0;y<height;y+=32){
  for(let x=0;x<width;x+=32){
   const d=trailDistance(x+16,y+16);
   if(d>88){
    for(let row=y;row<y+32;row++)blocked.fill(1,row*width+x,row*width+x+32);
   }
  }
 }
 for(let y=0;y<height+120;y+=92)for(let x=0;x<width+110;x+=110){
  const px=Math.round(x+random()*72),py=Math.round(y+random()*55);
  const d=trailDistance(px,py);
  if(d>98&&trailDistance(px,py-110)>60)objects.push({sprite:'tree',x:px,y:py,canopy:true});
  else if(d>55)objects.push({sprite:random()<.8?'shrub':'rock',x:px,y:py});
 }
 objects.push({sprite:'tree',...whisperTree,canopy:true});
 objects.push({sprite:'blossom',x:1060,y:228,canopy:true});
 for(const [x,y] of [[1020,302],[1082,310],[1152,276],[1078,365],[430,912],[forestCache.x,forestCache.y]]){
  objects.push({sprite:'flowers',x,y});
 }
 return {trails,objects,blocked};
}
