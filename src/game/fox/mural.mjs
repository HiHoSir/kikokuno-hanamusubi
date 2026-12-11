export const FOX_MURAL_KEY='kikokuno-hanamusubi-fox-friendship-scroll-torn';
export function readFoxMural(storage=globalThis.localStorage){
 try{return storage?.getItem(FOX_MURAL_KEY)==='1';}catch{return false;}
}
export function writeFoxMural(torn,storage=globalThis.localStorage){
 if(torn)storage.setItem(FOX_MURAL_KEY,'1');
 else storage.removeItem(FOX_MURAL_KEY);
}

const placements=Object.freeze({
 3:Object.freeze([{id:'conflict',center:.5}]),
 7:Object.freeze([{id:'friendship',center:.5}]),
 11:Object.freeze([{id:'bond',center:.5},{id:'forgotten',center:.132}])
});
const empty=Object.freeze([]);
export const muralPlacements=i=>placements[i]??empty;

const cutAt=1.55;
const smooth=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u);};
export function createMuralEffect(torn){
 let elapsed=null,age=1;
 return {tick(segment,progress,dt,reduced=false){
  if(segment!==7){elapsed=null;age=1;return {shadow:0,torn,age,changed:false};}
  let changed=false;
  if(torn)age=Math.min(1,age+dt);
  else {
   // Arm while the scroll and the adjacent wall are already on screen, still
   // several steps ahead of the player. No controls or encounters are paused.
   if(progress<105)elapsed=null;
   if(elapsed===null&&progress>=145&&progress<=390){
    // A battle return may start inside this window. Lead in from the current
    // distance rather than replaying the shadow at the edge of the reveal.
    elapsed=Math.min(1.49,(progress-145)/144);
   }
   if(elapsed!==null){
    elapsed+=dt;
    if(elapsed>=cutAt||reduced){torn=true;changed=true;age=reduced?1:0;}
   }
  }
  const shadow=torn||elapsed===null?0:.83*smooth(elapsed/.36)*(1-smooth((elapsed-.70)/.46));
  return {shadow,torn,age:torn?age:0,changed};
 }};
}

export const muralFiles=Object.freeze({
 muralWall:'scroll-gallery-wall-940x394.webp',
 conflict:'scroll-human-oni-340x170.webp',
 bond:'scroll-flower-rite-420x165.webp',
 forgotten:'scroll-forgotten-foxes-156x122.webp',
 friendship:'scroll-human-fox-420x165.webp',
 tornFriendship:'scroll-human-fox-torn-420x165.webp',
 foxShadow:'shadow-nine-tail-soft-360x198.webp'
});
const flecks=Array.from({length:20},(_,i)=>({
 x:.34+i%7*.067,y:.22+i%5*.115,dx:(i%9-4)*14,dy:-44+(i%7)*6,w:1+i%3
}));
export function drawMuralWall(g,art,segment,worldWidth,cam,fx){
 const murals=muralPlacements(segment);
 if(!murals.length)return false;
 g.imageSmoothingEnabled=false;
 g.drawImage(art.muralWall,-cam,0,worldWidth,394);
 for(const {id,center} of murals){
  const friendship=id==='friendship',visible=friendship&&fx.torn?art.tornFriendship:art[id];
  const x=Math.round(worldWidth*center-cam-visible.width/2),y=Math.round(152-visible.height/2);
  g.drawImage(visible,x,y);
  if(!friendship)continue;
  if(fx.shadow>0){
   g.save();
   g.beginPath();g.rect(-cam,50,worldWidth,206);g.clip();
   g.globalCompositeOperation='multiply';g.globalAlpha=fx.shadow;
   g.drawImage(art.foxShadow,x-48,y-8);
   g.restore();
  }
  if(fx.torn&&fx.age<.78){
   const t=fx.age;
   g.save();g.globalAlpha=1-smooth(t/.78);g.fillStyle='#dcb480';
   for(const f of flecks){
    g.fillRect(Math.round(x+f.x*visible.width+f.dx*t),
      Math.round(y+f.y*visible.height+f.dy*t+152*t*t),f.w,1+f.w);
   }
   g.restore();
  }
 }
 return true;
}
