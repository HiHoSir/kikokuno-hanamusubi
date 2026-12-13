import {W,H,D,N,END,stairY,halfWidth,project,frameFor,clamp} from './walk.mjs';
const rng=(x,y=0)=>((Math.imul((x|0)+169,14526533)^Math.imul((y|0)+1207,1338559))>>>0)%1009/1008;
const colors=[[115,118,111],[129,124,113],[105,110,105],[138,131,117],[120,118,111]];
const hex=a=>'rgb('+a.map(Math.round).join(',')+')';
const blend=(a,b,t)=>a.map((v,i)=>v*(1-t)+b[i]*t);
const shade=(a,p)=>a.map(v=>Math.min(255,v*p));
const depth=(z,c)=>clamp((z-c.z-5)*.012,0,.73);
function paint(g,pts,c){g.fillStyle=c;g.beginPath();g.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)g.lineTo(...pts[i]);g.closePath();g.fill()}
function world(g,a,c,p){paint(g,a.map(x=>project(...x,c)),p)}
function line(g,a,c,co,w=1){g.strokeStyle=co;g.lineWidth=w;g.beginPath();g.moveTo(...project(...a[0],c));for(let i=1;i<a.length;i++)g.lineTo(...project(...a[i],c));g.stroke()}
const hills=[[[74,104,117],96],[[55,81,84],111],[[44,65,65],127]];
export function stage(g,c,layout,art,p,time){
 g.imageSmoothingEnabled=false;
 const sky=g.createLinearGradient(0,0,0,145);sky.addColorStop(0,'#49749c');sky.addColorStop(.78,'#9eada8');sky.addColorStop(1,'#a1a298');
 g.fillStyle=sky;g.fillRect(0,0,W,H);
 for(let i=0;i<hills.length;i++){
  const [color,y]=hills[i],pts=[];for(let x=0;x<=W+4;x+=4)pts.push([x,Math.round(y+11*Math.sin(x/(29+i*11)+i)+6*rng(x,i))]);
  paint(g,[...pts,[W,H],[0,H]],hex(color))
 }
 const sz=END+4.7,sy=stairY(END)+.11,[sx,sb]=project(-4.22,sy,sz,c),[ex]=project(4.22,sy,sz,c);
 const sp=art.honden,sw=Math.max(1,ex-sx),sh=Math.round(sw*sp.height/sp.width);
 icon(g,sp,sx,sb-sh,sw,sh,Math.min(.53,depth(sz,c)));
 if(sw<=11){g.fillStyle='#635f62';g.fillRect(sx+1,sb-3,sw-2,1);g.fillStyle='#8e6d5c';g.fillRect(sx+2,sb-2,sw-3,1)}
 const zn=c.z+.30,y0=stairY(c.z),yt=stairY(END);
 for(const s of [-1,1])world(g,[[s*2.38,y0-.17,zn],[s*29,y0-.47,zn],[s*29,yt-.43,END+5],[s*2.38,yt-.14,END+5]],c,'#32372a');
 world(g,[[-2.75,yt,END+7],[2.75,yt,END+7],[2.65,yt,END],[-2.65,yt,END]],c,'#85816b');
 const lo=Math.max(0,Math.floor(c.z/D)-1);
 for(let i=N-1;i>=lo;i--){
  const z=i*D,front=Math.max(z,c.z+.11),back=z+D+.005;
  if(back<=front)continue;
  const ds=z-c.z,y=stairY(z),ris=y-stairY(z-D),w=halfWidth(z),f=depth(z,c);
  const C=a=>hex(blend(a,[104,121,134],f));
  if(ds>51){
   world(g,[[-w,y,front],[w,y,front],[w,y,back],[-w,y,back]],c,C([114,115,107]));
   if(ris>.01)world(g,[[-w,y-ris,z],[w,y-ris,z],[w,y,z],[-w,y,z]],c,C([66,71,69]));
   continue
  }
  for(const s of [-1,1])world(g,[[s*w,y,front],[s*27,y-.22,front],[s*27,y-.22,back],[s*w,y,back]],c,C([49,53,40]));
  const cols=[-w,...[1,2,3,4,5].map(j=>w*(j-3)/3+(rng(i,j)-.5)*.32),w];
  for(let j=0;j<6;j++){
   const l=cols[j]+.016,r=cols[j+1]-.016,base=colors[Math.floor(rng(i,j+10)*4.99)];
   const zz=front+((rng(i,j+21)-.5)*.025);
   if(ris>.04&&ds>.17){
    world(g,[[l,y-ris+.014,zz],[r,y-ris+.014,zz],[r,y,zz],[l,y,zz]],c,C(shade(base,.62)));
    if(ds<18)world(g,[[l+.012,y-.068,zz-.004],[r-.012,y-.068,zz-.004],[r-.012,y-.025,zz-.004],[l+.012,y-.025,zz-.004]],c,C(shade(base,.35)));
   }
   world(g,[[l,y,zz],[r,y,zz],[r,y,back],[l,y,back]],c,C(base));
   if(ds>.16)world(g,[[l+.01,y,zz],[r-.01,y,zz],[r-.02,y,Math.min(back,zz+.036)],[l+.02,y,Math.min(back,zz+.036)]],c,C(shade(base,ds<16?1.43:1.16)));
   for(let k=0;k<(ds<12?4:1);k++){
    const px=l+(r-l-.09)*rng(i*11+j,k+17),pz=front+.1+rng(i*4+j,k+38)*.55,dx=Math.min(r-px,.03+rng(i+j,k+45)*.22);
    if(pz>back-.04||dx<.02)continue;
    world(g,[[px,y,pz],[px+dx,y,pz+.014],[px+dx*.72,y,pz+.063],[px,y,pz+.055]],c,C(k<2?[77,89,54]:shade(base,.88)));
   }
  }
 }
 const parts=[];
 for(const a of layout.all){
  const z=a.z;
  if(z<c.z+.32||z>c.z+103)continue;
  if(a.type==='bank'&&z>c.z+28)continue;
  parts.push(a)
 }
 parts.push({type:'hero',z:p.z,p});parts.sort((a,b)=>b.z-a.z);
 for(const a of parts){
  if(a.type==='hero'){hero(g,c,art.hizuki,p);continue}
  if(a.type==='water'){spring(g,c,layout.spring,time);continue}
  const {z,x,key,h,stretch,anchor}=a;
  const im=art[key],wid=h*im.width/im.height*stretch,y=stairY(z)-.10;
  const [l,b]=project(x-wid*anchor,y,z,c),[r]=project(x+wid*(1-anchor),y,z,c),[,t]=project(x,y+h,z,c);
  if(l>=W||r<=0||t>=H||b<=0||r-l<1||b-t<1)continue;
  if(a.type==='tree'&&z<c.z+17&&r-l>15){
   const [rx,ry]=project(x,y,z,c);
   g.fillStyle='#19211a65';g.beginPath();g.ellipse(rx,ry,Math.min(69,(r-l)*.32),Math.max(1,(r-l)*.055),0,0,7);g.fill()
  }
  icon(g,im,l,t,r-l,b-t,Math.min(.67,depth(z,c)*.92));
 }
}
function icon(g,img,l,t,w,h,mist){
 if(w<1||h<1||w>1800||h>1800)return;
 g.drawImage(img,l,t,w,h);
 // Tint is precomputed for sprite silhouettes, not a rectangular fog overlay.
 if(mist>.06&&img.fog){g.globalAlpha=mist;g.drawImage(img.fog,l,t,w,h);g.globalAlpha=1}
}
// Scale applies only to the displayed hero in this review build.
// One common source-sheet foot anchor (40,106) for all directions and frames.
export function heroRect(x,y){
 const scale=.625;
 return [x-Math.round(40*scale),y-Math.round(106*scale),Math.round(80*scale),Math.round(112*scale)];
}
function hero(g,c,img,p){
 const raw=stairY(p.z);const y=raw+(p.moved?Math.sin(p.phase*Math.PI*4)*.018:0);
 const [x,b]=project(p.x,y,p.z,c);
 const col=frameFor(p);
 g.fillStyle='#1318118d';g.beginPath();g.ellipse(x,b,11,3.2,0,0,7);g.fill();
 // The original sprite has one common feet anchor across all frames.
 g.drawImage(img,col*80,p.face*112,80,112,...heroRect(x,b));
}
export function spring(g,c,z,time){
 if(z-c.z<.8||z-c.z>37)return;
 const f=stairY(z)-.13,px=4.25;
 const pt=(t,l=0)=>[px+.08*t+.09*Math.sin(2.7*t)+l*.07,f+1.54-1.36*t,z-.20-.56*t];
 world(g,[[3.5,f,z-2.71],[4.05,f,z-3.14],[4.78,f,z-2.45],[5.16,f,z-1.18],[4.79,f,z-.60],[4.01,f,z-.55],[3.74,f,z-1.36]],c,'#193237');
 for(let lane=-2;lane<3;lane++)line(g,Array.from({length:15},(_,i)=>pt(i/14,lane)),c,'#487d85');
 for(let i=0;i<15;i++){
  const t=(time*(1.24+(i%4)*.16)+i*.121)%1;
  line(g,[pt(Math.max(0,t-.056),i%5-2),pt(t,i%5-2)],c,i%3===0?'#c2dfd5':'#80b9b9');
 }
 for(let i=0;i<6;i++){
  const t=(time*1.3+i*.23)%1,d=.16+t*.46,e=z-.94-.52*t-i*.033,x=4.35+.12*Math.sin(i*2.3);
  line(g,[[x-d,f+.04,e],[x-d*.43,f+.04,e-.08],[x+d*.68,f+.04,e-.12]],c,i%2?'#588483':'#8bb4ab')
 }
}
