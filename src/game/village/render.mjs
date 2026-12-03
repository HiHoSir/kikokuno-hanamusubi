import {WORLD_SCENE_ZOOM} from '../ui/world-scale.mjs';
export const DEFAULT_CAMERA_ZOOM = WORLD_SCENE_ZOOM;
const RIVER_DOT = 4;
const RIPPLE_MARGIN = 32;
const RIPPLE_COLORS = ['#124d6f64', '#75b5bf40', '#70c9d34c', '#99d9d962'];

// Color the authored river silhouette once, with visible gravel along the banks.
export function shadeRiverbed(context, bankArt, bridge) {
  const {width,height}=context.canvas;
  const frame=context.getImageData(0,0,width,height);
  const sample=document.createElement('canvas');
  sample.width=bankArt.width;
  sample.height=height;
  const bed=sample.getContext('2d');
  bed.drawImage(bankArt,0,0);
  const stone=bed.getImageData(0,0,sample.width,height).data;
  const [bridgeX,,bridgeWidth]=bridge;
  for(let x=0;x<width;x++){
    const span=sample.width;
    const sx=Math.floor(x/span)%2 ? span-1-x%span : x%span;
    const northReach=30+7*Math.sin(x/47)+5*Math.cos(x/17);
    const southReach=24+8*Math.cos(x/61)+4*Math.sin(x/24);
    for(let y=0;y<height;y++){
      const pixel=(y*width+x)*4;
      if(!frame.data[pixel+3])continue;
      const shallow=Math.max(0,1-y/northReach,1-(height-1-y)/southReach);
      const i=(y*span+sx)*4;
      const grain=(stone[i]*.3+stone[i+1]*.6+stone[i+2]*.1-70)*.55;
      const depth=1-Math.min(1,Math.abs(2*y/height-1));
      const shadow=Math.max(0,Math.min(1,(bridgeX+bridgeWidth+13-x)/12,(x-bridgeX)/6));
      const light=1-.27*shadow;
      frame.data[pixel]=(26+shallow*(63+grain)-8*depth)*light;
      frame.data[pixel+1]=(117+shallow*(37+grain)-22*depth)*light;
      frame.data[pixel+2]=(146+shallow*(grain-18)-7*depth)*light;
    }
  }
  const riverbed=document.createElement('canvas');
  riverbed.width=width;
  riverbed.height=height;
  riverbed.getContext('2d').putImageData(frame,0,0);
  return riverbed;
}

export function riverRipples(width, height, bankMargin) {
  let seed = 41;
  function random(limit) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed / 0x100000000 * limit);
  }
  const rows = Math.floor((height - 2 * bankMargin) / RIVER_DOT);
  return Array.from({ length: Math.ceil(width / 12) }, () => {
    const row = random(rows);
    const nearBank = Math.min(row, rows - 1 - row) < 4;
    return {
      x: random(width / RIVER_DOT) * RIVER_DOT,
      y: bankMargin + row * RIVER_DOT,
      length: (nearBank ? 2 + random(4) : 3 + random(6)) * RIVER_DOT,
      speed: (nearBank ? 16 : 28) + random(9),
      shade: random(4),
    };
  });
}

export function riverRippleX(ripple, width, time) {
  const travel = Math.floor(time * ripple.speed / (1000 * RIVER_DOT)) * RIVER_DOT;
  const span = width + 2 * RIPPLE_MARGIN;
  return (ripple.x + travel + RIPPLE_MARGIN) % span - RIPPLE_MARGIN;
}

export function paintRiverRipples(context, ripples, width, top, left, right, time) {
  for (const ripple of ripples) {
    const x = riverRippleX(ripple, width, time);
    if (x + ripple.length <= left || x >= right) continue;
    const y = top + ripple.y;
    context.fillStyle = RIPPLE_COLORS[ripple.shade];
    context.fillRect(x, y, ripple.length, RIVER_DOT / 2);
    if (ripple.shade === 3) {
      context.fillStyle = '#b6e1d973';
      context.fillRect(x + ripple.length - 2 * RIVER_DOT, y, RIVER_DOT, RIVER_DOT);
    }
  }
}

export function pixelViewport(cssWidth,cssHeight,dpr,desiredZoom=DEFAULT_CAMERA_ZOOM) {
  const ratio=Math.min(dpr||1,3);
  // Camera zoom controls the whole scene; DPR changes only backing resolution.
  const step=ratio*desiredZoom;
  return {step,width:Math.max(1,Math.round(cssWidth*ratio)),
    height:Math.max(1,Math.round(cssHeight*ratio))};
}

// Sample the native tree alpha where the character's head is drawn.
export function canopyOpacity(tree,x,y,mask) {
  if(!mask || y>=tree.depth)return 1;
  const [left,top]=tree.point;
  const px=Math.round(x-left),py=Math.round(y-top)-80;
  if(px<0 || px>=mask.width || py<0 || py>=mask.height)return 1;
  return mask.data[(py*mask.width+px)*4+3]>=170 ? 0.48 : 1;
}
