import * as T from 'three'
import {frontage} from './conservation.js'

export async function sideStreets(town,floor,render){
  const response=await fetch('/side-streets/walls.json')
  if(!response.ok)throw Error('Side street survey unavailable')
  const loader=new T.TextureLoader()
  const walls=Object.entries(await response.json()).map(([id,[camera,x,z,X,Z,h,low]])=>{
    // Boots uses the lower part of photo 4 on the full corner elevation.
    if(id==='4'&&town.getObjectByName('High Street retail fronts'))return ()=>{}
    const w=Math.hypot(X-x,Z-z),a=Math.atan2(z-Z,X-x)
    const cx=(x+X)/2,cz=(z+Z)/2
    const group=new T.Group(),proposals=new T.Group()
    const depth=Math.abs(cx)<212&&Math.abs(cz)<108?.245:.035
    group.position.set(cx+Math.sin(a)*depth,floor(cx,cz),cz+Math.cos(a)*depth)
    group.rotation.y=a
    group.name='Survey-'+camera+'-'+id
    const geometry=new T.PlaneGeometry(w,h-low+.07,Math.ceil(w),1)
    const p=geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const f=p.getX(i)/w+.5
      p.setY(i,p.getY(i)>0?h:floor(x+(X-x)*f,z+(Z-z)*f)-group.position.y+low-.07)
    }
    const material=new T.MeshStandardMaterial({roughness:1})
    const wall=new T.Mesh(geometry,material)
    wall.receiveShadow=true
    group.add(wall,proposals)
    group.visible=false
    town.add(group)
    const corner=(id==='2'&&town.getObjectByName('83–87 High Street'))||
      ((id==='5'||id==='7')&&town.getObjectByName('Survey-Photohighst54side'))
    let loading=false,retry=0,lastMode
    return (px,pz,range,future)=>{
      // Newer surveys cover the returns at Kokoro and 54 High Street.
      if(corner&&!future){
        group.visible=false
        return
      }
      const near=Math.hypot(cx-px,cz-pz)<range
      if(near&&!loading&&!material.map&&Date.now()>retry){
        loading=true
        loader.load('/side-streets/'+id+'.jpg',map=>{
          map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
          material.map=map;material.needsUpdate=true
          loading=false;render()
        },undefined,()=>{loading=false;retry=Date.now()+30000})
      }
      // The High Street Boots return already covers survey panel 4.
      group.visible=near&&!!material.map&&!(future&&id==='4')
      if(!group.visible||lastMode===future)return
      lastMode=future
      if(future&&!proposals.children.length){
        const base=Math.min(floor(x,z),floor(X,Z))-group.position.y+low-.07
        proposals.position.y=base
        frontage(proposals,'side'+id,w,h-base,render)
      }
      proposals.visible=future
      material.emissiveMap=material.map
      material.emissive.setHex(future?0x866348:0x373737)
    }
  })
  return (x,z,distance,future)=>{
    const range=distance>480?0:Math.max(95,distance*.8)
    for(const update of walls)update(x,z,range,future)
  }
}
