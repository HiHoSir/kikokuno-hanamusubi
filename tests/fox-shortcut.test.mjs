import assert from 'node:assert/strict';
import test from 'node:test';
import {AXIS_LENGTH,AXIS_SEGMENT,restoreAxis,walkAxis} from '../src/game/fox/central-axis.mjs';
import {createWalk,segments} from '../src/game/fox/layout.mjs';
import * as sc from '../src/game/fox/shortcut.mjs';
import {saveManualGame,readManualGame,restoreSavedGame,startNewGame} from '../src/game/save/save-game.mjs';

const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};};

test('arrival at the real altar is the only unlock and the open gate is reversible',()=>{
 const w=createWalk();
 w.restore({x:0,y:1,face:1,foxLateral:-22});
 assert.equal(sc.reachedShortcutAltar(w.state),false);
 assert.equal(sc.shortcutTarget(w.state,'up',false),null);
 assert.equal(sc.shortcutTarget(w.state,'right',true),null);
 const deep=sc.shortcutTarget(w.state,'up',true);
 assert.equal(deep.y,AXIS_SEGMENT);
 const a=restoreAxis(deep);
 const altar=walkAxis(a,'up',AXIS_LENGTH+1).target;
 assert.equal(altar.y,13);assert.ok(w.restore(altar));
 const towardEntrance=restoreAxis(sc.shortcutTarget(w.state,'down',true));
 const entrance=walkAxis(towardEntrance,'down',AXIS_LENGTH+1).target;
 assert.equal(entrance.y,1);assert.ok(w.restore(entrance));
 assert.ok(w.steer('down',5000).exit);
 w.restore({x:segments[13].len-1,y:13,face:3});
 assert.equal(sc.reachedShortcutAltar(w.state),false);
 w.steer('left',30);
 assert.equal(sc.reachedShortcutAltar(w.state),true);
 w.restore({x:30,y:11,face:1});
 assert.equal(sc.shortcutTarget(w.state,'up',true),null);
});

test('gate progress round-trips across a field/manual checkpoint and a new game resets only live progress',()=>{
 const local=storage(),session=storage(),scene={scene:'field',position:{x:16,y:16}};
 assert.equal(sc.readFoxShortcut(local),false);
 assert.equal(sc.writeFoxShortcut(true,local),true);
 assert.ok(saveManualGame(scene,local).accepted);
 assert.equal(readManualGame(local).foxShortcutOpen,true);
 assert.ok(startNewGame(local,session).accepted);
 assert.equal(sc.readFoxShortcut(local),false);
 assert.ok(restoreSavedGame('manual',local,session).accepted);
 assert.equal(sc.readFoxShortcut(local),true);
});

test('the bell needs the first normal walk out of the mural, not a shortcut or a resumed scene',()=>{
 assert.equal(sc.ringShrineBell(11,12,3,4),true);
 assert.equal(sc.ringShrineBell(11,12,4,4),false);
 assert.equal(sc.ringShrineBell(1,13,1,4),false);
 assert.equal(sc.ringShrineBell(12,12,3,4),false);
});
