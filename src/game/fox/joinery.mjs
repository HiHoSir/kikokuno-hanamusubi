export const SIDE_GATE_OPENING=148, SIDE_GATE_SILL_Y=254, SIDE_LANE_Y=323;
// Coordinates on the adopted atlas, not travel/collision coordinates.
export const JOINERY_ATLAS=Object.freeze({
 frame:Object.freeze({x:0,y:0,width:250,height:148,opening:148,threshold:123}),
 corner:Object.freeze([250,0,63,148]),
 lattice:Object.freeze([320,0,14,62]),
 deck:Object.freeze([345,0,107,40]),
 wall:Object.freeze([320,65,144,78])
});
export const joineryFrame=gate=>gate===1?'roofed':'integrated';

// Only the wall bays to either side stretch to accommodate the different
// corridor lengths. The column, lantern, doorway and threshold stay 1:1.
export function sideGateProjection(worldWidth,branchX){
 const half=98,left=360-half,right=360+half;
 return x=>x<left?x/left*(branchX-half):
  x<=right?branchX-360+x:
   branchX+half+(x-right)/(720-right)*(worldWidth-branchX-half);
}
export function drawJoinedSide(g,side,atlas,worldWidth,branchX,cam,amount){
 const dy=19;
 const project=sideGateProjection(worldWidth,branchX);
 g.imageSmoothingEnabled=false;
 for(const [from,to] of [[0,262],[262,458],[458,720]]){
  const x=project(from)-cam,w=project(to)-project(from);
  g.save();g.translate(0,dy);g.scale(1,-1);
  g.drawImage(side,from,0,to-from,dy,x,0,w,dy);
  g.restore();
  g.drawImage(side,from,0,to-from,348,x,dy,w,348);
 }
 // Sliding leaves reveal the drawn boards and rock within the opening.
 // No new rectangle or second doorway is painted over the continuous floor.
 const opening=SIDE_GATE_OPENING,span=opening*(1-Math.max(0,Math.min(1,amount)))/2;
 if(span>.5){
  const x=branchX-cam-opening/2;
  for(const left of [x,x+opening-span]){
   for(let n=0;n<6;n++)
    g.drawImage(atlas,...JOINERY_ATLAS.lattice,left+n*span/6,91+dy,span/6,145);
   g.fillStyle='#6e301f';g.fillRect(left,91+dy,span,3);g.fillRect(left,SIDE_GATE_SILL_Y-3,span,3);
  }
 }
}

export function drawCornerMark(g,atlas,offset=0){
 g.imageSmoothingEnabled=false;
 g.drawImage(atlas,...JOINERY_ATLAS.wall,46,117+offset,108,59);
 g.drawImage(atlas,...JOINERY_ATLAS.corner,16,70+offset,47,111);
}
