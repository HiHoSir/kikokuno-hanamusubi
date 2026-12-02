import {quiltTexture} from '../waterfall/texture-quilt.mjs';
import {trailDistance} from '../../../data/maps/forest/scene.mjs?v=woodland-floor';

export function paintForestFloor(ctx,map,art){
 const {width,height}=ctx.canvas;
 const image=art.meadow;
 ctx.drawImage(image,0,0);
 const source=ctx.getImageData(0,0,image.width,image.height);
 const floor=quiltTexture(source.data,image.width,image.height,width,height,
  {size:144,overlap:48,candidates:18,seed:73419});
 const frame=ctx.createImageData(width,height);
 // Sample trail distance on a coarse lattice, then interpolate so forest
 // shade follows the same forks and clearing as the walking geometry.
 const step=16,cols=Math.ceil(width/step)+1,rows=Math.ceil(height/step)+1;
 const light=new Float32Array(cols*rows);
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const x=i*step,y=j*step;
  const distance=trailDistance(x,y)+9*Math.sin(x/39+y/53);
  const edge=Math.max(0,Math.min(1,(distance-24)/85));
  light[j*cols+i]=.96-.42*edge+.045*Math.sin(x/83+y/47)*Math.cos(y/59);
 }
 for(let y=0;y<height;y++){
  const row=Math.floor(y/step)*cols,fy=y%step/step;
  for(let x=0;x<width;x++){
   const i=row+Math.floor(x/step),fx=x%step/step;
   const a=light[i]+(light[i+1]-light[i])*fx;
   const b=light[i+cols]+(light[i+cols+1]-light[i+cols])*fx;
   const v=a+(b-a)*fy,src=(y*floor.width+x)*4,dst=(y*width+x)*4;
   frame.data[dst]=floor.data[src]*v*.92;
   frame.data[dst+1]=floor.data[src+1]*v;
   frame.data[dst+2]=floor.data[src+2]*v*.94;
   frame.data[dst+3]=255;
  }
 }
 ctx.putImageData(frame,0,0);
}
