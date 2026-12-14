import {advanceStoryStage,readStoryStage} from './chapter-one.mjs?v=fox-finale-tenyo-ending-1';
export const FOX_BOSS_ID='shrine-shadow-fox';
export const FOX_FINALE_ZONE='fox-shrine-finale';
export function altarAction(stage,arrived){
 if(!arrived)return 'inactive';
 return ({fox:'boss',foxVictory:'ending',foxReconciled:'finished',tenyoGateReady:'finished',complete:'finished'})[stage]??'inactive';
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
function advanceFrom(from,to,storage=globalThis.localStorage){
 if(readStoryStage(storage)!==from)return false;
 advanceStoryStage(to,storage);
 return readStoryStage(storage)===to;
}
export const finishFoxReconciliation=storage=>advanceFrom('foxVictory','foxReconciled',storage);
export const openTenyoEndingGate=storage=>advanceFrom('foxReconciled','tenyoGateReady',storage);
export const finishTenyoEnding=storage=>advanceFrom('tenyoGateReady','complete',storage);

const script=lines=>Object.freeze(lines.map(Object.freeze));
export const foxPreludeLines=script([
 ["緋月","絵巻の中では、みんな笑ってた。どうして、あの絵を破いたの？","before"],
 ["九尾","毎春、花を手向ける人がいた。最後まで来てくれたのは、あのばあさま一人だった。","before"],
 ["九尾","足音がするたび、戸口まで出た。あの人まで来なくなった春も、その次の春も。","before"],
 ["九尾","待つたびに、忘れられたことを思い知らされる。あの絵など、残しておけるものか。","before"],
 ["緋月","……わたしは、あなたの話を聞きに来たんだ。","before"],
 ["九尾","ならば、この声も忘れられるか。","before"]
]);

export const foxEndingLines=script([
 ["","小さな狐が本殿の床に伏せる。緋月は刀を納めた。","after"],
 ["","本殿の入口から足音がする。おばあさんが、家族に支えられて入ってきた。","arrival"],
 ["孫","おばあちゃん、ここで休もう。花はぼくが持ってるから。","visit"],
 ["家族","まだ足もとが危ないよ。私の腕につかまって。","visit"],
 ["おばあさん","坂で転んで、足に怪我をしましてね。お参りに来られなくて……。今日は家族に支えてもらって、ようやく。","visit"],
 ["おばあさん","お稲荷さま、また来ましたよ。いつもの花、今年は孫と一緒に摘んだんです。","visit"],
 ["九尾","……忘れていなかったのか。わたしのことを。","recognize"],
 ["九尾","もう誰も来ぬと決めつけて……怖い思いをさせた。すまなかった。","recognize"],
 ["おばあさん","来年は、もう少し早く来られるように。ねえ、また一緒に来てくれる？","recognize"],
 ["孫","うん！ 今度は、ぼくが道を覚えておくよ。","recognize"],
 ["","緋月は祭壇に二枝の花を置き、茎をそっと結んだ。おばあさんと家族も手を合わせた。","rite"],
 ["緋月","また会いに来られますように。","rite"],
 ["","結んだ花のそばで、小さな狐は静かに目を細めた。","remember"],
 ["緋月","……この結び方、手が覚えてる。わたしも、誰かとこうして……？","hizuki"],
 ["緋月","天妖の社へ戻ろう。白妙に会いに行かなくちゃ。わたしが忘れた約束のこと、聞いてみたい。","farewell"]
]);
