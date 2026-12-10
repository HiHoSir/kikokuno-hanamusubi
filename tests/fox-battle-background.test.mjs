import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync,existsSync} from 'node:fs';
import * as terrain from '../src/game/battle/terrain.mjs';
test('only actual shrine returns use the shrine background, even though its encounter table is shared with the field',()=>{
 assert.equal(terrain.battleTerrainFor({zone:'fox-approach'}),'grassland');
 assert.equal(terrain.battleTerrainFor({foxReturn:{scene:'fox',position:{x:30,y:4}},zone:'fox-approach'}),'fox-shrine');
 assert.equal(terrain.battleTerrainFor({caveReturn:{scene:'cave'}}),'cave');
});
test('shrine battle background is local, registered and suppresses grass overlays',()=>{
 const root=new URL('../',import.meta.url);
 const manifest=JSON.parse(readFileSync(new URL('assets/manifest.json',root))).assets;
 const entry=manifest.find(a=>a.path==='assets/fox-shrine/outer-gallery-side-720x348.webp');
 assert.equal(entry?.status,'approved');
 assert.ok(existsSync(new URL(entry.path,root)));
 const css=readFileSync(new URL('src/game/battle/battle.css',root),'utf8');
 assert.ok(css.includes(entry.path));
 assert.match(css,/data-battle-terrain="fox-shrine"[^{}]+\{\s*display:none/);
});
