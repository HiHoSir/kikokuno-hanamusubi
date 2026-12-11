import assert from 'node:assert/strict';
import test from 'node:test';
import * as layout from '../src/game/fox/layout.mjs';
import {readFileSync,existsSync} from 'node:fs';
const {segments,createWalk}=layout;
const pos=(i,x)=>layout.pixelStageAt({i,x});
test('the adopted art is registered without changing the underlying view slots',()=>{
 const json=JSON.parse(readFileSync(new URL('../assets/manifest.json',import.meta.url)));
 assert.deepEqual(segments.slice(0,4).map(s=>s.pixelView??null),['overhead','overhead','gallery',null]);
 for(const {path} of json.assets.filter(a=>a.usage==='fox-shrine-pixel-scene'))
  assert.ok(existsSync(new URL('../'+path,import.meta.url)));
 for(const id of ['outer-gallery-side-720x348','interior-grille-side-720x348','corridor-joinery-480x192'])
  assert.ok(json.assets.some(a=>a.id==='fox-shrine-'+id&&a.usage==='fox-shrine-pixel-scene'&&a.status==='approved'));
});
test('a saved entrance position remains valid; reaching the grille does not jump between maps',()=>{
 const w=createWalk();
 assert.ok(w.restore({x:segments[0].len-7,y:0,face:1}));
 const before=pos(0,w.state.x),end=pos(0,segments[0].len),next=pos(1,0);
 assert.equal(before.x,end.x);
 assert.ok(before.y>end.y);
 assert.deepEqual(end,next);
 assert.ok(w.restore({x:42,y:9,face:2}));
 assert.equal(w.position().y,9);
});
test('the grille is not traversable and the gallery only starts after the leftward leg',()=>{
 assert.deepEqual(segments.slice(0,3).map(s=>s.forward),['up','left','left']);
 const w=createWalk();w.restore({x:segments[1].len-1,y:1,face:3});
 assert.equal(pos(1,w.state.x).view,'overhead');
 w.advance(1,3);
 const gallery=pos(2,w.state.x);
 assert.equal(gallery.view,'gallery');
 assert.ok(gallery.x>650 && gallery.y>=245 && gallery.y<=278);
 w.advance(-1,3);assert.equal(w.state.i,1);
});
test('entrance roof sorting follows the foot, not the view or horizontal screen crop',()=>{
 assert.equal(layout.pixelRoofInFront({view:'overhead',x:438,y:453}),false);
 assert.equal(layout.pixelRoofInFront({view:'overhead',x:438,y:341}),true);
 assert.equal(layout.pixelRoofInFront({view:'overhead',x:438,y:244}),true);
 assert.equal(layout.pixelRoofInFront({view:'gallery',x:438,y:262}),false);
});
