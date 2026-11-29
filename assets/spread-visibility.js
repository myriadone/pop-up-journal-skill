// Flat content belongs to a spread AND to one face of a physical leaf.
export function activeSpreadIds(index,turn){
 const ids=[index];
 if(turn&&!turn.waiting){const adjacent=index+turn.direction;if(adjacent>=0&&adjacent<=2)ids.push(adjacent);}
 return ids;
}
export function faceContentVisible(spread,index,turn,facing){
 return activeSpreadIds(index,turn).includes(spread)&&facing>1e-5;
}
