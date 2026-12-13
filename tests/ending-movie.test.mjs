import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bindEndingMovie} from '../src/game/navigation/ending-movie.mjs';
const read=p=>readFileSync(p,'utf8');
function fixture({allowed=true,blocked=false}={}){
 const dialog={open:false,showModal(){this.open=true},addEventListener(){}};
 const video={paused:true,hidden:false, calls:0, async play(){this.calls++;if(blocked&&this.calls===1)throw new Error('blocked');this.paused=false;},pause(){this.paused=true;}};
 const play={hidden:true,focus(){}},skip={hidden:false,focus(){}},finish={hidden:true},title={focus(){}};
 const orientation={matches:true}, doc={hidden:false};
 const ending=bindEndingMovie({dialog,video,play,skip,finish,title,orientation,doc,enabled:()=>allowed,url:'ending.mp4'});
 return {dialog,video,play,skip,finish,orientation,doc,ending};
}
test('opening the movie once applies sound setting, shows finish when video ends',async()=>{
 const a=fixture({allowed:false});
 await a.ending.start();
 assert.equal(a.dialog.open,true);
 assert.equal(a.video.muted,true);
 assert.equal(a.video.calls,1);
 await a.ending.start();
 assert.equal(a.video.calls,1);
 a.video.onended();
 assert.equal(a.finish.hidden,false);
 assert.equal(a.video.paused,true);
});
test('autoplay block leaves a working touch control; a media error stays escapable',async()=>{
 const a=fixture({blocked:true});
 await a.ending.start();
 assert.equal(a.play.hidden,false);
 await a.play.onclick();
 assert.equal(a.video.calls,2);
 assert.equal(a.play.hidden,true);
 a.video.onerror();
 assert.equal(a.finish.hidden,false);
});
test('rotation pauses the movie and a skip can always reach the final screen',async()=>{
 const a=fixture();
 await a.ending.start();
 a.orientation.matches=false;
 await a.orientation.onchange();
 assert.equal(a.video.paused,true);
 a.orientation.matches=true;
 await a.orientation.onchange();
 assert.equal(a.video.paused,false);
 a.skip.onclick();
 assert.equal(a.finish.hidden,false);
});
test('host owns the movie, and only the water gate calls it',()=>{
 const shell=read('src/game/navigation/game-shell.mjs');
 assert.match(shell,/assets\/ending\/water-gate\.mp4/);
 assert.match(shell,/acceptsChild\(sourceWindow\.location\.href,sourceWindow\)/);
 assert.match(shell,/audio\.suspendForCutscene\(\)/);
 assert.match(read('src/game/tenyo/walk.mjs'),/waterfall\.pause\(\);\s*window\.parent\.KIKOKU_GAME\.playWaterGateEnding\(window\)/);
 const manifest=JSON.parse(read('assets/manifest.json'));
 assert.ok(manifest.assets.some(o=>o.path==='assets/ending/water-gate.mp4'&&o.status==='approved'));
 assert.match(read('src/game/index.html'),/<video[^>]+playsinline/);
});
