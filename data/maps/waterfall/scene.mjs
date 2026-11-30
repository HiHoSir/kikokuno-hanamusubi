import {WIDTH,HEIGHT} from '../village-previews/scenes.mjs';
export const waterfallEntry=[960,1472],mirrorPoint=[960,1008],childPoint=[1088,1040];
export const waterfallFieldPoint={x:66*32+16,y:18*32+16};
// Native 128px-wide fall strips. Height is assembled from repeated source rows,
// never by resizing a sprite. Each toe must be submerged in the basin.
export const cascades=[
 {x:704,top:208,bottom:480},
 {x:896,top:176,bottom:496},
 {x:1088,top:216,bottom:464}
];
export const TERRAIN_STEP=8;
export const mirrorWaterPoint=[960,948];
export const cliffToe=x=>408+24*Math.sin(x*.012)+16*Math.sin(x*.027);
export function cliffTop(x){
 const fall=cascades.find(f=>x>=f.x&&x<f.x+128);
 return fall?fall.top:184+16*Math.sin(x*.009)+8*Math.sin(x*.031);
}
export function basinDistance(x,y){
 return Math.hypot((x-960)/426,(y-650)/320)
   +.036*Math.sin(x*.019+y*.012)+.022*Math.sin(x*.047-y*.037);
}
export function isWater(t){return t==='deep'||t==='mid'||t==='shallow';}
export function sourceChannelAt(x,y){
 return cascades.some(f=>x>=f.x+8&&x<f.x+120&&y<f.top);
}
export const mirrorLines=[
 '滝童「お姉ちゃん、花びらを水にかざして！　水鏡は、忘れられた景色を映すんだ。」',
 '水面に、九本の尾を持つ白い影と、手を取り合う二人の姿が揺れる。',
 '緋月「この景色……知らないはずなのに、胸が苦しい。」',
 '滝童「西の九尾の祠へ行けば、白狐の使いに会えるよ。だけど、見えたものが全部、本当とは限らないんだ。」'
];
const trails=[
 [[960,1536],[960,1300],[960,1088],[960,1008]],
 [[960,1300],[728,1256],[480,1136],[416,944],[416,688],[480,480]],
 [[960,1300],[1192,1256],[1440,1136],[1504,944],[1504,688],[1440,480]],
 [[480,1136],[704,1056],[960,1008],[1216,1056],[1440,1136]]
];
function distance(x,y,a,b){
 const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));
 return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);
}
export function terrainAt(x,y){
 const lake=basinDistance(x,y);
 if(y<cliffToe(x)){
  if(y<cliffTop(x))return sourceChannelAt(x,y)?'upper-water':'plateau';
  return 'cliff';
 }
 if(lake<.70)return 'deep';
 if(lake<.88)return 'mid';
 if(lake<1)return 'shallow';
 if(lake<1.10)return 'shore';
 let d=Infinity;
 for(const line of trails)for(let i=1;i<line.length;i++)d=Math.min(d,distance(x,y,line[i-1],line[i]));
 if(d<62+9*Math.sin(x*.025+y*.021))return 'path';
 if(d<116)return 'grass';
 return 'wood';
}
export const walkableTerrain=type=>['shore','path','grass'].includes(type);
export function createWaterfall(){
 const blocked=new Uint8Array(WIDTH*HEIGHT),objects=[],water=[],tiles=[];
 let seed=714;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const q=TERRAIN_STEP;
 for(let y=0;y<HEIGHT;y+=q){
  const row=[];
  for(let x=0;x<WIDTH;x+=q){
   const t=terrainAt(x+q/2,y+q/2);row.push(t);
   if(!walkableTerrain(t))for(let j=y;j<y+q;j++)blocked.fill(1,j*WIDTH+x,j*WIDTH+x+q);
   if(isWater(t)&&x%32===0&&y%32===0)water.push({x,y,t});
  }tiles.push(row);
 }
 // The foot of every scenery sprite lies outside the walkable path. The
 // existing shared depth sorter handles tree canopies at original dimensions.
 for(let y=104;y<HEIGHT+80;y+=142)for(let x=40;x<WIDTH;x+=152){
  const px=Math.round(x+random()*50),py=Math.round(y+random()*60);
  const t=terrainAt(px,py);
  if((t==='wood'||t==='plateau')&&terrainAt(px-32,py-28)===t&&terrainAt(px+32,py-28)===t&&terrainAt(px,py-86)===t)
   objects.push({sprite:'tree',x:px,y:py,canopy:true});
 }
 // Native-sized rocks set in the shallows or forest margins.
 for(const [x,y] of [[624,568],[1296,568],[648,784],[1272,784],[776,904],[1144,904],[680,1360],[1240,1360],[360,530],[1560,530]]){
  const t=terrainAt(x,y);
  if(isWater(t)||t==='wood')objects.push({sprite:'rock',x,y});
 }
 for(const [x,y] of [[872,1072],[1048,1072],[760,1250],[1160,1250],[392,860],[1530,860]]){
  if(terrainAt(x,y)==='grass'||terrainAt(x,y)==='wood')objects.push({sprite:'flowers',x,y});
 }
 return {objects,blocked,water,tiles};
}
export function isMirrorNear(x,y){return Math.hypot(x-mirrorPoint[0],y-mirrorPoint[1])<=76;}
export function canEncounterAt(x,y){return y<1340&&Math.hypot(x-mirrorPoint[0],y-mirrorPoint[1])>220&&Math.hypot(x-childPoint[0],y-childPoint[1])>160;}
