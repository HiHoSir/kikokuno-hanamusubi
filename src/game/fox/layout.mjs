import {path} from '../../../data/maps/fox-shrine/route.mjs';

export const CENTER_ZOOM=1.46;
const labels=['楼門から回廊へ','外回廊・南','外回廊・西','外回廊・北','外回廊・東','中回廊・南','中回廊・西','中回廊・北','中回廊・東','内回廊・南','内回廊・西','壁画の回廊','内回廊・東','奥宮・祭壇前'];
const gates={1:1,5:2,9:3};

export const segments=path.map(([a,b,,points],i)=>{
 const gate=gates[i]??0;
 const type=i===0?'entry':i===13?'altar':gate?'grille':i===11?'mural':'corridor';
 const coords=points.map(([x,y])=>({x:2*x,y:2*y})), distance=[0];
 const scale=type==='altar'?CENTER_ZOOM:852/1070;
 for(let j=1;j<coords.length;j++)distance[j]=distance[j-1]+Math.hypot(coords[j].x-coords[j-1].x,coords[j].y-coords[j-1].y)*scale;
 const grid=Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);
 const len=['entry','altar'].includes(type)?distance.at(-1):Math.min(980,Math.max(762,515+grid*14));
 return {type,gate,len,gridSteps:grid,coords,distance,label:labels[i],pixelView:i<2?'overhead':i===2?'gallery':undefined,forward:i===0?'up':'left',encounters:i>0&&i<13};
});

export function pointAt({i,x}){
 const r=segments[i],d=x/r.len*r.distance.at(-1),j=Math.max(1,r.distance.findIndex((v,k)=>k>0&&v>=d));
 const u=(d-r.distance[j-1])/(r.distance[j]-r.distance[j-1]),a=r.coords[j-1],b=r.coords[j];
 return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u};
}

// Progress is independent of screen position. Each side view is shown with
// the next corner to the left, including the views that used to enter reversed.
export function sideScreenX(segment,x){return 45+segment.len-x;}
const spriteRow=Object.freeze({down:0,up:1,right:2,left:3});
const opposite=Object.freeze({up:'down',left:'right'});

export function createWalk(){
 const state={i:0,x:0,face:1,stride:0};
 function restore(p){
  if(!p||!Number.isInteger(p.y)||!segments[p.y]||!Number.isFinite(p.x)||p.x<0||p.x>segments[p.y].len)return false;
  state.i=p.y;state.x=p.x;state.face=[0,1,2,3].includes(p.face)?p.face:1;return true;
 }
 function advance(dir,amount){
  const initial=state.i;
  let moved=0,exit=false;
  if((dir!==1&&dir!==-1)||!Number.isFinite(amount)||amount<=0)return {moved,changed:false,exit};
  while(amount>1e-7){
   const r=segments[state.i],edge=dir===1?r.len-state.x:state.x,step=Math.min(edge,amount);
   state.x+=dir*step;moved+=step;amount-=step;
   if(step<edge)break;
   const next=state.i+dir;
   if(!segments[next]){exit=next<0;break;}
   state.i=next;state.x=dir===1?0:segments[next].len;
  }
  const r=segments[state.i];
  state.face=r.forward==='up'?(dir===1?1:0):r.forward==='left'?(dir===1?3:2):(dir===1?2:3);
  if(r.type==='altar'&&state.x===r.len)state.face=1;
  state.stride+=moved;
  return {moved,changed:state.i!==initial,exit};
 }
 function steer(input,amount){
  if(!Object.hasOwn(spriteRow,input))return {moved:0,changed:false,exit:false};
  const r=segments[state.i],dir=input===r.forward?1:input===opposite[r.forward]?-1:0;
  state.face=spriteRow[input];
  if(!dir||amount<=0)return {moved:0,changed:false,exit:false};
  // An overhead turn changes the motion axis, not just the map plate.
  const adjacent=segments[state.i+dir];
  const remaining=dir===1?r.len-state.x:state.x;
  if(remaining===0&&adjacent&&adjacent.forward!==r.forward){
   state.i+=dir;state.x=dir===1?0:adjacent.len;
   return {moved:0,changed:true,exit:false};
  }
  return advance(dir,adjacent&&adjacent.forward!==r.forward?Math.min(amount,remaining):amount);
 }
 return {state,restore,advance,steer,position:()=>({x:state.x,y:state.i,face:state.face})};
}

// New 2D artwork shares a single overhead coordinate space until the first side-view
// entrance. Keep segment IDs/lengths because both saves and battle returns use them.
export const PIXEL_VIEWPORT=Object.freeze([720,348]);
export const PIXEL_OVERHEAD=Object.freeze({width:798,height:585,entryX:78,entryY:237,joinY:253,blend:12});
const pixelRoutes=[
 {view:'overhead',from:[438,550],to:[438,203]},
 {view:'overhead',from:[438,203],to:[15,203]},
 {view:'gallery',from:[694,266],to:[24,266]}
];
export function pixelStageAt({i,x}){
 const r=pixelRoutes[i];
 if(!r)return null;
 const u=Math.max(0,Math.min(1,x/segments[i].len));
 return {view:r.view,x:r.from[0]+(r.to[0]-r.from[0])*u,y:r.from[1]+(r.to[1]-r.from[1])*u};
}
export function pixelRoofInFront({view,y}){return view==='overhead'&&y<=365;}
export function pixelScaleForSegment(i){
 const r=pixelRoutes[i];
 return r?segments[i].len/Math.hypot(r.to[0]-r.from[0],r.to[1]-r.from[1]):1;
}
