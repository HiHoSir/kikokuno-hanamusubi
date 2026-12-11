import {JOINERY_ATLAS,drawCornerMark,joineryFrame} from './joinery.mjs?v=fox-joinery-1';
import {AXIS_LENGTH,AXIS_JUNCTIONS} from './central-axis.mjs?v=fox-axis-1';

export const AXIS_X=438,AXIS_FOOT=AXIS_LENGTH+173,AXIS_LOBBY_SHIFT=AXIS_FOOT-181;
export const axisFoot=distance=>({x:AXIS_X,y:AXIS_FOOT-distance});
const W=798;
const newLayer=(w,h)=>{
 const c=document.createElement('canvas');c.width=w;c.height=h;return c;
};

export function createAxisArt(lobby,tiles,joinery){
 const stage=newLayer(W,lobby.height+AXIS_LOBBY_SHIFT);
 const g=stage.getContext('2d',{alpha:false});
 g.fillStyle='#0d101d';g.fillRect(0,0,W,stage.height);
 g.imageSmoothingEnabled=false;
 // Two continuous cliff faces frame one deck. The approved rock crops are
 // overlapped and feathered inside a single silhouette (no rectangular islands).
 const face=newLayer(350,158),f=face.getContext('2d');
 f.imageSmoothingEnabled=false;
 f.drawImage(tiles,12,83,292,68,0,0,350,158);
 f.globalCompositeOperation='destination-in';
 const blend=f.createLinearGradient(0,0,0,158);
 blend.addColorStop(0,'#0000');blend.addColorStop(.23,'#000');
 blend.addColorStop(.77,'#000');blend.addColorStop(1,'#0000');
 f.fillStyle=blend;f.fillRect(0,0,350,158);
 const cliffHeight=AXIS_FOOT+27;
 for(const side of [-1,1]){
  const edge=side<0?351:524,start=side<0?0:W;
  g.save();g.beginPath();g.moveTo(start,0);g.lineTo(edge,0);
  for(let y=0;y<cliffHeight;y+=22){
   const shoulder=Math.sin(y*.035)*18+Math.cos(y*.11)*8;
   g.lineTo(edge+shoulder*side,y);
  }
  g.lineTo(start,cliffHeight);g.closePath();g.clip();
  g.fillStyle=side<0?'#1c1b2b':'#1b2031';g.fillRect(0,0,W,cliffHeight);
  if(side>0){g.translate(W,0);g.scale(-1,1);}
  for(let i=-1;i<8;i++){
   g.globalAlpha=.63+(i+1)%3*.09;
   g.drawImage(face,8+(i%2)*36,i*99,420,158);
  }
  g.restore();
 }
 function deck(x,y,w,h){
  g.fillStyle='#1c1219';g.fillRect(x-8,y-2,w+16,h+9);
  g.fillStyle='#986344';g.fillRect(x-3,y,w+6,h);
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
  for(let dy=0;dy<h;dy+=42)for(let dx=0;dx<w;dx+=152){
   const sample=(Math.floor(dy/42)*47+dx)%124;
   if(y===0) g.drawImage(tiles,22+sample,179,152,42,x+dx,y+dy,152,42);
   else g.drawImage(joinery,...JOINERY_ATLAS.deck,x+dx,y+dy,152,42);
  }
  g.restore();
  g.fillStyle='#36221f';g.fillRect(x,y,w,2);g.fillRect(x,y+h-3,w,3);
 }
 deck(368,0,140,AXIS_FOOT+1);
 for(const j of AXIS_JUNCTIONS.slice(1)){
  const y=AXIS_FOOT-j.distance;
  // The low wall follows the gallery, with the center left open for the boardwalk.
  for(const [from,to] of [[0,368],[508,W]])for(let x=from;x<to;x+=144){
   const w=Math.min(to-x,144);
   const [sx,sy,,sh]=JOINERY_ATLAS.wall;
   g.drawImage(joinery,sx,sy,w,sh,x,y-91,w,66);
  }
  deck(0,y-25,W,49);
  // One threshold across the axis; the transverse and vertical decks are level.
  g.fillStyle='#b1814c';g.fillRect(376,y-12,124,3);
 }
 const branchY=AXIS_JUNCTIONS.slice(1).map(j=>AXIS_FOOT-j.distance);
 for(let y=0;y<AXIS_FOOT;y+=3){
  if(branchY.some(b=>Math.abs(b-y)<24))continue;
  for(const x of [360,511]){
   g.fillStyle='#1b131a';g.fillRect(x-2,y,10,3);
   g.fillStyle='#70432d';g.fillRect(x,y,5,3);
   g.fillStyle='#a77143';g.fillRect(x+1,y,1,3);
  }
 }
 for(let y=13;y<AXIS_FOOT;y+=52){
  if(branchY.some(b=>Math.abs(b-y)<27))continue;
  for(const x of [357,511]){
   g.fillStyle='#361d20';g.fillRect(x,y,9,11);
   g.fillStyle='#b37c48';g.fillRect(x+1,y+1,7,3);
  }
 }
 // Preserve the original atrium and entrance exactly below the first joint.
 g.drawImage(lobby,0,181,W,lobby.height-181,0,AXIS_FOOT,W,lobby.height-181);
 drawCornerMark(g,joinery,AXIS_LOBBY_SHIFT);
 // Same roof silhouette across the route, with an actual opening cut out.
 const gate=newLayer(218,159),p=gate.getContext('2d');
 p.imageSmoothingEnabled=false;p.beginPath();
 p.moveTo(18,41);p.lineTo(45,5);p.lineTo(173,5);p.lineTo(199,41);
 p.lineTo(197,149);p.lineTo(20,149);p.closePath();p.clip();
 p.drawImage(tiles,329,7,218,159,0,0,218,159);
 p.clearRect(41,72,145,76);
 // Remaining upright leaves occupy only the sides; boards remain visible through the passage.
 p.drawImage(tiles,370,79,13,76,41,72,13,76);
 p.drawImage(tiles,501,79,14,76,172,72,14,76);
 const shared=newLayer(JOINERY_ATLAS.frame.width,JOINERY_ATLAS.frame.height);
 const crop=shared.getContext('2d');crop.imageSmoothingEnabled=false;
 const {width,height,threshold}=JOINERY_ATLAS.frame;
 crop.drawImage(joinery,0,0,width,height,0,0,width,height);
 const gates=AXIS_JUNCTIONS.map(j=>{
  const foot=AXIS_FOOT-j.distance,roofed=joineryFrame(j.gate)==='roofed';
  const source=roofed?gate:shared,scale=roofed?1:.76;
  const w=source.width*scale,h=source.height*scale;
  return {source,x:AXIS_X-w/2,y:foot-(roofed?155:threshold*scale+12),foot:foot-(roofed?0:12),w,h};
 });
 return {stage,gates};
}

export function drawAxisBackdrop(g,art,{x,y},vw,vh,drawActor,roofLayers=null){
 const sx=Math.round(Math.max(0,Math.min(W-vw,x-vw/2)));
 const sy=Math.round(Math.max(0,Math.min(art.stage.height-vh,y-204)));
 g.imageSmoothingEnabled=false;
 g.drawImage(art.stage,-sx,-sy);
 const cover=[];
 for(const frame of art.gates){
  if(y<frame.foot-9&&y>frame.y+6)cover.push(frame);
  else g.drawImage(frame.source,frame.x-sx,frame.y-sy,frame.w,frame.h);
 }
 drawActor(x-sx,y-sy);
 g.imageSmoothingEnabled=false;
 for(const frame of cover)g.drawImage(frame.source,frame.x-sx,frame.y-sy,frame.w,frame.h);
 roofLayers?.(sx,sy);
}
