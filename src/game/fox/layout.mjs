// Long galleries wind around the central approach. Each wing has a return loop.
const rows=Array.from({length:33},()=>Array(39).fill('#'));
function room(left,top,right,bottom){
  for(let y=top;y<=bottom;y++)rows[y].fill('.',left,right+1);
}
room(14,1,24,9);    // inner sanctuary
room(19,10,19,14);  // single sealed threshold
room(14,15,24,18);  // crossing below the seal
room(18,17,20,32);  // main approach
room(7,25,31,27);
room(4,20,8,27);
room(3,12,5,22);
room(3,10,11,13);
room(9,5,11,12);
room(4,4,11,7);
room(9,15,15,17);
room(9,16,11,22);
room(6,20,11,22);
room(29,20,33,27);
room(33,11,35,22);
room(27,11,35,13);
room(27,4,29,13);
room(27,4,34,7);
room(23,16,28,18);
room(26,16,28,23);
room(26,21,32,23);
export const grid=rows.map(row=>row.join(''));
export const lamps=[[5,5],[33,5]];
export const threshold=[19,12],altar=[19,7],entry=[19,30];
