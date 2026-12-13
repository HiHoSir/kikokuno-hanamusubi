export const W=384,H=216,D=.78,N=428,END=N*D,START=5.43,F=261;
const L=[28,67,119,179,245,302,359,399],K=Math.cos(13.8*Math.PI/180),S=Math.sin(13.8*Math.PI/180);
export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const h=n=>(n-L.reduce((s,x)=>s+clamp(n-x,0,3),0))*.23;
export const stairY=z=>h(clamp(Math.floor(z/D+1e-5),0,N));
export const smoothY=z=>{const n=clamp(z/D,0,N),i=Math.floor(n);return h(i)+(h(Math.min(N,i+1))-h(i))*(n-i)};
export const halfWidth=z=>2.45+.16*Math.sin(Math.floor(z/D)*.26)+.12*Math.sin(Math.floor(z/D)*.087);
export const eyeAt=(z,x=0)=>({z,x,y:smoothY(z)+1.68});
export const cameraFor=p=>eyeAt(Math.max(0,p.z-5.43),p.x*.12);
export function project(x,y,z,c){
 const a=y-c.y,b=z-c.z,d=Math.max(.14,b*K+a*S);
 return [Math.round(W*.5+F*(x-c.x)/d),Math.round(H*.47-F*(a*K-b*S)/d)];
}
export const sections=Object.freeze({base:START,fox:67*D+2.30-7.0,spring:179*D+2.30-7.3,rocks:359*D+2.70-6.0,top:END-18});
export function at(id){return {x:0,z:sections[id]??START,face:1,phase:0,moved:0}};
export function advance(p,dx,dz,dt,speed=1){
 dt=clamp(dt,0,.05);speed=clamp(speed,.55,1.5);
 if(!dx&&!dz)return {...p,moved:0};
 const norm=Math.max(1,Math.hypot(dx,dz)),sz=(dz<0?2.75:2.5)*speed;
 const z=clamp(p.z+dz/norm*sz*dt,START,END),cap=halfWidth(z)-.42;
 const x=clamp(p.x+dx/norm*2.05*speed*dt,-cap,cap);
 const moved=Math.hypot(x-p.x,z-p.z);
 // One neutral–stride–neutral–stride cycle per world-space stride length.
 // The slider changes how fast we travel, not how many frames we take per metre.
 const stride=Math.abs(dz)>=Math.abs(dx)?1.32:1.13;
 return {z,x,moved,face:Math.abs(dz)>=Math.abs(dx)?(dz>0?1:0):(dx>0?2:3),phase:(p.phase+moved/stride)%1};
}
export const frameFor=p=>p.moved<1e-6?0:[0,1,0,2][Math.floor(p.phase*4)%4];
