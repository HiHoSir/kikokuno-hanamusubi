import {axisCheckpoint,AXIS_LENGTH,AXIS_JUNCTIONS} from './central-axis.mjs?v=fox-shared-wall-1';
import {segments,pixelStageAt,altarStageAt} from './layout.mjs?v=kyubi-pixel-maps-1-fox-shrine-polish-1-fox-open-floor-1';

export const FOX_SHORTCUT_KEY='kikokuno-hanamusubi-fox-altar-shortcut';
export function readFoxShortcut(storage=globalThis.localStorage){
 try{return storage?.getItem(FOX_SHORTCUT_KEY)==='1';}catch{return false;}
}
export function writeFoxShortcut(open,storage=globalThis.localStorage){
 try{
  if(!storage)return false;
  if(open)storage.setItem(FOX_SHORTCUT_KEY,'1');
  else storage.removeItem(FOX_SHORTCUT_KEY);
  return true;
 }catch{return false;}
}
export const reachedShortcutAltar=({i,x})=>i===13&&x>=segments[13].len;
export function shortcutHint(p){
 if(p.i<=1){
  const at=pixelStageAt(p);
  if(at.x>=403&&at.x<=471&&at.y<=210)return '奥宮への格子 ↑';
 }
 if(p.i===13&&altarStageAt(p).x<=884)return '楼門への格子 ↓';
 return '';
}
export function shortcutTarget(p,input,open){
 if(!open)return null;
 if(p.i<=1&&input==='up'){
  const {x,y}=pixelStageAt(p);
  if(x>=403&&x<=471&&y<=181.5)return axisCheckpoint(AXIS_JUNCTIONS[0].sill,1);
 }
 if(p.i===13&&input==='down'){
  const {x,y}=altarStageAt(p);
  if(Math.abs(x-852)<=22&&y>=362.8)return axisCheckpoint(AXIS_LENGTH,0);
 }
 return null;
}
export const ringShrineBell=(from,to,previousDepth,depth)=>from===11&&to===12&&previousDepth<4&&depth===4;

// The paired leaves are cut from each original plate, not from a new asset.
export const ENTRY_SHORTCUT_GRILLE=Object.freeze([370,79,146,76]);
export const ALTAR_SHORTCUT_GRILLE=Object.freeze([810,383,98,45]);
export function drawShortcutGrille(g,source,rect,project,amount){
 if(amount<=0)return;
 const [sx,sy,sw,sh]=rect,[x,y]=project(sx,sy),[right,bottom]=project(sx+sw,sy+sh);
 const w=right-x,h=bottom-y,half=sw/2,door=w*(.5-.35*amount);
 g.save();
 const opening=g.createLinearGradient(0,y,0,bottom);
 opening.addColorStop(0,'#100d15');opening.addColorStop(.57,'#1d1319');opening.addColorStop(1,'#815233');
 g.fillStyle=opening;g.fillRect(x,y,w,h);
 g.drawImage(source,sx,sy,half,sh,x,y,door,h);
 g.drawImage(source,sx+half,sy,half,sh,right-door,y,door,h);
 g.fillStyle='#d6a469';g.fillRect(x+door,bottom-1,Math.max(0,w-2*door),1);
 g.restore();
}
