import {WIDTH,HEIGHT} from '../village-previews/scenes.mjs';
export const waterfallEntry=[960,1472],mirrorPoint=[960,1008],childPoint=[1088,1040];
export const waterfallFieldPoint={x:66*32+16,y:18*32+16};
// One wide cataract at actor scale, from a high river to the basin.
export const cascades=Object.freeze([{x:704,width:512,top:-768,bottom:520}]);
// Visual-only north extension; the playable map retains its original bounds.
export const NORTH_CLIFF_Y=-768;
export const TERRAIN_STEP=8;
export const mirrorWaterPoint=[960,948];
// Hand-authored stepped bank sections. Top and toe are the same source
// of truth for collision and every cliff chip, including the river notch.
const profiles=[
 [0,-704,408],[176,-728,416],[320,-760,440],[448,-800,472],
 [576,-784,448],[640,-752,456],[704,-768,456],
 [1216,-768,456],[1248,-800,480],[1392,-792,448],
 [1536,-744,432],[1728,-760,416],[1920,-720,408]
];
function profile(x,index){
 for(let i=1;i<profiles.length;i++){
  if(x<=profiles[i][0]){
   const a=profiles[i-1],b=profiles[i],t=Math.max(0,(x-a[0])/(b[0]-a[0]));
   return Math.round((a[index]+(b[index]-a[index])*t)/8)*8;
  }
 }return profiles.at(-1)[index];
}
export function cliffTop(x){const f=cascades[0];return x>=f.x&&x<f.x+f.width?f.top:profile(x,1);}
export function cliffToe(x){return profile(x,2);}
// Basin banks are authored in cross-sections rather than an ellipse.
// y, west edge, east edge. The pool extends under the cliff silhouette.
export const basinSections=[
 [400,640,1280],[448,588,1328],[512,528,1376],[584,512,1408],
 [656,528,1400],[720,552,1368],[784,584,1336],[832,632,1288],
 [880,696,1232],[920,760,1168],[952,848,1080],[968,928,992]
];
export function basinBank(y){
 if(y<basinSections[0][0]||y>basinSections.at(-1)[0])return null;
 for(let i=1;i<basinSections.length;i++){
  const a=basinSections[i-1],b=basinSections[i];
  if(y<=b[0]){const t=(y-a[0])/(b[0]-a[0]);return [a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
 }return null;
}
export function basinDistance(x,y){
 const bank=basinBank(y);if(!bank)return Infinity;
 const [l,r]=bank;return Math.abs(x-(l+r)/2)/((r-l)/2);
}
export function isWater(t){return t==='deep'||t==='mid'||t==='shallow';}
export function sourceChannelAt(x,y){
 const f=cascades[0];return x>=f.x&&x<f.x+f.width&&y<f.top;
}
export const mirrorLines=[
 '滝童「花びらを水にかざして。水鏡は、忘れられた景色を映すんだ。」',
 '水面に白い影が揺れる。九本の尾の向こうで、二人が手を取り合った。',
 '声「……忘れても、迎えに行く。」',
 '滝童「九つの尾……西の山に、九尾の社があるよ。長い石段の上。」',
 '緋月「森で聞いた声だ。九尾は、あの二人を知ってるのかもしれない。会って聞いてみる。」'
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
 const bank=basinBank(y);
 if(y<cliffToe(x)){
  if(y<cliffTop(x))return sourceChannelAt(x,y)?'upper-water':'plateau';
  return 'cliff';
 }
 if(bank){
  const edge=Math.min(x-bank[0],bank[1]-x,968-y);
  if(edge>=76)return 'deep';
  if(edge>=28)return 'mid';
  if(edge>=0)return 'shallow';
  if(edge>=-48)return 'shore';
 }
 // Broad, flat shore in front of the basin keeps the water mirror accessible.
 if(y>=968&&y<1088&&x>=720&&x<1200)return 'shore';
 let d=Infinity;
 for(const line of trails)for(let i=1;i<line.length;i++)d=Math.min(d,distance(x,y,line[i-1],line[i]));
 if(d<62+9*Math.sin(x*.025+y*.021))return 'path';
 if(d<116)return 'grass';
 // Remove invisible corridor walls in the open clearing. Keep the dense
 // forest perimeter and the single southern exit, with natural irregular edges.
 const half=y<1264?744:Math.max(114,744-(y-1264)*2.4);
 const edge=20*Math.sin(y/66)+12*Math.sin(y/27);
 if(x>960-half+edge&&x<960+half+edge)return 'grass';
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
 for(let y=440;y<HEIGHT+100;y+=104)for(let x=16;x<WIDTH;x+=108){
  const px=Math.round(x+random()*32),py=Math.round(y+random()*40);
  const t=terrainAt(px,py);
  if(t==='wood'&&terrainAt(px-32,py-28)===t&&terrainAt(px+32,py-28)===t&&terrainAt(px,py-86)===t)
   objects.push({sprite:'tree',x:px,y:py,canopy:true});
 }
 // Native-sized rocks set in the shallows or forest margins.
 for(const [x,y] of [[568,704],[1352,720],[648,840],[1280,840],[680,1360],[1240,1360],[360,530],[1560,530]]){
  const t=terrainAt(x,y);
  if(isWater(t)||t==='wood')objects.push({sprite:'rock',x,y});
 }
 
 return {objects,blocked,water,tiles};
}
export function isMirrorNear(x,y){return Math.hypot(x-mirrorPoint[0],y-mirrorPoint[1])<=76;}
export function canEncounterAt(x,y){return y<1340&&Math.hypot(x-mirrorPoint[0],y-mirrorPoint[1])>220&&Math.hypot(x-childPoint[0],y-childPoint[1])>160;}
