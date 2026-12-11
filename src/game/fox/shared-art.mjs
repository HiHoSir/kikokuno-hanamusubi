import {foxFloorAt,foxEdges,foxGates,foxPoint,foxRunLength,foxSideBoundaries,foxSideWidth,foxSideX,
 FOX_AXIS_X,FOX_AXIS_SOUTH,FOX_CELL_WIDTH as CW,FOX_CELL_DEPTH as CD} from './geometry.mjs';
import {JOINERY_ATLAS,SIDE_GATE_OPENING,SIDE_GATE_SILL_Y} from './joinery.mjs';

const B=72; // inset allows walls and roof to extend above the physical floor.
const H=394;
const canvas=(width,height)=>{
 const c=document.createElement('canvas');c.width=width;c.height=height;return c;
};
const pixel=(n)=>Math.round(n);
const X=(x)=>pixel(B+x*CW),Y=(z)=>pixel(B+z*CD);
const source=Object.freeze({
 plank:[34,291,235,51],
 plain:[41,64,160,183],
 column:[218,45,30,232],
 cap:[97,43,140,21],
 base:[82,248,139,30],
 rock:[167,102,488,345],
 lamp:[252,48,30,92]
});
const blit=(g,img,r,x,y,w,h)=>g.drawImage(img,...r,pixel(x),pixel(y),Math.ceil(w),Math.ceil(h));
function paintedWall(g,art,x,y,w,h,seed){
 const [u,v,sw,sh]=source.plain;
 const off=(seed*17)%36;
 blit(g,art.muralWall,[u+off,v,sw-36,sh],x,y,w,h);
}
function tileFloor(g,art,x,y,w,h,seed=0){
 const [u,v,a,b]=source.plank;
 const off=((seed*97)%458+458)%458;
 blit(g,art.muralWall,[u+off,v,a,b],x,y,w,h);
}
function continuousBoards(g,art,left,top,width,height,sh=93){
 g.save();
 g.beginPath();g.rect(left,top,width,height);g.clip();
 for(let y=0;y<height;y+=sh)for(let x=0;x<width;x+=940){
  g.save();
  g.translate(left+x+(x/940%2?940:0),top+y+(y/sh%2?sh:0));
  g.scale(x/940%2?-1:1,y/sh%2?-1:1);
  g.drawImage(art.muralWall,0,278,940,83,0,0,940,sh);
  g.restore();
 }
 g.restore();
}
function texturedRock(g,art,x,y,w,h,seed){
 const [sx,sy,sw,sh]=source.rock, sample=((seed*89)%257+257)%257;
 const cropW=Math.min(sw-sample,w*1.45),cropH=Math.min(sh,h*1.4);
 blit(g,art.cliff,[sx+sample,sy+(seed%4+4)%4*27,cropW,cropH],x,y,w,h);
 g.fillStyle='#20172981';g.fillRect(pixel(x),pixel(y),Math.ceil(w),Math.ceil(h));
}
function lattice(g,x,top,width,height){
 if(width<.5)return;
 for(let i=0;i<=7;i++){
  const left=pixel(x+Math.min(width-1,i*(width-1)/7));
  const w=Math.max(1,Math.min(4,Math.floor(width/12)));
  g.fillStyle='#351d1c';g.fillRect(left,top,w+1,height);
  g.fillStyle='#9a5732';g.fillRect(left,top,1,height);
  g.fillStyle='#d78b52';g.fillRect(left,top,1,Math.ceil(height/3));
 }
 for(const dy of [2,Math.round(height*.49),height-3]){
  g.fillStyle='#653523';g.fillRect(pixel(x),top+dy,width,4);
  g.fillStyle='#aa6339';g.fillRect(pixel(x),top+dy,width,1);
 }
}
function trim(g,art,start,y,w,h,material){
 for(let x=0;x<w;x+=140)blit(g,art.muralWall,source[material],start+x,y,Math.min(140,w-x),h);
}

function wallBands(){
 const ordered=foxEdges.filter(e=>e.kind!=='gate'&&e.kind!=='entry')
  .sort((a,b)=>a.o.localeCompare(b.o)||a.line-b.line||a.kind.localeCompare(b.kind)||a.along-b.along);
 const bands=[];
 for(const {o,line,kind,along} of ordered){
  const previous=bands.at(-1);
  if(previous?.o===o&&previous.line===line&&previous.kind===kind&&previous.to===along)previous.to++;
  else bands.push({o,line,kind,from:along,to:along+1});
 }
 return bands;
}

export function createSharedArt(art){
 const stage=canvas(X(46)+B,Y(34)+B),g=stage.getContext('2d');
 g.imageSmoothingEnabled=false;
 const bands=wallBands();
 // Paint the actual cave outside the slab; an empty backdrop is not a
 // second kind of obstruction. The constructed footprint is one floor.
 g.fillStyle='#1b1923';g.fillRect(0,0,stage.width,stage.height);
 for(let z=0;z<stage.height;z+=192)for(let x=0;x<stage.width;x+=192){
  if(x>=X(1)&&x+192<=X(45)&&z>=Y(1)&&z+192<=Y(25))continue;
  g.save();g.translate(x+96,z+96);g.rotate(((x+z)/192%4)*Math.PI/2);
  g.drawImage(art.cave,-96,-96);g.restore();
 }
 g.fillStyle='#160f1b87';g.fillRect(0,0,stage.width,stage.height);
 g.save();g.beginPath();
 for(let z=1;z<33;z++){
  let start=-1;
  for(let x=1;x<=45;x++){
   if(foxFloorAt(x,z)){if(start<0)start=x;}
   else if(start>=0){g.rect(X(start),Y(z),(x-start)*CW,CD);start=-1;}
  }
 }
 g.clip();
 continuousBoards(g,art,X(1),Y(1),44*CW,32*CD,83);
 g.fillStyle='#1a111629';g.fillRect(X(1),Y(1),44*CW,32*CD);
 g.restore();
 const strips=[];
 for(const b of bands){
  if(b.o==='h'){
   const start=X(b.from),y=Y(b.line),w=(b.to-b.from)*CW;
   const rock=b.kind==='rock',h=rock?89:80;
   const image=canvas(w+12,h+13),p=image.getContext('2d');p.imageSmoothingEnabled=false;
   if(rock){
    for(let x=0;x<w;x+=112)texturedRock(p,art,x+6,1,Math.min(112,w-x),h,x/112);
    p.fillStyle='#180e1980';p.fillRect(6,h-9,w,9);
   }else{
    for(let x=0;x<w;x+=110)paintedWall(p,art,x+6,9,Math.min(w-x,110),h-17,x/110);
    trim(p,art,6,1,w,12,'cap');trim(p,art,6,h-13,w,13,'base');
    for(let x=0;x<=w;x+=CW*4)blit(p,art.muralWall,source.column,x,1,12,h);
   }
   g.fillStyle='#190f1970';g.fillRect(start+2,y,w-4,10);
   strips.push({image,x:start-6,y:y-h,z:b.line});
  }else{
   // A wall running north-south shows its coping and pilaster ends. Split it
   // into depth-ordered sections so the actor is covered only on the far side.
   for(let z=b.from;z<b.to;z++){
    const y=Y(z),x=X(b.line),rock=b.kind==='rock',w=rock?25:15;
    const image=canvas(w+6,CD+25),p=image.getContext('2d');p.imageSmoothingEnabled=false;
    if(rock)texturedRock(p,art,2,0,w,CD+24,z);
    else {
     blit(p,art.muralWall,source.column,2,0,w,CD+23);
     p.fillStyle='#301918';p.fillRect(w-2,0,4,CD+23);p.fillStyle='#bd834e';p.fillRect(4,0,2,CD+23);
     if(z===b.from||z%4===1)blit(p,art.muralWall,source.cap,0,0,w+6,8);
    }
    g.fillStyle='#160d16a0';g.fillRect(x+5,y,w-2,CD);
    strips.push({image,x:x-w/2-2,y:y-23,z:z+.87});
   }
  }
 }
 const portals=foxGates.map(gate=>({x:X(gate.x),y:Y(gate.z),z:gate.z,gate}));
 const entry={x:X(FOX_AXIS_X),y:Y(32),z:32,entry:true};
 const altar={x:X(FOX_AXIS_X),y:Y(13.9),z:13.9,altar:true};
 return {stage,strips,portals,entry,altar};
}

export function foxPlanEntry(point){
 const {x,y}=point;
 return {x:x<438?23+(x-438)*20/423:23+(x-438)/42*1.35,
  z:y<203?27+(y-203)/22*1.92:27+(y-203)*4.91/347};
}
export function foxPlanAltar(point){
 const {x,y}=point;
 return {x:23+(x-852)*12/348,z:y<363?15+(y-363)*4/90:15+(y-363)/6*.86};
}
export const foxPlanAxis=distance=>({x:FOX_AXIS_X,z:FOX_AXIS_SOUTH-distance/CD});

function paintGate(g,art,x,y,amount,roof=false){
 const opening=144,frameW=192,frameH=roof?133:113;
 const left=x-frameW/2,top=y-frameH;
 // The boardwalk is already behind the frame. Leave it visible between
 // actual transparent slats; do not paint an opaque rectangle in the gap.
 if(amount<1){
  const leaf=opening*(1-amount)*.5,l=x-opening/2;
  for(const u of [l,x+opening/2-leaf])lattice(g,u,top+24,leaf,frameH-27);
 }
 // Crop the transparent joinery, maintaining the same anchored feet.
 blit(g,art.joinery,[0,0,250,148],left,top,frameW,frameH);
 if(roof){
  g.save();
  g.beginPath();g.moveTo(x-110,top+15);g.lineTo(x-56,top-15);g.lineTo(x+54,top-15);
  g.lineTo(x+111,top+15);g.lineTo(x+86,top+24);g.lineTo(x-87,top+24);g.closePath();g.clip();
  blit(g,art.turn,[337,6,205,50],x-112,top-15,224,48);g.restore();
 }
}
function paintAltar(g,art,x,y){
 // The altar stands on the same boards as the corridor. A short red plinth
 // and backed canopy distinguish it without adding an unwalkable floor step.
 g.fillStyle='#22131d99';g.fillRect(x-87,y-6,174,22);
 blit(g,art.joinery,JOINERY_ATLAS.wall,x-78,y-72,156,73);
 blit(g,art.muralWall,source.cap,x-81,y-68,162,11);
 blit(g,art.muralWall,source.base,x-67,y-22,134,20);
 for(const u of [x-71,x+43])blit(g,art.joinery,source.lamp,u,y-62,27,60);
 g.fillStyle='#e5c489';g.fillRect(x-13,y-45,26,14);
 g.fillStyle='#863f2a';g.fillRect(x-17,y-31,34,4);
}

export function drawSharedPlan(g,art,map,point,vw,vh,amount,actor,light){
 const x=X(point.x),y=Y(point.z);
 const sx=x-vw/2,sy=y-vh*.59;
 g.imageSmoothingEnabled=false;
 g.drawImage(map.stage,-sx,-sy);
 const visible=[];
 for(const s of map.strips){
  if(s.x-sx>vw||s.x+s.image.width-sx<0||s.y-sy>vh||s.y+s.image.height-sy<0)continue;
  visible.push({z:s.z,paint:()=>g.drawImage(s.image,s.x-sx,s.y-sy)});
 }
 for(const p of [...map.portals,map.entry,map.altar]){
  if(p.x-sx<-120||p.x-sx>vw+120||p.y-sy<-25||p.y-sy>vh+155)continue;
  visible.push({z:p.z,paint:()=>p.altar?paintAltar(g,art,p.x-sx,p.y-sy):
   paintGate(g,art,p.x-sx,p.y-sy,p.entry?1:amount,p.entry||p.gate.id===1)});
 }
 visible.sort((a,b)=>a.z-b.z);
 let drawn=false;
 for(const item of visible){
  if(!drawn&&item.z>point.z){light?.(x-sx,y-sy);actor(x-sx,y-sy);drawn=true;}
  item.paint();
 }
 if(!drawn){light?.(x-sx,y-sy);actor(x-sx,y-sy);}
}

function isRock(i,step){
 const [out,inside]=foxSideBoundaries(i,step);
 const back=i===11?out:i===4?inside:i===2&&step>foxRunLength(i)-3?out:inside;
 return back?.kind==='rock';
}

export function createSideArt(art,i,doorX){
 const w=foxSideWidth(i),img=canvas(w,H),g=img.getContext('2d',{alpha:false});
 g.imageSmoothingEnabled=false;
 g.fillStyle='#1e1420';g.fillRect(0,0,w,H);
 continuousBoards(g,art,0,276,w,H-276,118);
 for(let x=0;x<w;x+=110)paintedWall(g,art,x,59,Math.min(w-x,110),195,(x/110)+i);
 trim(g,art,0,42,w,22,'cap');trim(g,art,0,248,w,30,'base');
 const mural=[3,7,11].includes(i);
 // Preserve the exact original picture bay at its native width, extend it
 // with the same construction modules rather than stretching the plate.
 if(mural)g.drawImage(art.muralWall,215,42,510,236,pixel(w/2-255),42,510,236);
 const posts=[];
 for(const side of [-1,1]){
  const stop=w/2+side*(mural?255:0);
  let x=mural?stop:w/2;
  for(;x>=34&&x<=w-34;x+=side*149){
   if((posts.some(p=>p===x))||(doorX!=null&&Math.abs(x-doorX)<114))continue;
   posts.push(x);
  }
 }
 for(let n=0;n<foxRunLength(i);n++){
  if(!isRock(i,n))continue;
  const start=n;while(n+1<foxRunLength(i)&&isRock(i,n+1))n++;
  const x=foxSideX(i,(n+1)/foxRunLength(i)),length=(n-start+1)*CW;
  for(let dx=0;dx<length;dx+=225)texturedRock(g,art,x+dx,58,Math.min(225,length-dx),221,i+dx/225);
 }
 for(const x of posts){
  const n=Math.max(0,Math.min(foxRunLength(i)-1,Math.floor((w-45-x)/CW)));
  if(isRock(i,n))continue;
  if(mural&&i===11&&x<w/2-200)continue; // independent left picture bay.
  blit(g,art.muralWall,source.column,x-11,42,22,238);
 }
 const lights=[];
 if(!mural&&doorX==null){
  for(let x=w-149;x>=90;x-=267){
   blit(g,art.joinery,source.lamp,x-14,208,28,68);
   lights.push([x,238]);
  }
 }
 if(doorX!=null){
  const left=doorX-SIDE_GATE_OPENING/2;
  // Wall aperture in the same plane as the wall. Deck boards continue
  // through the door and the next shared wall is visible beyond.
  g.fillStyle='#2a1b24';g.fillRect(left,102,SIDE_GATE_OPENING,180);
  paintedWall(g,art,left,106,SIDE_GATE_OPENING,98,i);
  g.fillStyle='#271a2180';g.fillRect(left,106,SIDE_GATE_OPENING,100);
  for(let x=0;x<SIDE_GATE_OPENING;x+=74)tileFloor(g,art,left+x,204,74,75,i+4);
  g.fillStyle='#c08449';g.fillRect(left,SIDE_GATE_SILL_Y,148,3);
  blit(g,art.joinery,[0,0,250,148],doorX-112,83,224,185);
  lights.push([left-19,242],[left+167,242]);
 }
 // At the ends, a transverse wall is visible above the common floor. The
 // side-view cut edge is not a hole and does not take away any walkable floor.
 for(const x of [23,w-23])blit(g,art.muralWall,source.column,x-13,42,26,242);
 return {img,lights};
}
export function drawSideLeaves(g,art,branchX,cam,amount){
 const half=SIDE_GATE_OPENING/2,leaf=half*(1-amount);
 if(leaf<=.5)return;
 const center=branchX-cam;
 for(const x of [center-half,center+half-leaf])lattice(g,x,108,leaf,145);
}
