// OSM way 849785170 contains both businesses. Panorama 13 shows Brit Vape
// in the first quarter and a separate entrance up to the first Starbucks
// display window. These are visual estimates, not lease boundaries.
export const sharedWall='Photostreet-13-849785170-2'
export const coffeeStart=.38

// Panorama 14 overlaps 13. Stop at the downpipe beside Holland & Barrett.
// Shift only the two internal photo joins along the straight adjoining wall
// so the partial photograph keeps its scale. The two OSM endpoints stay put.
export const joins=[0,.44,.83,1]
export function alignShopPhotos(town){
  const walls=[18,15,14].map(id=>town.getObjectByName('Photostreet-'+id+'-849785171-1'))
  if(walls.some(w=>!w))return
  const first=walls[0].geometry.attributes,last=walls[2].geometry.attributes
  let i=0
  for(let j=1;j<first.uv.count;j++)if(first.uv.getX(j)<first.uv.getX(i))i=j
  const x=first.position.getX(i),z=first.position.getZ(i)
  const dx=last.position.getX(0)-x,dz=last.position.getZ(0)-z
  walls.forEach(({geometry},k)=>{
    const {position,uv}=geometry.attributes
    for(let j=0;j<position.count;j++){
      const col=uv.getX(j)
      const u=col<=.00201?0:col>=.99799?1:(col-.002)/.996
      const f=joins[k]+u*(joins[k+1]-joins[k])
      position.setX(j,x+dx*f)
      position.setZ(j,z+dz*f)
      if(k===2)uv.setX(j,.002+.38*u)
    }
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
  })
}
