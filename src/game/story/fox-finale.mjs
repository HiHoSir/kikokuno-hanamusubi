import {advanceStoryStage,readStoryStage} from './chapter-one.mjs?v=fox-finale-1';
export const FOX_BOSS_ID='shrine-shadow-fox';
export const FOX_FINALE_ZONE='fox-shrine-finale';
export function altarAction(stage,arrived){
 if(!arrived)return 'inactive';
 return ({fox:'boss',foxVictory:'ending',complete:'finished'})[stage]??'inactive';
}
const altarPosition=p=>p?.id===7&&Number.isFinite(p.x)&&p.x>=302&&p.x<=466&&Number.isFinite(p.y)&&p.y>=360&&p.y<=410;
export function foxBossRequest(position,at=Date.now()){
 if(!altarPosition(position))return null;
 return {enemyId:FOX_BOSS_ID,count:1,zone:FOX_FINALE_ZONE,at,foxPosition:{...position}};
}
export const isFoxBossRequest=request=>request?.enemyId===FOX_BOSS_ID&&request?.zone===FOX_FINALE_ZONE&&request?.count===1&&altarPosition(request.foxPosition);
export function applyFoxBattleOutcome(request,outcome,storage=globalThis.localStorage){
 if(outcome!=='victory'||!isFoxBossRequest(request)||altarAction(readStoryStage(storage),true)!=='boss')return false;
 advanceStoryStage('foxVictory',storage);
 return readStoryStage(storage)==='foxVictory';
}
export function finishFoxEnding(storage=globalThis.localStorage){
 if(altarAction(readStoryStage(storage),true)!=='ending')return false;
 advanceStoryStage('complete',storage);
 return readStoryStage(storage)==='complete';
}

export const foxEndingLines=Object.freeze([
 ["", "石畳に、小さな狐が身を伏せている。緋月は刀を納めた。","after"],
 ["緋月", "また来てもいい？　今度は、花を持って。","after"],
 ["", "緋月は祭壇に二枝の花を置き、その茎を結ぶ。花結びの儀が始まる。","rite"],
 ["緋月", "忘れていたぶんまで、これから一緒にいられますように。","rite"],
 ["山裾の村人", "そうだ。お稲荷さまのところには、母さんと毎年、花を持っていったんだ。","remember"],
 ["村の子", "帰り道が暗い日は、狐火が家まで送ってくれたね。","remember"],
 ["", "翌朝、途切れていた参道に足音が戻る。狐の石像の前には、摘んだばかりの花が一輪。","remember"],
 ["緋月", "……わたしにも、忘れたままのことがある。どうしてだろう。この結び方を、手が覚えてる。","hizuki"],
 ["", "緋月は、自分の手のひらをそっと見つめた。","hizuki"],
 ["", "鬼哭の花結び　完","curtain"]
].map(Object.freeze));
