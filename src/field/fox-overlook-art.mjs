import {OVERLOOK_ENTRY,OVERLOOK_CHEST} from '../../data/maps/fox-shrine/secret.mjs';

// Small integer-pixel overlays drawn in the exact field projection. Their
// adjusted feet are sorted against the landscape and party just like scenery.
function painter(ctx,x,y,w,h,draw){
 ctx.save();ctx.translate(Math.round(x),Math.round(y));
 ctx.scale(w/24,h/20);ctx.imageSmoothingEnabled=false;
 draw((color,a,b,c,d)=>{ctx.fillStyle=color;ctx.fillRect(a,b,c,d);});
 ctx.restore();
}
function hatch(f){
 f('#36413d',0,16,24,4);f('#48474d',1,7,22,12);f('#687078',2,6,20,10);
 f('#a8a69b',3,7,18,1);f('#171c24',4,9,16,8);
 for(let y=10;y<17;y+=2){f('#626671',5,y,14,1);f('#888589',5,y,3,1);}
 f('#707377',2,8,2,10);f('#838183',20,8,2,10);
 f('#b0a18e',2,8,1,6);f('#c2aa90',20,8,1,6);
}
function chest(f,open){
 f('#35323b',0,17,24,3);f('#342025',1,8,22,11);
 f('#855439',2,9,20,8);f('#b78350',2,9,20,2);
 for(const x of [3,7,12,17,20])f('#68412e',x,11,1,6);
 f('#dbad60',2,11,2,6);f('#cca15e',20,11,2,6);
 if(open){
  f('#3b222c',2,3,20,8);f('#945742',3,3,18,5);
  f('#c18460',4,3,16,1);f('#1d1820',4,8,16,3);
 }else{
  f('#4e2b2d',1,7,22,4);f('#80533c',3,4,18,4);
  f('#c58a53',4,4,16,1);f('#9c6745',2,7,20,2);
  f('#e1b466',10,8,4,6);f('#62412e',11,11,2,2);
 }
}
export function foxOverlookProps(cacheTaken){
 const prop=([x,y],width,height,draw)=>({x:x-width/2,y:y+12-height,foot:y+12,width,height,draw});
 return [
  prop(OVERLOOK_ENTRY,27,17,(c,x,y,w,h)=>painter(c,x,y,w,h,hatch)),
  prop(OVERLOOK_CHEST,24,20,(c,x,y,w,h)=>painter(c,x,y,w,h,f=>chest(f,cacheTaken())))
 ];
}
