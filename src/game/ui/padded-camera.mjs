// World coordinates; zoom, collision and map dimensions are unchanged.
// Small scenes remain centred. Larger scenes can scroll up to a quarter
// of the visible span outside their authored bounds.
export function paddedCameraStart(world,view,desired){
 if(world<=view)return (world-view)/2;
 const margin=view/4;
 return Math.max(-margin,Math.min(world-view+margin,desired));
}
