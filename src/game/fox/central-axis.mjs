import {SIDE_GATE_OPENING,SIDE_GATE_SILL_Y,SIDE_LANE_Y} from './joinery.mjs?v=fox-walk-grille-1';
import {path} from '../../../data/maps/fox-shrine/route.mjs';
import {FOX_CELL_DEPTH,FOX_CELL_WIDTH,FOX_AXIS_SOUTH,FOX_AXIS_NORTH,foxGates,foxRunLength} from './geometry.mjs';
import {segments} from './layout.mjs?v=kyubi-pixel-maps-1-fox-shrine-polish-1-fox-open-floor-1';

export const AXIS_SEGMENT=15; // 0–13 are the original route, 14 the hidden stairs.
export const AXIS_STEP=FOX_CELL_DEPTH;
export const AXIS_LENGTH=(FOX_AXIS_SOUTH-FOX_AXIS_NORTH)*AXIS_STEP;
export const AXIS_JUNCTIONS=Object.freeze(foxGates.map(g=>{
 const [a,b]=path[g.segment];
 return Object.freeze({gate:g.id,segment:g.segment,gridX:g.x,gridY:a[1],distance:(FOX_AXIS_SOUTH-g.crossing)*AXIS_STEP,sill:(FOX_AXIS_SOUTH-g.z)*AXIS_STEP,
  progress:(g.x-a[0])/(b[0]-a[0])*segments[g.segment].len});
}));
const faces={up:1,down:0,left:3,right:2};
export const axisCheckpoint=(x,face)=>({x,y:AXIS_SEGMENT,face});
export function restoreAxis(point){
 if(point?.y!==AXIS_SEGMENT||!Number.isFinite(point.x)||point.x<0||point.x>AXIS_LENGTH)return null;
 return {x:point.x,face:[0,1,2,3].includes(point.face)?point.face:1};
}
export function sideAxisTarget({i,x},input,open){
 if(!open||!['up','down'].includes(input))return null;
 const joint=AXIS_JUNCTIONS.find(g=>g.gate>1&&g.segment===i&&Math.abs(g.progress-x)*(foxRunLength(i)*FOX_CELL_WIDTH/segments[i].len)<=SIDE_GATE_OPENING/2-14);
 return joint?axisCheckpoint(joint.sill,faces[input]):null;
}
// Advance to the sill seen in the side plate before changing perspective.
export function walkSideDoor(p,input,amount,open,depth=0){
 if(!Number.isFinite(amount)||amount<=0)return null;
 if(input==='up'){
  const target=sideAxisTarget(p,'up',open);
  if(!target)return null;
  const limit=SIDE_LANE_Y-SIDE_GATE_SILL_Y;
  const at=Math.min(depth+amount,limit);
  if(at>=limit)return {depth:0,moved:limit-depth,face:1,target};
  return {depth:at,moved:at-depth,face:1};
 }
 // Stepping back, or trying to continue along the side hall, first returns
 // to the walk lane. It is impossible to walk sideways through a jamb.
 if(depth>0&&['down','left','right'].includes(input)){
  const at=Math.max(0,depth-amount);
  return {depth:at,moved:depth-at,face:0};
 }
 return null;
}
export function walkAxis(a,input,amount){
 if(!Object.hasOwn(faces,input)||!Number.isFinite(amount)||amount<=0)return {moved:0};
 a.face=faces[input];
 if(input==='left'||input==='right'){
  const joint=AXIS_JUNCTIONS.find(g=>g.gate>1&&Math.abs(g.distance-a.x)<=14);
  return joint?{moved:0,target:{x:joint.progress,y:joint.segment,face:a.face}}:{moved:0};
 }
 const before=a.x,next=before+(input==='up'?amount:-amount);
 a.x=Math.min(AXIS_LENGTH,Math.max(0,next));
 const crossed=AXIS_JUNCTIONS.find(g=>input==='up'?before<=g.sill&&g.sill<a.x:a.x<=g.sill&&g.sill<before);
 const target=next<0?{x:0,y:1,face:0}:next>AXIS_LENGTH?{x:segments[13].len,y:13,face:1}:null;
 return {moved:Math.abs(a.x-before),gate:crossed?.gate,target};
}
