// Low-resolution screen-space projection for sunlight from the near left.
// Screen y increases toward the viewer, so cast shadows recede toward negative y.
const CAST_X=.16, CAST_Y=-.48;

export function drawRaisedShadow(ctx,mask,left,top,height){
  ctx.drawImage(mask,left+Math.round(CAST_X*height),top+Math.round(CAST_Y*height));
}

// Keep interior gaps in openwork sprites such as drying nets.
export function shadowMask(image,source=[0,0,image.naturalWidth,image.naturalHeight]){
  const mask=document.createElement('canvas');
  mask.width=source[2];
  mask.height=source[3];
  const ctx=mask.getContext('2d');
  ctx.drawImage(image,...source,0,0,mask.width,mask.height);
  ctx.globalCompositeOperation='source-in';
  ctx.fillStyle='#122f3b';
  ctx.fillRect(0,0,mask.width,mask.height);
  return mask;
}

// Bake stationary scenery into the caller's existing ground layer. Release
// the temporary masks after setup; repeated sprites share one during the bake.
export function paintSceneryShadows(ground,sprites){
  const masks=new Map();
  for(const {image,x,y,sprite,kind} of sprites){
    if(!image)continue;
    if(!masks.has(image))masks.set(image,shadowMask(image));
    const mask=masks.get(image);
    ground.save();
    const left=Math.round(x-mask.width/2);
    if((sprite??kind)==='crate'){
      // The isometric box already shows its footprint. Follow its sloping base.
      ground.globalAlpha=.30;
      drawRaisedShadow(ground,mask,left,Math.round(y)-mask.height,12);
    }else{
      ground.translate(left,Math.round(y-3));
      ground.transform(1,0,-CAST_X,-CAST_Y,0,0);
      ground.globalAlpha=.32;
      ground.drawImage(mask,0,-mask.height);
    }
    ground.restore();
  }
}
