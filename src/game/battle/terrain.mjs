// The fox-approach encounter pool is also used outdoors. The return scene,
// not the enemy ID or pool name, determines the battle background.
export function battleTerrainFor({foxReturn,caveReturn}={}){
 return caveReturn?'cave':foxReturn?'fox-shrine':'grassland';
}
