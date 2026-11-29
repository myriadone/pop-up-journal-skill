export function paperFiberData(size=512){
 let seed=9137;const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
 const grids=[16,64,256].map(n=>({n,values:Float32Array.from({length:(n+1)*(n+1)},()=>random()*2-1)}));
 const smooth=t=>t*t*(3-2*t);
 const noise=(g,x,y)=>{const xx=x/size*g.n,yy=y/size*g.n,ix=Math.floor(xx),iy=Math.floor(yy),a=smooth(xx-ix),b=smooth(yy-iy),at=(dx,dy)=>g.values[(iy+dy)*(g.n+1)+ix+dx];return (at(0,0)*(1-a)+at(1,0)*a)*(1-b)+(at(0,1)*(1-a)+at(1,1)*a)*b;};
 const data=new Uint8ClampedArray(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const v=128+noise(grids[0],x,y)*5+noise(grids[1],x,y)*12+noise(grids[2],x,y)*27+(random()-.5)*16,i=(y*size+x)*4;data[i]=data[i+1]=data[i+2]=v;data[i+3]=255;}
 for(let j=0;j<3200;j++){const x=random()*size,y=random()*size,a=random()*Math.PI*2,l=2+random()*6;for(let k=0;k<l;k+=.5){const xx=(Math.round(x+Math.cos(a)*k)+size)%size,yy=(Math.round(y+Math.sin(a)*k)+size)%size,i=(yy*size+xx)*4,v=data[i]+(j%2?9:-9);data[i]=data[i+1]=data[i+2]=v;}}
 return data;
}
