// Inventory rewards use the shared one-time discovery rules.
export const CAVE_WHITE_SEAL='cave-white-seal';
export const CAVE_BLACK_SEAL='cave-black-seal';
export const TUNNEL_GATE_FIND='mountain-tunnel-gate';
export const CAVE_FINDS={
 [TUNNEL_GATE_FIND]:{message:'三つの石が鳴り、岩戸が開いた！'},
 [CAVE_WHITE_SEAL]:{message:'白い石が沈んだ。奥で何かがきしんだ。'},
 [CAVE_BLACK_SEAL]:{message:'黒い石が沈み、岩壁の奥で抜け道が開いた！'},
 'cave-sealed-passage':{item:'dango'},
 'tunnel-east-inscription-cache':{item:'onigiri'},
 'tunnel-west-inscription-cache':{item:'onigiri'},
 'tunnel-east-lower-cache':{item:'dango'},
 'tunnel-west-lower-cache':{item:'dango'},
 'cave-entry-shelf':{item:'herb'},
 'cave-upper-passage':{item:'dango'},
 'cave-guardian-alcove':{item:'onigiri'}
};
