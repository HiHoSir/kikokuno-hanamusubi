// On the field this is one landmark. The only playable contact is at its foot;
// the 428-step sequence is a separate map, not an exposed height-ramp edge.
export const FOX_FIELD_APPROACH=Object.freeze({x:40,entry:10,returnY:11,topY:7*32+20,footY:11*32,topLevel:2});
const C=40*32+16;
function fill(c,pts,col){c.fillStyle=col;c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);c.closePath();c.fill()}
export function drawFoxStairs(c,landscape,cam,zoom,visible){
 const P=(x,y)=>{const p=landscape.project(x,y,cam,zoom);return p&&[Math.round(p.x),Math.round(p.y)]};
 const stone=['#9b9682','#a7a294','#8b8d7b','#b5aa94','#a19d8c','#8c907c'];
 const riser=['#4f554b','#626557','#575f52','#69695b','#4e574b'];
 const moc=['#69734d','#7b7951','#59674a'];
 const {footY,topY,topLevel}=FOX_FIELD_APPROACH;
 const topRelief=topY-30*topLevel;
 const base=P(C,footY),top=P(C,topRelief);if(!base||!top)return;
 if(base[1]<137||top[1]>560||Math.max(base[0],top[0])<-40||Math.min(base[0],top[0])>visible+40)return;
 // Barrier-free low landing ends right where the first visible riser starts.
 // Each strip is projected from its position; they converge with the field camera.
 const lin=(i)=>footY-(footY-topRelief)*i/32;
 for(let i=31;i>=0;i--){
  const a=lin(i),b=lin(i+1);
  const w=14+(i%11===4?1:0)+(i<2?2:0)+(i>27?1:0);
  const qu=(x1,y1,x2,y2,col)=>{const p=[P(x1,y1),P(x2,y1),P(x2,y2),P(x1,y2)];if(p.every(Boolean))fill(c,p,col)};
  qu(C-w-2,b,C+w+2,a,'#3c463b');
  qu(C-w,b,C+w,b+(a-b)*.59,stone[i%stone.length]);
  qu(C-w,b+(a-b)*.58,C+w,a,riser[i%riser.length]);
  qu(C-w+1,b,C+w-1,b+(a-b)*.12,'#b7af9a');
  const seam=C+((i*7)%12-6);
  qu(seam,b+.3,seam+.65,b+(a-b)*.55,'#696859');
  if(i%5!==3){const x=i%2?C-w+1:C+w-5;qu(x,b+.8,x+3+(i%3),b+(a-b)*.48,moc[i%3]);}
 }
}
