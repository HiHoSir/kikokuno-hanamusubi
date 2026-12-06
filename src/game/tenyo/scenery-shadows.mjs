import {shadowMask} from '../terrain/sprite-shadow.mjs';

// Keep the lake-bed shadows below the animated surface. Each lantern instead
// paints onto the opaque part of its own raised stone island.
export function prepareShrineShadows(map,images,catalog,model){
  const lake=[],lanterns=new Map(),masks=new Map();
  const sun=map.objects.find(v=>v.templateId==='sanctuary_horizon_v1');
  if(!sun)return {lake,lanterns};
  const horizon=model.visualRect(map,sun);
  const lightX=horizon.x+horizon.width/2;
  for(const v of map.objects){
    const id=v.templateId,isLamp=id==='tenyo_stone_lantern';
    if(!isLamp&&id!=='torii_gate_v2'&&id!=='tenyo_water_gate')continue;
    const t=catalog.byId[id],r=model.visualRect(map,v);
    const foot=(t.previewVisualFootRow??t.sourceRect[3])*r.height/t.sourceRect[3];
    const dx=Math.round((r.x+r.width/2-lightX)/(map.width*map.tileSize)*foot*.8);
    const dy=Math.round(foot*(isLamp?.36:.49));
    const x=Math.floor(r.x+Math.min(0,dx)),y=Math.floor(r.y+foot)-1;
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(r.width+Math.abs(dx));canvas.height=dy+2;
    const c=canvas.getContext('2d');
    if(!masks.has(id))masks.set(id,shadowMask(images[id],t.sourceRect));
    c.imageSmoothingEnabled=false;
    c.setTransform(1,0,-dx/foot,-dy/foot,r.x-x,1);
    c.globalAlpha=isLamp?.43:.39;
    c.drawImage(masks.get(id),0,-foot,r.width,r.height);
    const stamp={canvas,x,y};
    if(isLamp){
      const base=map.objects.find(b=>{
        const slot=catalog.byId[b.templateId].supportSurface;
        return slot?.accept.includes(id)&&b.x+slot.slot[0]===v.x&&b.y+slot.slot[1]===v.y;
      });
      if(!base)continue;
      const rect=model.visualRect(map,base);
      c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;
      c.globalCompositeOperation='destination-in';
      c.drawImage(images[base.templateId],...catalog.byId[base.templateId].sourceRect,
        rect.x-x,rect.y-y,rect.width,rect.height);
      lanterns.set(v.id,stamp);
    }else lake.push(stamp);
  }
  return {lake,lanterns};
}
