import {projectHero} from './scale.mjs';
export const links=Object.freeze({2:[3,5],3:[4,2],4:[5,3],5:[2,4]});
export const COIN_X=384;
export const names=['','楼門前｜九尾の社','正面の廻廊','左辺の廻廊｜鬼と人の争い','奥の廻廊｜花結びの儀','右辺の廻廊｜稲荷と人の親交','本殿前','本殿内部'];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const close=(n,c,r)=>Math.abs(n-c)<=r;
const pos={1:[384,487],2:[384,455],3:[384,455],4:[384,455],5:[384,455],6:[384,495],7:[384,495]};
export function restore(v={}) {
 const id=Number.isInteger(v.id)&&pos[v.id]?v.id:1;
 return {id,x:clamp(Number.isFinite(v.x)?v.x:pos[id][0],10,758),y:id===2&&v.coin===2&&close(v.x,264,34)?clamp(Number.isFinite(v.y)?v.y:455,378,455):links[id]?455:clamp(Number.isFinite(v.y)?v.y:pos[id][1],365,508),
  coin:[0,1,2].includes(v.coin)?v.coin:0,torn:v.torn===true,fx:0,face:1,phase:0,moving:false,note:''};
}
export const start=()=>restore();
function warp(s,id,x,y,face=s.face){return {...s,id,x,y,phase:0,face,moving:false,note:'',fx:0};}
export function act(s){
 if(s.fx>0)return s;
 if(s.id===2&&close(s.x,384,90)){
  if(s.coin===0)return {...s,note:'古びた賽銭箱が置いてある。奥の木柵は閉じている。'};
  if(s.coin===1)return {...s,coin:2,note:'古銭を賽銭箱に納めた。かたん、と木の音がした。'};
  return {...s,note:'木柵は開いている。'};
 }
 if(s.id===5&&s.torn&&close(s.x,COIN_X,47)&&s.coin===0)return {...s,coin:1,note:'古銭を拾った。'};
 if(s.id>=3&&s.id<=5&&close(s.x,385,135))return {...s,note:s.id===3?'鬼と人が争っていた頃の絵巻だ。':s.id===4?'鬼と人が花結びの儀を交わしている。':s.torn?'引き裂かれた絵巻に、人と稲荷の姿が残っている。':'人と稲荷が寄り添う絵巻だ。'};
 if(s.id===7&&close(s.x,384,82)&&s.y<=410)return {...s,note:'祭壇にたどり着いた。戦闘はこの歩行試遊版には未接続。'};
 return s;
}
export function step(s,dx,dy,dt){
 dt=clamp(dt,0,.042);
 if(s.fx>0)return {...s,fx:Math.max(0,s.fx-dt),moving:false};
 const f=Math.max(1,Math.hypot(dx,dy)), u=248*dt;
 let {id,x,y}=s;
 const ox=x,oy=y;
 const face=(!dx&&!dy)?s.face:Math.abs(dx)>Math.abs(dy)?dx<0?3:2:dy<0?1:0;
 if(links[id]){
  if(id===2&&y<455){
   y=clamp(y+dy*u*.84/f,377,455);
   if(y<378&&dy<0)return warp(s,6,384,494,1);
   const moved=Math.abs(y-oy);return {...s,x,y,face,moving:moved>.001,phase:(s.phase+moved/(86*projectHero(id,y).scale))%1};
  }
  x+=dx*u/f;
  if(x<10)return warp(s,links[id][0],748,455,3);
  if(x>758)return warp(s,links[id][1],20,455,2);
  if(id===2&&dy>0&&close(x,384,68))return warp(s,1,384,425,0);
  if(id===2&&dy<0&&s.coin===2&&close(x,264,34))return {...s,x,y:455-u*.84/f,face:1,moving:true};
  if(id===5&&!s.torn&&dx&&close(x,384,113))return {...s,x,torn:true,fx:1.45,moving:false,note:'……！'};
 }else{
  const min=id===1?394:id===6?380:360;
  x+=dx*u*.62/f;y+=dy*u*.60/f;
  const width=id===1?clamp(47+(y-394)*.52,47,106):id===6?(y<422?clamp(55+(y-380)*.75,55,96):Math.min(220,95+(y-422)*1.65)):clamp(86+(y-360)*1.5,86,228);
  x=clamp(x,384-width,384+width);
  if(dy<0&&y<min&&close(x,384,id===7?58:49)){
   if(id===1)return warp(s,2,384,455,1);
   if(id===6)return warp(s,7,384,494,1);
  }
  if(y>505&&dy>0&&close(x,384,49)){
   if(id===7)return warp(s,6,384,401,0);
   if(id===6)return warp(s,2,264,455,0);
   return {...s,x,y:505,exit:'stairs',moving:false};
  }
  y=clamp(y,min,505);
 }
 const moved=Math.hypot(x-ox,y-oy);
 return {...s,x,y,face,moving:moved>.001,phase:(s.phase+moved/((links[id]?86:79)*projectHero(id,y).scale))%1};
}
