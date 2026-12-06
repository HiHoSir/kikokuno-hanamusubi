// Coordinates are relative to the native 227×212 pavilion artwork.
export function drawHandBathSteam(ctx,left,top,time){
  ctx.save();
  ctx.translate(left,top);
  const phase=time/1900;
  for(let i=0;i<3;i++){
    const rise=(phase+i/3)%1;
    const y=144-rise*32;
    const x=92+i*17+Math.sin(rise*7+i)*3;
    ctx.strokeStyle='rgba(244,245,219,'+(.48*Math.sin(Math.PI*rise))+')';
    ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.bezierCurveTo(x-6,y-4,x+5,y-7,x+2,y-12);
    ctx.stroke();
  }
  const ring=phase*2%1;
  ctx.strokeStyle='rgba(216,249,236,'+(.65*(1-ring))+')';
  ctx.lineWidth=1;
  ctx.beginPath();
  ctx.ellipse(91,148,2+8*ring,1+2*ring,0,0,2*Math.PI);
  ctx.stroke();
  ctx.restore();
}
