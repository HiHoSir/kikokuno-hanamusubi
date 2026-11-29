import {TUNNEL_GATE_FIND} from '../../../data/maps/cave/finds.mjs?v=guardian-1-tunnel-puzzle-1';
import {CAVE_TILE as TILE} from '../../../data/maps/cave/floors.mjs?v=cave-maps-1-stair-links-1-exploration-1-maze-2-stairs-2-tunnel-puzzle-1-tunnel-floors-1';
import {drawStairwell,drawAscent} from './stair-art.mjs?v=cave-visual-1-stair-links-1-guardian-1-pair-1-stairs-2-rise-1-topdown-1-stone-1-side-2-tunnel-puzzle-1-tunnel-floors-1';
import {createCaveTerrain,drawCaveRim} from './terrain-art.mjs?v=cave-visual-1-guardian-1-mountain-tunnel-1-tunnel-puzzle-1-tunnel-floors-1';

export function createCaveMap(layout,{floorArt,wallArt,ledgeArt,crateArt}){
 const {ground,rim}=createCaveTerrain(layout,floorArt,wallArt);
 const paint=ground.getContext('2d');
 const objects=[];
 for(const {kind,origin:[col,row],id,rune,sequence} of layout.features){
  const x=col*TILE,y=row*TILE;
  switch(kind){
   case 'down':
    drawStairwell(paint,col,row);
    break;
   case 'up':
    drawAscent(paint,col,row);
    break;
   case 'tunnel-gate':
    objects.push({id:TUNNEL_GATE_FIND,depth:y+TILE,draw:ctx=>{
     ctx.drawImage(wallArt,0,0,TILE,TILE+14,x,y-14,TILE,TILE+14);
     ctx.fillStyle='#131b22';
     ctx.fillRect(x+TILE/2-1,y-14,2,TILE+14);
     ctx.fillRect(x,y+TILE-3,TILE,3);
    }});
    break;
   case 'tunnel-rune':
    objects.push({depth:y+TILE/2,draw:(ctx,foundItems,progress)=>{
     ctx.drawImage(ledgeArt,x,y+TILE/2-ledgeArt.height);
     ctx.fillStyle=progress>=sequence||foundItems.includes(TUNNEL_GATE_FIND)?'#fff3a2':rune.color;
     ctx.font='bold 14px sans-serif';
     ctx.textAlign='center';
     ctx.fillText(rune.name[0],x+TILE/2,y+3);
    }});
    break;
   case 'seal':
   case 'inscription':
    objects.push({depth:y+TILE/2,draw:(ctx,foundItems)=>{
     const lit=kind==='seal'&&foundItems.includes(id);
     ctx.drawImage(ledgeArt,x,y+TILE/2-ledgeArt.height);
     ctx.fillStyle=kind==='inscription'?'#72878a':id==='cave-white-seal'?'#dddfcc':'#6d80a0';
     ctx.fillRect(x+19,y-14,10,9);
     ctx.fillStyle=lit?'#ffffa9':'#2b3944';
     ctx.fillRect(x+22,y-12,4,5);
    }});
    break;
   case 'cache':
    objects.push({id,depth:y+TILE/2,draw:ctx=>ctx.drawImage(crateArt,x+TILE/2-crateArt.width/2,y+TILE/2-crateArt.height)});
    break;
   case 'drop':
    paint.drawImage(ledgeArt,x,y+TILE+12-ledgeArt.height);
    paint.fillStyle='#a09673';
    paint.fillRect(x+16,y+26,16,2);
    paint.fillRect(x+20,y+30,8,2);
    break;
   case 'ledge':
    objects.push({depth:y+TILE,draw:ctx=>ctx.drawImage(ledgeArt,x,y+TILE-ledgeArt.height)});
    break;
  }
 }
 return {
  width:ground.width,height:ground.height,
  draw(ctx,x,y,actors,foundItems,progress){
   ctx.drawImage(ground,0,0);
   for(const item of [...objects,...actors].sort((a,b)=>a.depth-b.depth))if(!foundItems.includes(item.id))item.draw(ctx,foundItems,progress);
   drawCaveRim(ctx,rim,x,y);
  }
 };
}
