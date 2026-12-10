// The weights are shrine-only. The field's fox-approach remains a separate pool.
const outer=[[['ridge-fox'],55],[['pass-deer'],45]];
const middle=[[['tunnel-hermit'],35],[['ridge-fox'],40],[['ridge-fox','tunnel-hermit'],25]];
// Some fox slots become scroll spirits; the 40/60 solo/pair ratio and
// the previous lineup sizes and reward budgets are otherwise unchanged.
const inner=[[['ridge-fox'],28],[['shrine-scroll-spirit'],12],
 [['ridge-fox','ridge-fox'],25],[['ridge-fox','tunnel-hermit'],25],[['ridge-fox','shrine-scroll-spirit'],10]];

export function foxEncounter(segment,random=Math.random){
 if(!Number.isInteger(segment)||segment<1||segment>12)return null;
 const pool=segment<=4?outer:segment<=8?middle:inner;
 const value=Number(random());
 let roll=(Number.isFinite(value)?Math.max(0,Math.min(.999999999,value)):0)*100;
 for(const [ids,weight] of pool){
  roll-=weight;
  if(roll<0)return {enemyId:ids[0],enemyIds:ids.slice(),count:ids.length,zone:'fox-shrine'};
 }
 throw Error('Incomplete fox shrine encounter pool');
}
