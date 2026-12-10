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
 return {type,gate,len,gridSteps:grid,coords,distance,label:labels[i],pixelView:i<2?'overhead':i===2?'gallery':undefined,forward:i===0?'up':i===12?'down':'left',encounters:i>0&&i<13};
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
const opposite=Object.freeze({up:'down',down:'up',left:'right',right:'left'});
const vectors={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));

// Connected walkable shapes in the actual plates. A route progress and a
// transverse offset encode a floor position without replacing old save IDs.
const entranceFloor={vertical:0,horizontal:1,bendX:438,bendY:203,farY:550,endX:15,left:396,right:480,top:181,bottom:225};
const altarFloor={vertical:12,horizontal:13,bendX:1200,bendY:363,farY:273,endX:852,left:1187,right:1209,top:357,bottom:369};
const openFloor=i=>i===0||i===1?entranceFloor:i===12||i===13?altarFloor:null;
export const isOpenFloor=i=>!!openFloor(i);
const axis=(v,a,b)=>v>=Math.min(a,b)-1e-7&&v<=Math.max(a,b)+1e-7;
function floorPoint({i,x,foxLateral=0},f){
 const u=clamp(x/segments[i].len,0,1);
 return i===f.vertical?{x:f.bendX+clamp(foxLateral,f.left-f.bendX,f.right-f.bendX),y:f.farY+(f.bendY-f.farY)*u}
 :{x:f.bendX+(f.endX-f.bendX)*u,y:f.bendY+clamp(foxLateral,f.top-f.bendY,f.bottom-f.bendY)};
}
export function altarStageAt(p){return floorPoint(p,altarFloor);}
function floorBounds(f,{x,y},horizontal){
 const vertical=horizontal?axis(y,f.farY,f.bendY):axis(x,f.left,f.right);
 const passage=horizontal?axis(y,f.top,f.bottom):axis(x,f.endX,f.bendX);
 const spans=[];
 if(vertical)spans.push(horizontal?[f.left,f.right]:[Math.min(f.farY,f.bendY),Math.max(f.farY,f.bendY)]);
 if(passage)spans.push(horizontal?[f.endX,f.bendX]:[f.top,f.bottom]);
 return [Math.min(...spans.map(r=>r[0])),Math.max(...spans.map(r=>r[1]))];
}

export function createWalk(){
 const state={i:0,x:0,face:1,stride:0,foxLateral:0};
 function restore(p){
  if(!p||!Number.isInteger(p.y)||!segments[p.y]||!Number.isFinite(p.x)||p.x<0||p.x>segments[p.y].len)return false;
  state.i=p.y;state.x=p.x;state.face=[0,1,2,3].includes(p.face)?p.face:1;
  const f=openFloor(p.y),offset=Number.isFinite(p.foxLateral)?p.foxLateral:0;
  state.foxLateral=!f?0:p.y===f.vertical?clamp(offset,f.left-f.bendX,f.right-f.bendX):clamp(offset,f.top-f.bendY,f.bottom-f.bendY);
  return true;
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
   state.i=next;state.x=dir===1?0:segments[next].len;state.foxLateral=0;
  }
  const r=segments[state.i];
  state.face=spriteRow[dir===1?r.forward:opposite[r.forward]];
  if(r.type==='altar'&&state.x===r.len)state.face=1;
  state.stride+=moved;
  return {moved,changed:state.i!==initial,exit};
 }
 function steerFloor(f,input,amount){
  const initial=state.i;
  const p=floorPoint(state,f);
  const [dx,dy]=vectors[input],horizontal=!!dx;
  const scale=f===entranceFloor?pixelScaleForSegment(initial):CENTER_ZOOM;
  const [lo,hi]=floorBounds(f,p,horizontal);
  const from=horizontal?p.x:p.y,target=from+(dx||dy)*amount/scale;
  const at=clamp(target,lo,hi),moved=Math.abs(at-from)*scale;
  const x=horizontal?at:p.x,y=horizontal?p.y:at;
  let next=initial,progress=state.x,offset=state.foxLateral,exit=false;
  if(!horizontal&&dy===Math.sign(f.farY-f.bendY)&&y===f.farY&&axis(x,f.left,f.right)&&target!==at){
   if(f===entranceFloor)exit=true;
   else {next=11;progress=segments[next].len;offset=0;}
  }else if(f===entranceFloor&&dx<0&&x===f.endX&&axis(y,f.top,f.bottom)&&target!==at){
   next=2;progress=0;offset=0;
  }
  if(next===initial){
   const vertical=axis(x,f.left,f.right)&&axis(y,f.farY,f.bendY);
   const passage=axis(x,f.endX,f.bendX)&&axis(y,f.top,f.bottom);
   // At the shared elbow either key axis works; choose the matching save
   // coordinate without requiring a separate step across an invisible edge.
   if(vertical&&(!passage||!horizontal)){
    next=f.vertical;progress=(y-f.farY)/(f.bendY-f.farY)*segments[next].len;offset=x-f.bendX;
   }else {
    next=f.horizontal;progress=(x-f.bendX)/(f.endX-f.bendX)*segments[next].len;offset=y-f.bendY;
   }
  }
  state.i=next;state.x=clamp(progress,0,segments[next].len);state.foxLateral=offset;state.stride+=moved;
  return {moved,changed:next!==initial,exit};
 }
 function steer(input,amount){
  if(!Object.hasOwn(spriteRow,input))return {moved:0,changed:false,exit:false};
  const r=segments[state.i],dir=input===r.forward?1:input===opposite[r.forward]?-1:0;
  state.face=spriteRow[input];
  if(!Number.isFinite(amount)||amount<=0)return {moved:0,changed:false,exit:false};
  const f=openFloor(state.i);
  if(f)return steerFloor(f,input,amount);
  if(!dir)return {moved:0,changed:false,exit:false};
  // An overhead turn changes the motion axis, not just the map plate.
  const adjacent=segments[state.i+dir];
  const remaining=dir===1?r.len-state.x:state.x;
  if(remaining===0&&adjacent&&adjacent.forward!==r.forward){
   state.i+=dir;state.x=dir===1?0:adjacent.len;state.foxLateral=0;
   return {moved:0,changed:true,exit:false};
  }
  return advance(dir,adjacent&&adjacent.forward!==r.forward?Math.min(amount,remaining):amount);
 }
 return {state,restore,advance,steer,position:()=>({x:state.x,y:state.i,face:state.face,...(state.foxLateral?{foxLateral:state.foxLateral}:{})})};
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
export function pixelStageAt(p){
 const {i,x}=p;
 if(i<2)return {view:'overhead',...floorPoint(p,entranceFloor)};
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
