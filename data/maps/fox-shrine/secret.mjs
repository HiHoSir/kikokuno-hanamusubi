// The shelf east of the shrine is physically present in the field. It is not
// linked to an ordinary landmark: only the underground branch may enter it.
export const MURAL_SEGMENT=11;
export const PASSAGE_SEGMENT=14;
export const PASSAGE_LENGTH=162;
export const muralHatchPoint=len=>Math.round(len*.54);
export const atMuralHatch=({i,x},len)=>i===MURAL_SEGMENT&&Math.abs(x-muralHatchPoint(len))<=46;
const center=(x,y)=>Object.freeze([x*32+16,y*32+16]);
export const OVERLOOK_ENTRY=center(46,4);
export const OVERLOOK_CHEST=center(48,2);
export const OVERLOOK_CELLS=Object.freeze([[46,4],[47,4],[48,4],[46,3],[47,3],[48,3],[46,2],[47,2]].map(p=>center(...p)));
export const isOverlookPoint=(x,y)=>OVERLOOK_CELLS.some(([a,b])=>a===x&&b===y);
const vectors=[[0,32],[0,-32],[32,0],[-32,0]];
export function overlookAction({x,y,row}){
 const [dx,dy]=vectors[row]??[0,0];
 const facing=([a,b])=>x+dx===a&&y+dy===b;
 if(x===OVERLOOK_ENTRY[0]&&y===OVERLOOK_ENTRY[1]||facing(OVERLOOK_ENTRY))return 'hatch';
 return facing(OVERLOOK_CHEST)?'chest':null;
}
export const FOX_ARMOR_CACHE=Object.freeze({id:'fox-overlook-cache',equipment:'fox-charm-armor'});

// The old find ID stays valid for existing saves. Its ownership does not mark
// the expanded chest as empty: returning players can collect the missing gear.
export const FOX_SET_CACHE=Object.freeze({
 id:'fox-overlook-set',
 equipmentSet:Object.freeze(['fox-charm-sword',FOX_ARMOR_CACHE.equipment,'fox-charm-helm','fox-charm-gaiters'])
});
