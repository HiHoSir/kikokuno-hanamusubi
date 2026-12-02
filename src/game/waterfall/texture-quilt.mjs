// Deterministic image quilting: native pixels only, no mirroring or scaling.
// Overlapping source crops are chosen by color error, then joined along the
// minimum-error paths. The result is a single material in world coordinates.
export function quiltTexture(source,sw,sh,width,height,{size=128,overlap=40,seed=1,candidates=20}={}){
 if(!Number.isInteger(size)||!Number.isInteger(overlap)||overlap<2||overlap>=size||size>Math.min(sw,sh)||source.length!==sw*sh*4||width<1||height<1)throw Error('invalid texture dimensions');
 const step=size-overlap,cols=Math.max(1,Math.ceil((width-size)/step)+1),rows=Math.max(1,Math.ceil((height-size)/step)+1);
 const w=(cols-1)*step+size,h=(rows-1)*step+size,out=new Uint8ClampedArray(w*h*4);
 let state=seed>>>0;const rand=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n);};
 const error=(a,b)=>{const r=out[a]-source[b],g=out[a+1]-source[b+1],b0=out[a+2]-source[b+2];return r*r+g*g+b0*b0;};
 const prev=new Float64Array(overlap),cur=new Float64Array(overlap),back=new Int16Array(size*overlap);
 function seam(ox,oy,sx,sy,horizontal){
  for(let along=0;along<size;along++){
   for(let across=0;across<overlap;across++){
    const x=horizontal?along:across,y=horizontal?across:along;
    const cost=error(((oy+y)*w+ox+x)*4,((sy+y)*sw+sx+x)*4)+Math.abs(across-overlap/2)*.025;
    let k=across;
    if(along){if(across>0&&prev[across-1]<prev[k])k=across-1;if(across+1<overlap&&prev[across+1]<prev[k])k=across+1;}
    cur[across]=cost+(along?prev[k]:0);back[along*overlap+across]=k;
   }
   prev.set(cur);
  }
  let k=0;for(let i=1;i<overlap;i++)if(prev[i]<prev[k])k=i;
  const path=new Int16Array(size);
  for(let along=size-1;along>=0;along--){path[along]=k;k=back[along*overlap+k];}
  return path;
 }
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const ox=col*step,oy=row*step;
  let best=Infinity,sx=0,sy=0;
  for(let i=0;i<(row||col?candidates:1);i++){
   const px=rand(sw-size+1),py=rand(sh-size+1);let score=0;
   if(row)for(let y=1;y<overlap;y+=4)for(let x=1;x<size;x+=4)score+=error(((oy+y)*w+ox+x)*4,((py+y)*sw+px+x)*4);
   if(col)for(let y=row?overlap+1:1;y<size;y+=4)for(let x=1;x<overlap;x+=4)score+=error(((oy+y)*w+ox+x)*4,((py+y)*sw+px+x)*4);
   if(score<best){best=score;sx=px;sy=py;}
  }
  const left=col?seam(ox,oy,sx,sy,false):null,top=row?seam(ox,oy,sx,sy,true):null;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   if(left&&x<left[y]||top&&y<top[x])continue;
   const d=((oy+y)*w+ox+x)*4,s=((sy+y)*sw+sx+x)*4;
   out[d]=source[s];out[d+1]=source[s+1];out[d+2]=source[s+2];out[d+3]=255;
  }
 }
 return {data:out,width:w,height:h,requestedWidth:width,requestedHeight:height};
}
