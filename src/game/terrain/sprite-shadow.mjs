// Keep interior gaps in openwork sprites such as drying nets.
export function shadowMask(image){
  const mask=document.createElement('canvas');
  mask.width=image.naturalWidth;
  mask.height=image.naturalHeight;
  const ctx=mask.getContext('2d');
  ctx.drawImage(image,0,0);
  ctx.globalCompositeOperation='source-in';
  ctx.fillStyle='#122f3b';
  ctx.fillRect(0,0,mask.width,mask.height);
  return mask;
}

// Bake stationary scenery into the caller's existing ground layer. Release
// the temporary masks after setup; repeated sprites share one during the bake.
export function paintSceneryShadows(ground,sprites){
  const masks=new Map();
  for(const {image,x,y} of sprites){
    if(!image)continue;
    if(!masks.has(image))masks.set(image,shadowMask(image));
    const mask=masks.get(image);
    ground.save();
    ground.translate(Math.round(x-mask.width/2),Math.round(y-3));
    ground.transform(1,0,-.34,-.16,0,0);
    ground.globalAlpha=.32;
    ground.drawImage(mask,0,-mask.height);
    ground.restore();
  }
}
