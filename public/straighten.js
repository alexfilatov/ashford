// Pull the four corners of a wall out of a photo into an upright rectangle.
// Corners run clockwise from the upper left, in source pixels.
export function homography(corners){
  const m=[]
  ;[[0,0],[1,0],[1,1],[0,1]].forEach(([u,v],i)=>{
    const [x,y]=corners[i]
    m.push([u,v,1,0,0,0,-x*u,-x*v,x],[0,0,0,u,v,1,-y*u,-y*v,y])
  })
  for(let c=0;c<8;c++){
    let p=c
    for(let r=c+1;r<8;r++)if(Math.abs(m[r][c])>Math.abs(m[p][c]))p=r
    ;[m[c],m[p]]=[m[p],m[c]]
    for(let r=0;r<8;r++){
      if(r===c)continue
      const f=m[r][c]/m[c][c]
      for(let k=c;k<9;k++)m[r][k]-=f*m[c][k]
    }
  }
  return m.map((row,i)=>row[8]/row[i])
}
// True while the outline does not cross itself or fold inwards.
export function convex(corners){
  return corners.every(([x,y],i)=>{
    const [a,b]=corners[(i+1)%4],[c,d]=corners[(i+2)%4]
    return (a-x)*(d-b)-(b-y)*(c-a)>1
  })
}
export function straighten({data,width,height},corners,W,H,out=new Uint8ClampedArray(W*H*4)){
  const [a,b,c,d,e,f,g,h]=homography(corners)
  for(let j=0,o=0;j<H;j++)for(let i=0;i<W;i++,o+=4){
    const u=(i+.5)/W,v=(j+.5)/H,w=g*u+h*v+1
    const x=Math.min(width-1.001,Math.max(0,(a*u+b*v+c)/w-.5)),y=Math.min(height-1.001,Math.max(0,(d*u+e*v+f)/w-.5))
    const X=x|0,Y=y|0,s=x-X,t=y-Y,p=4*(Y*width+X),q=p+4*width
    for(let k=0;k<3;k++)out[o+k]=(1-t)*((1-s)*data[p+k]+s*data[p+4+k])+t*((1-s)*data[q+k]+s*data[q+4+k])
    out[o+3]=255
  }
  return out
}
