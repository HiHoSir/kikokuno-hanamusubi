import {CAVE_WHITE_SEAL,CAVE_BLACK_SEAL,TUNNEL_GATE_FIND} from './finds.mjs?v=guardian-1-tunnel-puzzle-1';

export const CAVE_TILE=48;
export const MOUNTAIN_TUNNEL_NAME='山越えの洞窟';

const tunnelPortals=[
 {place:'tunnel-west',entry:[3,25],exit:[3,26]},
 {place:'tunnel-east',entry:[41,25],exit:[41,26]}
];
export const CAVE_BOSS_ID='cave-guardian';
export const CAVE_TOOL_NAME='岩砕きの槌';

// Each pair is an inclusive run of floor cells. Separate runs leave solid
// rock between passages. The same grid drives the prototype's cliff mask.
function terrain(width,runs){
 return runs.map(row=>Array.from({length:width},(_,col)=>
   row.some(([left,right])=>col>=left&&col<=right)?'.':'#').join(''));
}

// Lay out the maze as connected rectilinear passages and authored chambers.
function gallery(width,height,passages,chambers){
 const rows=Array.from({length:height},()=>Array(width).fill('#'));
 const carve=(x1,y1,x2,y2)=>{
  for(let y=Math.min(y1,y2);y<=Math.max(y1,y2);y++)
   rows[y].fill('.',Math.min(x1,x2),Math.max(x1,x2)+1);
 };
 for(const path of passages){
  for(let i=1;i<path.length;i++)carve(...path[i-1],...path[i]);
 }
 for(const room of chambers)carve(...room);
 return rows.map(row=>row.join(''));
}

const floors=[
 {
  grid:gallery(26,21,[
   [[9,20],[9,17],[5,17],[5,14],[3,14],[3,10],[7,10],[7,7],[4,7],[4,3],[6,3]],
   [[4,5],[12,5],[12,3],[18,3],[18,7],[21,7]],
   [[9,17],[13,17],[13,14],[17,14],[17,11],[22,11],[22,7],[21,7]],
   [[13,17],[16,17],[16,16],[19,16]],
   [[19,11],[19,12]],
   [[7,7],[10,7]],
   [[5,14],[8,14],[8,12],[10,12],[10,15]],
   [[10,5],[10,9],[13,9],[13,7]],
   [[12,5],[15,5],[15,7],[16,7]],
   [[22,11],[24,11],[24,14],[22,14]],
   [[3,10],[2,10],[2,7]]
  ],[[5,2,7,4],[8,4,11,5],[18,5,23,8],[8,19,10,20],[4,10,4,13],[6,7,6,10],[5,6,9,6],[10,18,13,18],[14,15,14,17],[18,11,18,14],[23,8,23,11]]),
  entry:[9,19],exit:[9,20],
  down:{kind:'down',origin:[21,6],approach:[20,6]},
  danger:(x,y)=>x>=12&&y>=8&&y<=17,
  visibilityRadius:292,
  scenery:[
   {kind:'ledge',origin:[6,3]},
   {kind:'cache',origin:[6,2],id:'cave-entry-shelf'},
   {kind:'inscription',origin:[10,4],text:'刻まれた文字。「下の階で、白を沈めよ。続いて黒を沈めれば道はひらく」'},
   {kind:'inscription',origin:[10,15],text:'荷運び人の刻み跡。「東の段から下りれば、入口までひと息。荷を担いで登るのは無理だ」'},
   {kind:'drop',origin:[19,12],landing:[19,16]}
  ]
 },
 {
  // Two passages around a rock mass. Both reach the east chamber, where the
  // stairwell descends east from the landing.
  grid:terrain(30,[
   [],[[7,11]],[[5,15]],[[4,18]],[[4,9],[13,21]],
   [[3,8],[17,25]],[[3,8],[19,26]],[[3,8],[20,27]],[[3,8],[20,27]],
   [[4,8],[19,26]],[[4,9],[18,25]],[[4,9],[17,24]],
   [[5,10],[15,23]],[[5,23]],[[5,22]],[[6,20]],
   [[5,13]],[[5,9]],[[6,9]],[[8,10]],[]
  ]),
  up:{kind:'up',origin:[6,16],approach:[7,16]},
  down:{kind:'down',origin:[25,8],approach:[24,8]},
  danger:(x,y)=>x>=9&&y>=10&&y<=16,
  scenery:[{kind:'cache',origin:[9,2],id:'cave-upper-passage'},
   {kind:'seal',origin:[11,2],id:CAVE_WHITE_SEAL},
   {kind:'seal',origin:[12,15],id:CAVE_BLACK_SEAL}],
  shortcut:[[6,14,16],[7,9,19]],
  hiddenCache:{kind:'cache',origin:[15,6],id:'cave-sealed-passage'}
 },
 {
  // A bent approach opens into the guardian's room. The alcoves flank the
  // arena without cutting off its way back to the previous stair.
  grid:terrain(26,[
   [],[],[[8,13]],[[6,15]],[[5,17]],[[4,18]],
   [[3,19]],[[3,20]],[[4,20]],[[6,19]],[[8,17]],
   [[9,15]],[[8,11],[12,16]],[[8,10],[13,18]],[[14,20]],[[15,21]],
   [[16,21]],[[16,20]],[[17,21]],[]
  ]),
  up:{kind:'up',origin:[17,16],approach:[18,16]},
  boss:[11,6],
  scenery:[{kind:'cache',origin:[9,13],id:'cave-guardian-alcove'}]
 }
];

export const MOUNTAIN_TUNNEL_FLOOR=floors.length;
export const TUNNEL_LAYOUT_VERSION=3;
const tunnelMiddle=MOUNTAIN_TUNNEL_FLOOR+1;
const tunnelDeep=MOUNTAIN_TUNNEL_FLOOR+2;
const tunnelStair=(kind,origin,approach,to,landing)=>({kind,origin,approach,to,landing});
const growthClue='水を受けた根は岩の裂け目へ伸びる。深く張った根が、崩れそうな峰を支える。';

const mountainGate=[22,12];
const runes=[
 {id:'water',name:'水紋',color:'#73b8cf'},
 {id:'root',name:'根紋',color:'#a7bc7b'},
 {id:'peak',name:'峰紋',color:'#d4b18b'}
];
const panel=(x)=>[runes[2],runes[0],runes[1]].map((rune,index)=>({
 kind:'tunnel-rune',origin:[x,10+index*2],rune,sequence:runes.indexOf(rune)+1
}));

export function pressTunnelRune(progress,rune){
 if(runes[progress]?.id!==rune)return {progress:0,message:'石の光が消えた。初めから刻み直せる。'};
 const next=progress+1;
 return {progress:next,open:next===runes.length,message:runes[progress].name+'が響いた。'};
}

floors.push({
 grid:gallery(45,27,[
  [[3,26],[3,22],[10,22],[10,18],[11,18]],
  [[41,26],[41,21],[35,21],[35,17],[34,17]],
  [[7,22],[7,24],[10,24]],[[38,21],[38,24],[35,24]]
 ],[[2,23,4,25],[40,23,42,25],[4,21,9,21],[9,18,9,21],[42,22,42,25],[36,20,40,20],[36,17,36,20]]),
 name:MOUNTAIN_TUNNEL_NAME,level:'上層',entry:tunnelPortals[1].entry,
 portals:tunnelPortals,visibilityRadius:345,scenery:[],
 stairs:[
  tunnelStair('down',[11,18],[10,18],tunnelMiddle,[10,18]),
  tunnelStair('down',[34,17],[35,17],tunnelMiddle,[35,17])
 ]
},{
 grid:gallery(45,20,[
  [[11,18],[5,18],[5,13],[8,13],[8,8],[3,8],[3,4],[11,4],[11,7],[16,7],[16,10],[15,10]],
  [[34,17],[40,17],[40,13],[36,13],[36,9],[41,9],[41,4],[33,4],[33,7],[28,7],[28,10],[29,10]],
  [[5,15],[2,15],[2,12]],[[40,15],[43,15],[43,12]],
  [[8,10],[12,10],[12,13],[10,13]],[[36,11],[33,11],[33,14],[35,14]]
 ],[[1,11,3,13],[41,11,43,13],[6,14,6,17],[6,17,10,17],[9,8,9,12],[4,9,7,9],[4,4,4,7],[4,3,10,3],[12,4,12,6],[12,6,15,6],[17,8,17,10],[39,14,39,16],[35,16,39,16],[35,9,35,13],[37,8,40,8],[40,4,40,8],[34,3,40,3],[32,4,32,6],[29,6,32,6],[27,8,27,10]]),
 name:MOUNTAIN_TUNNEL_NAME,level:'地下1階',entry:[35,17],visibilityRadius:320,
 danger:(x,y)=>((x>=5&&x<=13)||(x>=31&&x<=40))&&y>=7&&y<=14,
 stairs:[
  tunnelStair('up',[11,18],[10,18],MOUNTAIN_TUNNEL_FLOOR,[10,18]),
  tunnelStair('up',[34,17],[35,17],MOUNTAIN_TUNNEL_FLOOR,[35,17]),
  tunnelStair('down',[15,10],[16,10],tunnelDeep,[13,23]),
  tunnelStair('down',[29,10],[28,10],tunnelDeep,[31,23])
 ],
 scenery:[
  {kind:'inscription',origin:[2,12],text:growthClue},
  {kind:'inscription',origin:[42,12],text:growthClue},
  {kind:'cache',origin:[1,11],id:'tunnel-west-inscription-cache'},
  {kind:'cache',origin:[43,11],id:'tunnel-east-inscription-cache'}
 ]
},{
 grid:gallery(45,26,[
  [[12,23],[13,23],[13,18],[9,18],[9,15],[16,15],[16,12],[22,12]],
  [[32,23],[31,23],[31,18],[35,18],[35,15],[28,15],[28,12],[22,12]],
  [[13,20],[16,20],[16,22]],[[31,20],[28,20],[28,22]]
 ],[[17,9,21,15],[23,9,27,15],[8,14,10,16],[34,14,36,16],[14,19,14,22],[10,17,12,17],[10,15,10,17],[11,16,15,16],[15,12,15,14],[30,19,30,22],[32,17,34,17],[34,15,34,17],[29,16,33,16],[29,12,29,14]]),
 name:MOUNTAIN_TUNNEL_NAME,level:'地下2階',entry:[31,23],visibilityRadius:345,
 danger:(x,y)=>((x>=9&&x<=16)||(x>=28&&x<=35))&&y>=15&&y<=20,
 stairs:[
  tunnelStair('up',[12,23],[13,23],tunnelMiddle,[16,10]),
  tunnelStair('up',[32,23],[31,23],tunnelMiddle,[28,10])
 ],
 scenery:[
  {kind:'inscription',origin:[20,15],text:'岩戸の刻文。「山を支えるものを、その育つ順に刻め。誤れば初めの石から」'},
  {kind:'inscription',origin:[24,15],text:'岩戸の刻文。「山を支えるものを、その育つ順に刻め。誤れば初めの石から」'},
  {kind:'cache',origin:[10,14],id:'tunnel-west-lower-cache'},
  {kind:'cache',origin:[34,14],id:'tunnel-east-lower-cache'},
  {kind:'tunnel-gate',origin:mountainGate},
  ...panel(19),...panel(25)
 ]
});

export const CAVE_FLOORS=floors.map(floor=>({
 ...floor,entry:floor.up?.approach??floor.entry,
 features:[floor.up,floor.down,...(floor.stairs??[]),...floor.scenery].filter(Boolean)
}));

export function caveStairDestination(floor,stair){
 if(stair.to!==undefined)return {floor:stair.to,entry:stair.landing};
 const down=stair.kind==='down';
 const next=floor+(down?1:-1);
 return {floor:next,entry:(down?CAVE_FLOORS[next].up:CAVE_FLOORS[next].down).approach};
}

export const caveCellCenter=cell=>cell.map(value=>(value+.5)*CAVE_TILE);
export const caveCellOpen=(floor,x,y)=>CAVE_FLOORS[floor]?.grid[y]?.[x]==='.';

// The center of the opening is shared by the drawing, collision and action range.
function stairOffset(stair,x,y){
 return [x-(stair.origin[0]+.5)*CAVE_TILE,y-(stair.origin[1]+.5)*CAVE_TILE];
}
export function caveFeatureBlocks(feature,x,y){
 const {kind,origin}=feature;
 if(kind==='up'||kind==='down'){
  const [dx,dy]=stairOffset(feature,x,y);
  if(kind==='up')return Math.abs(dx)<25&&dy>=-16&&dy<20;
  return Math.abs(dx)<CAVE_TILE/2&&Math.abs(dy)<CAVE_TILE/2;
 }
 if(kind==='tunnel-gate')return stairOffset(feature,x,y).every(offset=>Math.abs(offset)<CAVE_TILE/2);
 if(['cache','seal','inscription','tunnel-rune'].includes(kind))
  return Math.hypot(x-(origin[0]+.5)*CAVE_TILE,y-(origin[1]+.5)*CAVE_TILE)<18;
 return false;
}

// A works anywhere alongside an opening, provided the player is on the
// same side of the rock wall. Walking onto the lip uses the same opening.
export function caveStairAt(floor,x,y){
 return CAVE_FLOORS[floor].features.find(stair=>{
  if(stair.kind!=='up'&&stair.kind!=='down')return false;
  const [dx,dy]=stairOffset(stair,x,y);
  if(Math.hypot(dx,dy)>64||caveFeatureBlocks(stair,x,y))return false;
  for(let scale=.125;scale<1;scale+=.125){
   const px=x-dx*scale,py=y-dy*scale;
   if(caveFeatureBlocks(stair,px,py))return true;
   if(!caveCellOpen(floor,Math.floor(px/CAVE_TILE),Math.floor(py/CAVE_TILE)))return false;
  }
  return true;
 });
}

// Measure walking in marked passages only; landings and treasure alcoves are quiet.
export function caveEncounterTerrain(floor,x,y){
 const col=Math.floor(x/CAVE_TILE),row=Math.floor(y/CAVE_TILE);
 return caveCellOpen(floor,col,row)&&Boolean(CAVE_FLOORS[floor].danger?.(col,row));
}

// Opening a route changes both its drawn edges and its walking grid.
export function caveLayout(floor,foundItems){
 const base=CAVE_FLOORS[floor];
 if(floor===tunnelDeep&&foundItems.includes(TUNNEL_GATE_FIND))
  return {...base,features:base.features.filter(feature=>feature.kind!=='tunnel-gate')};
 if(!base.shortcut||!foundItems.includes(CAVE_BLACK_SEAL))return base;
 const grid=base.grid.slice();
 for(const [row,left,right] of base.shortcut)
  grid[row]=grid[row].slice(0,left)+'.'.repeat(right-left+1)+grid[row].slice(right+1);
 return {...base,grid,features:[...base.features,base.hiddenCache]};
}

export function caveExitPlace(layout,x,y){
 if(layout.portals){
  const col=Math.floor(x/CAVE_TILE);
  const row=Math.floor(y/CAVE_TILE);
  return layout.portals.find(({exit:[tx,ty]})=>tx===col&&ty===row&&y>=ty*CAVE_TILE+17)?.place;
 }
 if(layout.exit&&Math.abs(x-caveCellCenter(layout.exit)[0])<1.5*CAVE_TILE&&y>=layout.exit[1]*CAVE_TILE+17)
  return 'cave';
}
