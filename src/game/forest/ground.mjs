// Bake the trail and leaf litter once. All scenery and actors remain depth sorted.
export function paintForestFloor(ctx,map,art){
 const {width,height}=ctx.canvas;
 ctx.fillStyle=ctx.createPattern(art.grass,'repeat');
 ctx.fillRect(0,0,width,height);
 ctx.fillStyle='rgba(30,49,27,.28)';
 ctx.fillRect(0,0,width,height);
 const path=new Path2D();
 for(const [start,...turns] of map.trails){
  path.moveTo(...start);
  for(const point of turns)path.lineTo(...point);
 }
 ctx.lineCap='round';ctx.lineJoin='round';
 ctx.strokeStyle=ctx.createPattern(art.soil,'repeat');
 for(const [width,alpha] of [[154,.13],[111,.22],[82,.36],[53,.43]]){
  ctx.lineWidth=width;ctx.globalAlpha=alpha;ctx.stroke(path);
 }
 ctx.globalAlpha=1;
 let seed=96;
 const roll=n=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
 for(let i=0;i<1800;i++){
  const x=roll(width),y=roll(height),column=roll(6);
  ctx.drawImage(art.groundDetails,column*32,32,32,32,x,y,32,32);
 }
}
