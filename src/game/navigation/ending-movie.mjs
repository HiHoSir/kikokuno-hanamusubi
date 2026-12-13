// The shell owns the cutscene so its video never competes with a scene's controls.
export function bindEndingMovie({dialog,video,play,skip,finish,title,orientation,doc,enabled,url}){
 let state='idle', attempt=0, timer;
 function finishMovie(){
   if(state!=='movie')return;
   state='finished';
   ++attempt;
   clearTimeout(timer);
   video.pause();
   video.hidden=true;
   play.hidden=true;
   skip.hidden=true;
   finish.hidden=false;
   title.focus({preventScroll:true});
 }
 async function tryPlay(){
   if(state!=='movie'||!orientation.matches||doc.hidden)return;
   const id=++attempt;
   clearTimeout(timer);
   play.hidden=true;
   video.muted=!enabled();
   // The end button is always available; also offer a retry if loading stalls.
   timer=setTimeout(()=>{if(state==='movie'&&id===attempt)play.hidden=false;},9000);
   try{
     await video.play();
     if(state!=='movie'||!orientation.matches||doc.hidden){video.pause();return;}
     if(id===attempt){clearTimeout(timer);play.hidden=true;}
   }catch{
     if(state==='movie'&&id===attempt&&orientation.matches&&!doc.hidden){
       clearTimeout(timer);
       play.hidden=false;
       play.focus({preventScroll:true});
     }
   }
 }
 function visibility(){
   if(state!=='movie')return;
   if(!orientation.matches||doc.hidden){
     ++attempt;
     clearTimeout(timer);
     video.pause();
     return;
   }
   return tryPlay();
 }
 video.onended=video.onerror=skip.onclick=finishMovie;
 play.onclick=tryPlay;
 orientation.onchange=visibility;
 doc.addEventListener?.('visibilitychange',visibility);
 dialog.addEventListener('cancel',event=>event.preventDefault());
 return {async start(){
   if(state!=='idle')return;
   state='movie';
   dialog.showModal();
   skip.focus({preventScroll:true});
   video.muted=!enabled();
   video.src=url;
   return tryPlay();
 }};
}
