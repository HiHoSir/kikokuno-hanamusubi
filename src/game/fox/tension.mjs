// Visual-only timing. It never consumes battle RNG or contributes to movement.
const stages=Object.freeze({none:0,outer:1,middle:2,inner:3,quiet:3,altar:4});
export function shrineMood(segment){
 if(segment>=2&&segment<=4)return 'outer';
 if(segment>=5&&segment<=8)return 'middle';
 if(segment>=9&&segment<=10)return 'inner';
 if(segment===11)return 'quiet';
 if(segment===12||segment===13)return 'altar';
 return 'none';
}

export function createShrineTension(initial,seen=0){
 let mood=shrineMood(initial),beat=Infinity,time=0;
 let deepest=Math.max(stages[mood],Number.isInteger(seen)&&seen>=0&&seen<=4?seen:0);
 return {
  get deepest(){return deepest;},
  tick(segment,dt){
   const elapsed=Math.max(0,Math.min(.1,Number(dt)||0));
   time+=elapsed;beat+=elapsed;
   const next=shrineMood(segment);
   if(next!==mood){
    beat=stages[next]>deepest&&next!=='quiet'?0:Infinity;
    deepest=Math.max(deepest,stages[next]);
    mood=next;
   }
   return {mood,beat,time};
  }
 };
}

const settings=Object.freeze({
 outer:{radius:29,base:.125,amplitude:.10,duration:1.35,lag:.17,motes:0},
 middle:{radius:44,base:.15,amplitude:.19,duration:1.85,lag:.31,motes:1},
 inner:{radius:59,base:.175,amplitude:.25,duration:2.35,lag:.37,motes:3},
 altar:{radius:94,base:.205,amplitude:.29,duration:2.9,lag:.36,motes:5}
});
export function lightAt(mood,time,index,beat,reduced=false){
 const spec=settings[mood];
 if(!spec)return {alpha:0,radius:0,motes:0};
 if(reduced)return {alpha:spec.base*.65,radius:spec.radius,motes:0};
 const phase=(beat-.24-index*spec.lag)/spec.duration;
 const wave=phase>0&&phase<1?Math.sin(phase*Math.PI)**2:0;
 const breathing=(Math.sin(time*2.7+index*1.43)+.42*Math.sin(time*4.2+index))*.035;
 return {alpha:Math.min(.48,spec.base+breathing+wave*spec.amplitude),
  radius:spec.radius*(1+.19*wave),motes:spec.motes};
}

// Anchors are flame positions in each accepted source plate, ordered from the
// near/right end inward. Rendering projects them with exactly the map camera.
export const SHRINE_LIGHTS=Object.freeze({
 gallery:[[613,218],[369,218],[124,220]],
 corridor:[[780,233],[478,232]],
 grille:[[872,223],[386,226]],
 altar:[[1221,332],[928,312],[818,312]]
});

export function createShrineLightPainter(){
 const stamp=document.createElement('canvas');
 stamp.width=stamp.height=128;
 const g=stamp.getContext('2d');
 const glow=g.createRadialGradient(64,64,0,64,64,64);
 glow.addColorStop(0,'#ffdf9eff');glow.addColorStop(.21,'#ffbc6ac0');
 glow.addColorStop(.55,'#da672e42');glow.addColorStop(1,'#da672e00');
 g.fillStyle=glow;g.fillRect(0,0,128,128);
 return (ctx,anchors,project,frame,reduced,vw,floor)=>{
  if(!anchors||frame.mood==='none'||frame.mood==='quiet')return;
  ctx.save();ctx.globalCompositeOperation='screen';ctx.imageSmoothingEnabled=true;
  for(const [index,point] of anchors.entries()){
   const {x,y}=project(point);
   const {alpha,radius,motes}=lightAt(frame.mood,frame.time,index,frame.beat,reduced);
   if(x < -radius||x > vw+radius)continue;
   ctx.globalAlpha=alpha;
   ctx.drawImage(stamp,x-radius,y-radius,radius*2,radius*2);
   // A flatter patch lands on the wood/stone below the lamp. Keep it off the
   // traverser's sprite and outside the hidden passage and mural.
   const spread=radius*.82,reflectionY=typeof floor==='function'?floor(point):floor;
   ctx.globalAlpha=alpha*.48;
   ctx.drawImage(stamp,x-spread,reflectionY-8,spread*2,16);
   for(let j=0;j<motes;j++){
    const seed=index*3.13+j*1.79;
    const p=(frame.time*(.25+(j%3)*.035)+seed)%1;
    const dx=Math.sin(p*4+seed)*radius*.23-p*radius*.19;
    const dy=9-p*(23+radius*.26);
    ctx.fillStyle=j%2===0?'#ffd07c':'#ffb26b';
    ctx.globalAlpha=Math.sin(p*Math.PI)*(alpha*.63);
    ctx.fillRect(Math.round(x+dx),Math.round(y+dy),j%2===0?2:1,2);
   }
  }
  ctx.restore();
 };
}
