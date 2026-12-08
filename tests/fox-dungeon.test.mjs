import test from 'node:test';
import assert from 'node:assert/strict';
import {grid,entry,lamps,altar,threshold} from '../src/game/fox/layout.mjs';

test('both fox fires can be reached before opening the only path to the altar',()=>{
 function reachable(open){
  const queue=[entry],seen=new Set([entry.join()]);
  for(const [x,y] of queue){
   for(const next of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
    const key=next.join();
    if(seen.has(key)||grid[next[1]]?.[next[0]]!=='.'||(!open&&key===threshold.join()))continue;
    seen.add(key);queue.push(next);
   }
  }
  return seen;
 }
 const sealed=reachable(false);
 for(const lamp of lamps)assert.ok(sealed.has(lamp.join()));
 assert.equal(sealed.has(altar.join()),false);
 assert.ok(reachable(true).has(altar.join()));
});
