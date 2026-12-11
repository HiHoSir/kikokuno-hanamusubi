import {path} from '../../../data/maps/fox-shrine/route.mjs';

export const FOX_CELL_WIDTH=36;
export const FOX_CELL_DEPTH=37;
export const FOX_SIDE_MARGIN=45;
const depth=Object.freeze({3:3,7:7,11:11,18:15,22:19,26:23,30:27,34:31});
const nodes=path.map(([p])=>p).concat([path.at(-1)[1]]).map(([x,z])=>[x,depth[z]]);
const runs=nodes.slice(0,-1).map((a,i)=>[a,nodes[i+1]]);
export const FOX_AXIS_X=nodes[0][0];
export const FOX_AXIS_SOUTH=nodes[1][1];
export const FOX_AXIS_NORTH=nodes.at(-1)[1];
const axis=[nodes.at(-1),nodes[0]];
export const foxGates=Object.freeze([1,5,9].map((segment,i)=>{
 const crossing=nodes[segment][1];
 return Object.freeze({id:i+1,segment,z:crossing-2,crossing,x:FOX_AXIS_X,from:FOX_AXIS_X-2,to:FOX_AXIS_X+2});
}));
const cellKey=(x,z)=>x+','+z;
const floor=new Map();
function addCell(x,z,i){
 const key=cellKey(x,z);
 if(!floor.has(key))floor.set(key,new Set());
 floor.get(key).add(i);
}
[...runs,axis].forEach(([[x,z],[y,t]],i)=>{
 for(let a=Math.min(x,y)-2;a<Math.max(x,y)+2;a++)
  for(let b=Math.min(z,t)-2;b<Math.max(z,t)+2;b++)addCell(a,b,i);
});
for(let x=13;x<25;x++)for(let z=13;z<17;z++)addCell(x,z,13);

export const foxFloorAt=(x,z)=>floor.has(cellKey(x,z));
export const foxCells=Object.freeze([...floor.keys()].map(key=>Object.freeze(key.split(',').map(Number))));
const edges=new Map(),edgeKey=(o,line,along)=>[o,line,along].join(':');
function put(o,line,along,kind){
 const key=edgeKey(o,line,along);
 edges.set(key,Object.freeze({key,o,line,along,kind}));
}
export const foxWallAt=(o,line,along)=>edges.get(edgeKey(o,line,along));
for(const [x,z] of foxCells){
 for(const [dx,dz,o,line,along] of [[1,0,'v',x+1,z],[-1,0,'v',x,z],[0,1,'h',z+1,x],[0,-1,'h',z,x]]){
  const other=floor.get(cellKey(x+dx,z+dz));
  if(other){
   const gate=o==='h'&&foxGates.find(g=>g.z===line&&along>=g.from&&along<g.to);
   if(gate)put(o,line,along,'gate');
   else if(![...floor.get(cellKey(x,z))].some(member=>other.has(member)))put(o,line,along,'shared');
  }else if(o==='h'&&line===33)put(o,line,along,'entry');
  else put(o,line,along,((o==='h'&&line===1)||(o==='v'&&line===45))?'rock':'outside');
 }
}
export const foxEdges=Object.freeze([...edges.values()]);
export function foxPoint(i,progress){
 const [[x,z],[y,t]]=runs[i];
 return {x:x+(y-x)*progress,z:z+(t-z)*progress};
}
export function foxRunLength(i){
 const [a,b]=runs[i];
 return Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);
}
export const foxSideWidth=i=>FOX_SIDE_MARGIN*2+foxRunLength(i)*FOX_CELL_WIDTH;
export const foxSideX=(i,progress)=>foxSideWidth(i)-FOX_SIDE_MARGIN-foxRunLength(i)*FOX_CELL_WIDTH*progress;
// The two extents refer to the same wall object when the neighboring
// corridor is projected from the other side. Every cell uses the same floor elevation.
export function foxSideBoundaries(i,step){
 const [[x,z],[y,t]]=runs[i];
 const at=foxPoint(i,(step+.5)/foxRunLength(i));
 if(x===y)return [foxWallAt('v',x-2,Math.floor(at.z)),foxWallAt('v',x+2,Math.floor(at.z))];
 return [foxWallAt('h',z-2,Math.floor(at.x)),foxWallAt('h',z+2,Math.floor(at.x))];
}
export function foxPathLength(open){
 const seen=new Set();const q=[[23,32,0]];
 for(let i=0;i<q.length;i++){
  const [x,z,d]=q[i],key=cellKey(x,z);
  if(seen.has(key))continue;
  seen.add(key);
  if(x===23&&z===14)return d;
  for(const [a,b,o,line,along] of [[x+1,z,'v',x+1,z],[x-1,z,'v',x,z],[x,z+1,'h',z+1,x],[x,z-1,'h',z,x]]){
   if(!foxFloorAt(a,b))continue;
   const e=foxWallAt(o,line,along);
   if(!e||e.kind==='gate'&&open)q.push([a,b,d+1]);
  }
 }
 return Infinity;
}
