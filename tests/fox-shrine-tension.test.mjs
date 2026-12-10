import assert from 'node:assert/strict';
import test from 'node:test';
import * as fx from '../src/game/fox/tension.mjs';

test('the existing map order builds from single lanterns to the altar, with a quiet mural',()=>{
 assert.deepEqual([0,1,2,4,5,8,9,10,11,12,13,14].map(fx.shrineMood),
  ['none','none','outer','outer','middle','middle','inner','inner','quiet','altar','altar','none']);
 assert.ok(fx.lightAt('outer',2,0,Infinity).radius<fx.lightAt('middle',2,0,Infinity).radius);
 assert.ok(fx.lightAt('middle',2,0,Infinity).radius<fx.lightAt('inner',2,0,Infinity).radius);
 assert.ok(fx.lightAt('inner',2,0,Infinity).radius<fx.lightAt('altar',2,0,Infinity).radius);
 assert.equal(fx.lightAt('quiet',2,0,0).alpha,0);
});

test('stage accents play at most once per visit and never kick off at save/battle resume',()=>{
 const f=fx.createShrineTension(2);
 assert.equal(f.tick(2,.04).beat,Infinity);
 assert.equal(f.tick(5,.04).beat,0);
 assert.equal(f.tick(6,.04).beat,.04);
 f.tick(4,.04);
 assert.equal(f.tick(5,.04).beat,Infinity);
 assert.equal(f.tick(9,.04).beat,0);
 assert.equal(f.tick(11,.04).mood,'quiet');
 assert.equal(f.tick(12,.04).beat,0);
 const resumed=fx.createShrineTension(7,f.deepest);
 assert.equal(resumed.tick(7,.04).beat,Infinity);
 assert.equal(resumed.tick(12,.04).beat,Infinity);
});

test('the wave is staggered, limited to a local light, and reduced motion is static',()=>{
 const a=fx.lightAt('altar',1,0,.8),later=fx.lightAt('altar',1,2,.8);
 assert.ok(a.alpha>later.alpha);
 assert.ok(a.alpha<=.48 && a.radius<125);
 assert.deepEqual(fx.lightAt('altar',1,0,.8,true),fx.lightAt('altar',13,0,3,true));
 assert.equal(fx.lightAt('altar',1,0,.8,true).motes,0);
 assert.ok(fx.lightAt('inner',1,0,2).motes>fx.lightAt('outer',1,0,2).motes);
});
