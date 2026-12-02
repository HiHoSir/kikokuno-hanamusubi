import {CAVE_TILE as TILE} from '../../../data/maps/cave/floors.mjs?v=guardian-1-tunnel-puzzle-1-tunnel-floors-1';

export const CAVE_DARK='#090d13';
const DARK=[9,13,19];

function canvas(width,height){
 const surface=document.createElement('canvas');
 surface.width=width;
 surface.height=height;
 return surface;
}

function pixels(art){
 const ctx=canvas(art.width,art.height).getContext('2d',{willReadFrequently:true});
 ctx.drawImage(art,0,0);
 return ctx.getImageData(0,0,art.width,art.height).data;
}

// The exploration preview's directed cliff faces use the same logical grid
// as collision. A separate translucent layer carries the foreground rim.
export function createCaveTerrain({grid,exit,portals},floorArt,cliffArt){
 const columns=grid[0].length,rows=grid.length;
 const width=columns*TILE,height=rows*TILE;
 const ground=canvas(width,height),rim=canvas(width,height);
 const groundCtx=ground.getContext('2d'),rimCtx=rim.getContext('2d');
 const surface=groundCtx.createImageData(width,height),contact=rimCtx.createImageData(width,height);
 const floor=pixels(floorArt),cliff=pixels(cliffArt);
 // Mirror the rock sample at each boundary so strata join without a cut.
 function fold(value,span){
   const offset=Math.floor(Math.abs(value))%(2*span);
   return offset<span?offset:2*span-1-offset;
 }
 function rockLight(x,y){
   const i=(fold(y,cliffArt.height)*cliffArt.width+fold(x,cliffArt.width))*4;
   return .30*cliff[i]+.56*cliff[i+1]+.14*cliff[i+2];
 }
 const southMouths=portals?portals.map(({exit})=>exit[0]):
   exit?[exit[0]-1,exit[0],exit[0]+1]:[];
 const tileOpen=(x,y)=>Number(grid[y]?.[x]==='.'||(y>=rows&&southMouths.includes(x)));
 for(let row=0;row<height;row++)for(let col=0;col<width;col++){
   const x=col+.5,y=row+.5;
   const u=x/TILE-.5,v=y/TILE-.5;
   const tx=Math.floor(u),ty=Math.floor(v),fx=u-tx,fy=v-ty;
   const a=tileOpen(tx,ty),b=tileOpen(tx+1,ty);
   const c=tileOpen(tx,ty+1),d=tileOpen(tx+1,ty+1);
   const occupancy=(a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy;
   const score=occupancy-.5-.044*Math.sin(x*.123+y*.036)
     -.027*Math.sin(y*.239-x*.054)-.014*Math.sin(x*.347+y*.201);
   const source=((row%floorArt.height)*floorArt.width+col%floorArt.width)*4;
   const pixel=(row*width+col)*4;
   surface.data[pixel+3]=255;
   if(score>=0){
     const edge=Math.min(1,score/.23);
     const shade=.59+.41*edge;
     // Compress the vertical grain into low stone shelves on the walking surface.
     const grain=rockLight(x*1.15+y*.42,y*3.4);
     const relief=(grain-76)*(.34+.18*(1-edge));
     for(let channel=0;channel<3;channel++)
       surface.data[pixel+channel]=(floor[source+channel]+relief)*shade;
     continue;
   }
   const gx=((b-a)*(1-fy)+(d-c)*fy)/TILE;
   const gy=((c-a)*(1-fx)+(d-b)*fx)/TILE;
   const grade=Math.hypot(gx,gy);
   const distance=grade>0?-score/grade:Infinity;
   const side=grade>0?Math.max(0,Math.min(1,(Math.abs(gx)/grade-.23)/.18)):0;
   const south=gy<0?1-side:0;
   const depth=(gy<0?4:27)*(1-side)+23*side;
   if(distance>=depth){
     surface.data.set(DARK,pixel);
     continue;
   }
   const edgeX=x+distance*gx/grade,edgeY=y+distance*gy/grade;
   const along=edgeX*(1-side)+edgeY*side;
   const mineral=rockLight(along*1.8,240+distance*2.1);
   const bevel=distance<2?9:0;
   const shade=(1-(distance/depth)**2)*(.85-.14*gx/grade)*(1-.19*south);
   const foreground=south>=.5||distance<7;
   for(let channel=0;channel<3;channel++){
     const color=DARK[channel]+shade*(mineral*.86+bevel);
     surface.data[pixel+channel]=color;
     if(foreground)contact.data[pixel+channel]=color;
   }
   if(foreground)contact.data[pixel+3]=255;
 }
 groundCtx.putImageData(surface,0,0);
 rimCtx.putImageData(contact,0,0);
 return {ground,rim};
}

export function drawCaveRim(ctx,rim,x,y){
 // Draw only lip pixels beside the actor at or in front of their feet.
 const col=Math.max(0,Math.floor(x/TILE)-1)*TILE;
 const row=Math.max(0,Math.floor(y/TILE))*TILE;
 const width=Math.min(3*TILE,rim.width-col);
 const height=Math.min(2*TILE,rim.height-row);
 if(width>0&&height>0)ctx.drawImage(rim,col,row,width,height,col,row,width,height);
}
