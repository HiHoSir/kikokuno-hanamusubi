// Bake the bath at map load. Water and steam share a loop and a still first frame.
export function hotSpringFrames(width,height,art){
  const rock=document.createElement('canvas');
  rock.width=art.rock.width;
  rock.height=art.rock.height;
  const source=rock.getContext('2d');
  source.drawImage(art.rock,0,0);
  const stone=source.getImageData(0,0,rock.width,rock.height).data;
  const water=document.createElement('canvas');
  water.width=art.water.width;
  water.height=art.water.height;
  const wc=water.getContext('2d');
  wc.drawImage(art.water,0,0);
  const waves=wc.getImageData(0,0,water.width,water.height).data;
  const frames=[];
  for(let frame=0;frame<16;frame++){
    const canvas=document.createElement('canvas');
    canvas.width=width;
    canvas.height=height;
    const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(width,height);
    const phase=2*Math.PI*frame/16;
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      // Rounded masonry, with small variations along the inside and outside faces.
      const dx=Math.abs(x-width/2)-width/2+18,dy=Math.abs(y-height/2)-height/2+18;
      const edge=18-Math.hypot(Math.max(0,dx),Math.max(0,dy))-Math.min(0,Math.max(dx,dy));
      const side=dx>dy;
      const along=side?y:x;
      const rough=1.3*Math.sin(along*.23)+.8*Math.cos(along*.39);
      if(edge<1.8+rough)continue;
      const inner=edge-13-rough;
      const i=(y*width+x)*4;
      let red,green,blue;
      if(inner<0){
        const course=along+3*Math.sin(along/12)+edge*.28+(x>width/2&&side?11:0);
        const joint=((course%28)+28)%28;
        const sx=35+Math.floor((along+Math.floor(course/28)*3)%23);
        const sy=15+Math.floor(edge*.78);
        const sample=(sy*rock.width+sx)*4;
        const light=(joint<1.8?.57:1)*(edge<4?.73:inner>-3?.67:1);
        red=stone[sample]*light;
        green=stone[sample+1]*light;
        blue=stone[sample+2]*light;
      }else{
        const shallow=Math.max(0,1-inner/20);
        const wx=(x+Math.round(3*Math.sin(y/16+phase))+32)%32;
        const wy=(y%32)+32*Math.floor(frame/4);
        const ripple=(waves[(wy*water.width+wx)*4+1]-160)*.32;
        red=47+shallow*60+ripple;
        green=129+shallow*35+ripple;
        blue=132+shallow*14+ripple;
        // Three thin veils bend and dissipate over the basin.
        let mist=0;
        for(const [cx,cy,offset] of vents){
          const rise=(cy*height-y)/37;
          if(rise<=0||rise>=1)continue;
          const center=cx*width+9*Math.sin(phase+rise*5+offset)+7*rise;
          const drift=(x-center)/(4+8*rise);
          mist+=.35*Math.exp(-drift*drift)*Math.sin(Math.PI*rise)*
            (.72+.28*Math.cos(phase+offset-rise*6));
        }
        red+=(222-red)*mist;
        green+=(237-green)*mist;
        blue+=(229-blue)*mist;
      }
      pixels.data.set([red,green,blue,255],i);
    }
    ctx.putImageData(pixels,0,0);
    frames.push(canvas);
  }
  return frames;
}
const vents=[[.26,.66,.4],[.56,.53,2.1],[.76,.74,4]];
