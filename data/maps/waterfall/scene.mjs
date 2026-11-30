import {WIDTH,HEIGHT} from '../village-previews/scenes.mjs';
export const waterfallEntry=[960,1472],mirrorPoint=[960,1008],childPoint=[1088,1040];
export const waterfallFieldPoint={x:66*32+16,y:18*32+16};
export const cascades=[{x:768,y:288},{x:896,y:288},{x:1024,y:288}];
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
 const cliff=336+32*Math.sin(x*.013)+16*Math.sin(x*.031);
 const lake=Math.hypot((x-960)/416,(y-650)/310)+.035*Math.sin(x*.035)*Math.sin(y*.026);
 if(y<cliff)return 'cliff';
 if(lake<.78)return 'deep';
 if(lake<1)return 'shallow';
 if(lake<1.13)return 'shore';
 let d=Infinity;
 for(const line of trails)for(let i=1;i<line.length;i++)d=Math.min(d,distance(x,y,line[i-1],line[i]));
 if(d<62)return 'path';
 if(d<116)return 'grass';
 return 'wood';
}
export const walkableTerrain=type=>['shore','path','grass'].includes(type);
export function createWaterfall(){
 const blocked=new Uint8Array(WIDTH*HEIGHT),objects=[],water=[];
 let seed=714;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let y=0;y<HEIGHT;y+=32)for(let x=0;x<WIDTH;x+=32){
  const t=terrainAt(x+16,y+16);
  if(!walkableTerrain(t))for(let j=y;j<y+32;j++)blocked.fill(1,j*WIDTH+x,j*WIDTH+x+32);
  if(t==='deep'||t==='shallow')water.push({x,y,t});
 }
 for(let y=430;y<HEIGHT+80;y+=128)for(let x=28;x<WIDTH;x+=128){
  const px=Math.round(x+random()*60),py=Math.round(y+random()*60);
  if(terrainAt(px,py)==='wood'&&terrainAt(px,py-86)==='wood')objects.push({sprite:'tree',x:px,y:py,canopy:true});
 }
 for(const [x,y] of [[520,500],[1400,500],[544,932],[1376,932],[776,1120],[1144,1120],[680,1360],[1240,1360]]){
  if(terrainAt(x,y)==='wood')objects.push({sprite:'rock',x,y});
 }
 return {objects,blocked,water};
}
export function isMirrorNear(x,y){return Math.hypot(x-mirrorPoint[0],y-mirrorPoint[1])<=76;}
export function canEncounterAt(x,y){return y<1340&&Math.hypot(x-mirrorPoint[0],y-mirrorPoint[1])>220&&Math.hypot(x-childPoint[0],y-childPoint[1])>160;}
