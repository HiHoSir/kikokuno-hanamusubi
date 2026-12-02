import test from 'node:test';
import assert from 'node:assert/strict';
import {quiltTexture} from '../src/game/waterfall/texture-quilt.mjs';
test('quilt fills every pixel with unchanged native source colors and is deterministic',()=>{
 const sw=40,sh=36,source=new Uint8ClampedArray(sw*sh*4);
 for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){const i=(y*sw+x)*4;source.set([x*5,y*6,(x*13+y*7)%256,255],i);}
 const opts={size:24,overlap:8,seed:77,candidates:8};
 const a=quiltTexture(source,sw,sh,113,87,opts),b=quiltTexture(source,sw,sh,113,87,opts);
 assert.deepEqual(a.data,b.data);assert.ok(a.width>=113&&a.height>=87);
 const palette=new Set();for(let i=0;i<source.length;i+=4)palette.add(source.slice(i,i+4).join(','));
 for(let i=0;i<a.data.length;i+=4)assert.ok(palette.has(a.data.slice(i,i+4).join(',')),'unfilled or synthesized pixel');
 const c=quiltTexture(source,sw,sh,113,87,{...opts,seed:78});
 assert.notDeepEqual(a.data,c.data);
});
