// Positions use the same 768x512 projection as the walkable hall.
export const FAMILY_WALK_MS=1250;
const raised=new Set(['recognize','rite','remember','hizuki','farewell']);
const after=new Set(['after','arrival','visit',...raised]);
export function hallActors(beat,elapsed,heroX){
 if(beat!=='before'&&!after.has(beat))return [];
 const onRight=heroX<=392;
 const foxX=onRight?457:309;
 const cast=[{id:'kyubi',x:foxX,y:412,frame:beat==='before'?0:raised.has(beat)?2:1}];
 if(beat==='before'||beat==='after')return cast;
 const ratio=Math.max(0,Math.min(1,elapsed/FAMILY_WALK_MS));
 const frame=ratio<1?[0,1,0,2][Math.floor(Math.max(elapsed,0)/135)%4]:0;
 for(const [id,offset,stop,entry] of [['elder',53,436,528],['satoko',90,453,549],['osumi',122,469,567]]){
  const x=foxX+(onRight?1:-1)*(offset*ratio+offset*.58*(1-ratio));
  cast.push({id,x,y:entry+(stop-entry)*ratio,frame,direction:1});
 }
 return cast;
}
