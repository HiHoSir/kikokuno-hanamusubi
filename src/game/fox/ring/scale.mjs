// Project perceived body height against each shot's architecture in the 768px canvas.
const ranges={1:[394,505,54,78],2:[378,455,102,118],6:[380,505,73,116],7:[360,505,75,117]};
export function projectHero(id,y){
 const [nearDoor,nearCamera,hDoor,hCamera]=ranges[id]??[0,1,118,118];
 const t=Math.max(0,Math.min(1,(y-nearDoor)/(nearCamera-nearDoor)));
 const visibleHeight=hDoor+(hCamera-hDoor)*t;
 // Actual opaque standing pixels: row 19 through feet at 106, same atlas/anchor.
 return {visibleHeight,scale:visibleHeight/87};
}
