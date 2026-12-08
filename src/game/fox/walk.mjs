import {bindDialogue} from '../village/dialogue.mjs';
import {advanceStoryStage,readStoryStage} from '../story/chapter-one.mjs';
import {consumeRestorePosition} from '../save/save-game.mjs';

import {BATTLE_REQUEST_KEY,FOX_BOSS_ID} from '../battle/rules.mjs';

const revelation=[
  "白狐の使い「よく来たね、緋月。人と鬼の契りが憎しみを鎮めたとき、誰かの名も、帰る場所も、守ると誓った約束も……人々は忘れた。」",
  "緋月「だったら思い出せばいい。全部取り戻して、もう一度やり直せば！」",
  "白狐の使い「それができるなら、どれほどよかったか。……お前が忘れたのは誰かの名ではない。お前自身が交わした約束だ。」",
  "緋月「わたしの……約束？」",
  "白狐の使い「続きを知りたければ、海の向こうへ行くことだ。だが真実は、誰もが望む姿とは限らないよ。」",
  "緋月「潮平さんは、相手の名前を忘れても浜で待ってた。わたしも会いに行く。約束を交わした相手がいるんだもの。」"
];
function enter(){
  consumeRestorePosition('fox');
  window.KIKOKU_SAVE_SNAPSHOT=()=>({scene:'fox',position:{x:0,y:0}});
  const autosave=()=>window.parent.KIKOKU_GAME.autosave(window);
  const stage=readStoryStage();
  if(stage==='fox'){
    const portrait=document.querySelector('.messenger');
    portrait.src='../../../assets/enemies/kagekyubi.png';
    portrait.style.filter='none';
  }
  const dialogue=bindDialogue(()=>{},()=>{
    if(stage==='foxVictory'){
      advanceStoryStage('complete');
      autosave();
      document.querySelector('h1').textContent='第1章「花の声が消える里」完';
    }
    document.querySelector('#action-a small').textContent=stage==='fox'?'挑む':'外へ';
  });
  dialogue.openLines(stage==='fox'?[
    '祠の奥で九本の尾が広がる。水鏡に映っていた狐が、緋月の前に立ちはだかった。',
    '緋月「ここまで来たんだもの。あの二人のこと、聞かせてもらうよ。」'
  ]:stage==='foxVictory'?revelation:stage==='complete'?
    ['緋月「海の向こうへ。今度は、わたしが迎えに行く番ね。」']:
    ['祠の奥は静まり返っている。']);
  function confirm(){
    if(dialogue.active)dialogue.advance();
    else if(stage==='fox'){
      sessionStorage.setItem(BATTLE_REQUEST_KEY,JSON.stringify({enemyId:FOX_BOSS_ID,at:Date.now()}));
      window.KIKOKU_ROUTE.go(new URL('../battle/',import.meta.url));
    }else window.KIKOKU_ROUTE.go(new URL('../../field/?from=fox',import.meta.url));
  }
  document.querySelector('#action-a').onclick=confirm;
  addEventListener('keydown',event=>{
    if(!event.repeat&&event.target?.tagName!=='BUTTON'&&['Enter',' ','z'].includes(event.key)){
      event.preventDefault();confirm();
    }
  });
  autosave();
}
if(window.KIKOKU_ROUTE.admitted)enter();
