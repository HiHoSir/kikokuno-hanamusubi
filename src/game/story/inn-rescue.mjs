// World positions use the field's 32px grid. Indoor positions use the shared inn plan.
import {CAVE_TILE,MOUNTAIN_TUNNEL_FLOOR,CAVE_FLOORS} from '../../../data/maps/cave/floors.mjs';

const inns={
 village:{cell:[37,70],name:'鬼灯村',farewell:'その人、あんたの草履まで揃えていってね。ほら、上がり口にあるよ。'},
 shiomachi:{cell:[53,51],name:'潮待村',farewell:'濡れた着物も、浜風ですっかり乾いたよ。もう着ていける。'},
 kozuene:{cell:[56,35],name:'梢音村',farewell:'火鉢のそばに白湯があるよ。ひと口飲んで、手が温まってからお立ち。'}
};
export const VISITS_KEY='kikokuno-hanamusubi-visited-villages';
export function knownVillages(visits,scene){
 return Object.keys(inns).filter(id=>id==='village'||id===scene||Array.isArray(visits)&&visits.includes(id));
}
export function readVisits(storage){
 try{return knownVillages(JSON.parse(storage.getItem(VISITS_KEY)));}catch{return ['village'];}
}
export function nearestInn(visits,field,cave){
 let point=field&&[field.x/32-.5,field.y/32-.5];
 if(cave){
  const middle=CAVE_FLOORS[MOUNTAIN_TUNNEL_FLOOR].grid[0].length/2;
  point=cave.floor<MOUNTAIN_TUNNEL_FLOOR?[14,48]:cave.x/CAVE_TILE<middle?[46,14]:[59,21];
 }
 const distance=id=>Math.hypot(inns[id].cell[0]-point[0],inns[id].cell[1]-point[1]);
 return point?.every(Number.isFinite)?knownVillages(visits).sort((a,b)=>distance(a)-distance(b))[0]:'village';
}
export const innName=id=>inns[id].name;
export function rescueLocation(id){
 // At the foot of the middle futon, facing into the room.
 const position={x:416,y:320,face:1,inn:true,rescued:true};
 return id==='village'?{scene:'interiors',building:'inn-southeast',position}:{scene:id,position};
}
export function greetRescuedGuest(dialogue,id){
 dialogue.openLines([
  '宿の主人「目が覚めたかい。ここは'+inns[id].name+'の宿だよ。」',
  '宿の主人「通りがかりの旅人が、倒れていたあんたを背負ってきてね。夜明けまで枕元にいてくれたよ。」',
  '宿の主人「'+inns[id].farewell+'」'
 ]);
}
