import {createCaveTerrain} from '../cave/terrain-art.mjs?v=cave-rock-strata-1';
export async function loadPassageArt(root){
 const load=async name=>{const img=new Image();img.src=new URL(name,root);await img.decode();return img;};
 const [floor,cliff]=await Promise.all(['assets/cave/floor-material-atlas.png',
  'assets/waterfall/cliff-face-724x543.png'].map(load));
 const grid=Array.from({length:15},(_,y)=>Array.from({length:30},(_,x)=>
  x>=12&&x<=17&&y>=3&&y<=13&&!(x===12&&[3,4,12,13].includes(y))&&!(x===17&&[3,4,12,13].includes(y))?'.':'#').join(''));
 return createCaveTerrain({grid},floor,cliff).ground;
}
function stair(ctx,y,flip){
 ctx.save();ctx.translate(342,y);
 if(flip){ctx.translate(0,28);ctx.scale(1,-1);}
 const box=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
 box('#202b33',0,0,36,28);box('#718082',1,1,34,26);box('#444e59',3,3,30,22);box('#171d25',5,4,26,20);
 ['#35424d','#46545c','#616f74','#798688','#9aa4a0'].forEach((shade,i)=>{
  box(shade,5,4+i*4,26,3);
  box(i>2?'#bbc0b1':'#64727a',6,4+i*4,14,1);
 });
 ctx.restore();
}
export function drawPassage(ctx,bg){
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(bg,0,0,720,360);
 stair(ctx,82,false);
 stair(ctx,278,true);
}
