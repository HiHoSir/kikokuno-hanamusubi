import {path} from '../../../data/maps/fox-shrine/route.mjs';
import {segments} from './layout.mjs?v=kyubi-pixel-maps-1-fox-shrine-polish-1-fox-open-floor-1';

export const AXIS_SEGMENT=15; // 0–13 are the original route, 14 the hidden stairs.
export const AXIS_STEP=37;
const [gridX]=path[0][0],firstY=path[0][1][1],altarY=path.at(-1)[1][1];
export const AXIS_LENGTH=(firstY-altarY)*AXIS_STEP;
export const AXIS_JUNCTIONS=Object.freeze(path.flatMap(([a,b],i)=>{
 if(a[1]!==b[1]||a[1]>firstY||a[1]<=altarY||gridX<Math.min(a[0],b[0])||gridX>Math.max(a[0],b[0]))return [];
 return [{segment:i,gridX,gridY:a[1],distance:(firstY-a[1])*AXIS_STEP,
  progress:(gridX-a[0])/(b[0]-a[0])*segments[i].len}];
}).sort((a,b)=>b.gridY-a.gridY).map((g,i)=>Object.freeze({...g,gate:i+1})));
const faces={up:1,down:0,left:3,right:2};
export const axisCheckpoint=(x,face)=>({x,y:AXIS_SEGMENT,face});
export function restoreAxis(point){
 if(point?.y!==AXIS_SEGMENT||!Number.isFinite(point.x)||point.x<0||point.x>AXIS_LENGTH)return null;
 return {x:point.x,face:[0,1,2,3].includes(point.face)?point.face:1};
}
export function sideAxisTarget({i,x},input,open){
 if(!open||!['up','down'].includes(input))return null;
 const joint=AXIS_JUNCTIONS.find(g=>g.gate>1&&g.segment===i&&Math.abs(g.progress-x)<=24);
 return joint?axisCheckpoint(joint.distance,faces[input]):null;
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
 const crossed=AXIS_JUNCTIONS.find(g=>input==='up'?before<=g.distance&&g.distance<a.x:a.x<=g.distance&&g.distance<before);
 const target=next<0?{x:0,y:1,face:0,foxLateral:-22}:next>AXIS_LENGTH?{x:segments[13].len,y:13,face:1,foxLateral:2}:null;
 return {moved:Math.abs(a.x-before),gate:crossed?.gate,target};
}
