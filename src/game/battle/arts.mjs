// Damage bypasses physical defense. Recovery is a fraction of maximum HP.
export const ARTS=[
 {id:'heal',name:'つむぎ',level:1,cost:5,target:'self',power:.3},
 {id:'bloom',name:'糸遊',level:3,cost:3,target:'one',power:30},
 {id:'threadRain',name:'糸雨',level:6,cost:5,target:'one',power:45},
 {id:'windRipple',name:'風紋',level:10,cost:7,target:'all',power:55},
 {id:'lightning',name:'稲光',level:15,cost:9,target:'one',power:105},
 {id:'flowerMend',name:'花かがり',level:19,cost:11,target:'self',power:.6},
 {id:'flameWeave',name:'焔織り',level:23,cost:12,target:'one',power:160},
 {id:'thunderStitch',name:'雷綴り',level:28,cost:16,target:'one',power:205}
];
export const findArt=id=>ARTS.find(art=>art.id===id);
export const learnedArts=level=>ARTS.filter(art=>level>=art.level);
