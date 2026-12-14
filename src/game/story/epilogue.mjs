// The optional epilogue reuses map renderers without advancing or saving the game.
export const EPILOGUE=[
 {route:'cove/',place:'海の入り江',duration:13300,cues:[
  {at:1400,speaker:'潮平',text:'おっと。また湯呑みを二つ出しちまった。'},
  {at:4550,speaker:'潮平',text:'……片づけなくていいか。'},
  {at:7900,speaker:'潮平',text:'緋月。帰ってきたら、今度はお前の話を聞かせてくれ。'}]},
 {route:'village/?focus=chief',place:'鬼灯村',duration:12600,cues:[
  {at:1500,speaker:'里長',text:'待ち合わせは、鐘が鳴るころじゃったな。'},
  {at:4750,se:'shrine-bell',speaker:'里長',text:'おお、鳴った鳴った。'},
  {at:7750,speaker:'里長',text:'約束の場所を覚えとる朝は、ええもんじゃな。'}]},
 {route:'fox/ring/',place:'九尾の社',duration:17700,cues:[
  {at:3000,speaker:'孫',text:'おばあちゃん、こっち。もう道、覚えたよ。'},
  {at:6300,speaker:'おばあさん',text:'今年はね、この子が花を摘んでくれたんですよ。'},
  {at:9950,speaker:'孫',text:'お稲荷さま。来年も、持ってくるね。'},
  {at:13300,speaker:'九尾',text:'……またおいで。花がない日もな。'}]}
];
export function cueAt(shot,ms) { return shot.cues.findLast(c=>c.at<=ms)??null; }
export function manualCue(shot,index) { return shot?.cues[index]??null; }
const cap=p=>Math.min(1,Math.max(0,p));
const lerp=(a,b,p)=>a+(b-a)*p;
export function shrineTableau(ms){
 const cast=[{id:'kyubi',x:457,y:408,frame:ms<5550?1:2}];
 for(const [id,fromX,fromY,toX,toY,delay,length] of [
  ['satoko',542,542,505,430,130,2900],
  ['elder',570,559,548,454,780,3200],
  ['osumi',604,567,580,468,1020,3400]
 ]){
  const p=cap((ms-delay)/length);
  const isChild=id==='satoko', offering=isChild&&ms>=8500;
  const step=offering?cap((ms-8500)/750):0;
  let direction=1;
  if(isChild&&ms>=2920&&ms<6100)direction=2;
  if(offering)direction=3;
  if(id==='elder'&&ms>=6000)direction=3;
  if(id==='osumi'&&ms>=6750)direction=3;
  const frame=(p>0&&p<1)||(step>0&&step<1)?[0,1,0,2][Math.floor(ms/138)%4]:0;
  cast.push({id,x:lerp(fromX,toX,p)-step*20,y:lerp(fromY,toY,p)-step*8,frame,direction,
   flower:isChild?(ms>=9350?'offered':'carry'):null});
 }
 return cast;
}

export function playEpilogue({frame,doc,navigate,settle,audio}){
 const root=doc.querySelector('#epilogue');
 const q=id=>doc.getElementById(id);
 const screen=q('epilogue-dark'),card=q('epilogue-caption'),next=q('epilogue-next');
 const pause=q('epilogue-pause'),progress=q('epilogue-progress'),place=q('epilogue-location');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const landscape=matchMedia('(orientation: landscape)');
 let index=-1,token=0,ready=false,paused=false,age=0,last=0,latest,render=0,finishTimer=0,manualIndex=-1,failed=false;
 // Read-only scene clock. It freezes during backgrounding, rotation, and pause.
 globalThis.KIKOKU_EPILOGUE_AGE=()=>age;
 const running=()=>!paused&&!reduced&&!doc.hidden&&landscape.matches;
 function changePause(){
   pause.textContent=paused?'自動送りを再開':'一時停止';
   pause.setAttribute('aria-pressed',String(paused));last=0;
 }
 function show(cue){
   if(cue===latest)return;
   latest=cue;
   card.hidden=!cue;
   if(!cue)return;
   card.dataset.speaker=cue.speaker;
   if(cue.se&&running()&&audio.enabled)audio.se(cue.se);
   q('epilogue-speaker').textContent=cue.speaker;
   q('epilogue-text').textContent=cue.text;
 }
 function tick(now){
   if(!ready)return;
   if(running()&&last)age+=Math.min(100,now-last);
   last=now;
   const shot=EPILOGUE[index];
   show(cueAt(shot,age));
   if(age>=shot.duration){advance();return;}
   render=requestAnimationFrame(tick);
 }
 function advance(){
   if(!ready&&index>=0)return;
   cancelAnimationFrame(render);clearTimeout(finishTimer);
   const mark=++token;ready=false;next.disabled=true;
   card.hidden=true;place.hidden=true;screen.dataset.shown='true';last=0;latest=undefined;manualIndex=-1;failed=false;
   const shot=EPILOGUE[++index];
   if(!shot){
     const signOff=()=>{
       if(mark!==token)return;
       screen.classList.add('epilogue-end');
       const title=doc.createElement('div');title.className='epilogue-seal';title.textContent='完';
       screen.replaceChildren(title);
     };
     setTimeout(signOff,reduced?0:480);
     progress.textContent='';pause.hidden=true;next.hidden=true;
     finishTimer=setTimeout(()=>{q('epilogue-again').hidden=false;q('epilogue-replay').hidden=false;},reduced?0:980);
     return;
   }
   screen.textContent='';
   progress.textContent=(index+1)+' / '+EPILOGUE.length;
   setTimeout(()=>{
    if(mark!==token)return;
    age=0;
    navigate(shot.route);
    const started=performance.now();
    function verify(){
      if(mark!==token)return;
      let done=false;
      try{
        const body=frame.contentDocument;
        const canvas=body.querySelector('canvas');
        const loader=body.querySelector('#load');
        const href=new URL(frame.contentWindow.location.href);
        const intended=new URL(shot.route,location.href);
        done=href.pathname===intended.pathname&&canvas&&(!loader||loader.hidden||getComputedStyle(loader).display==='none')
          &&(!shot.route.startsWith('fox/')||canvas.dataset.map==='7');
      }catch{}
      if(!done&&performance.now()-started<18000){setTimeout(verify,70);return;}
      settle();place.textContent=shot.place;place.hidden=false;
      ready=true;next.disabled=false;next.textContent=index===EPILOGUE.length-1?'幕を閉じる':'次の場面';
      if(!done){failed=true;next.textContent='次の場面';show({speaker:'読み込みに時間がかかっています',text:'「次の場面」で先へ進めます。'});return;}
      screen.dataset.shown='false';
      if(reduced){readNext();}else render=requestAnimationFrame(tick);
    }
    verify();
   },index&&!reduced?500:0);
 }
 function readNext(){
   const shot=EPILOGUE[index],line=manualCue(shot,manualIndex+1);
   if(!line||failed){advance();return;}
   ++manualIndex;
   age=line.at;
   show(line);
   next.textContent=manualCue(shot,manualIndex+1)?'次の台詞':index===EPILOGUE.length-1?'幕を閉じる':'次の場面';
 }
 root.hidden=false;doc.body.classList.add('epilogue-mode');frame.inert=true;
 audio.switchTrack('foxShrine');
 next.onclick=()=>reduced?readNext():advance();pause.hidden=reduced;pause.onclick=()=>{paused=!paused;changePause();};
 q('epilogue-again').onclick=()=>{
   ++token;index=-1;screen.classList.remove('epilogue-end');ready=false;paused=false;
   q('epilogue-again').hidden=true;q('epilogue-replay').hidden=true;pause.hidden=reduced;next.hidden=false;changePause();advance();
 };
 doc.addEventListener('visibilitychange',()=>{last=0;});
 landscape.addEventListener('change',()=>{last=0;});
 changePause();advance();
}
