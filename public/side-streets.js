import * as T from 'three'
import {frontage} from './conservation.js'

// Local rise and lean of the photographed masonry, relative to a
// metre on the wall. Do not rotate the wall or move the entrance.
const alignment={
  11:[-.038,0],19:[-.09,0],25:[0,-.026],32:[-.053,0],
  34:[0,.062],37:[0,.079],40:[0,.056],75:[.032,0],87:[.032,0],
  98:[.034,0],100:[.032,0],117:[.032,0],153:[-.028,0],159:[-.032,-.025]
}
export async function sideStreets(town,floor,render){
  const response=await fetch('/side-streets/walls.json')
  if(!response.ok)throw Error('Side street survey unavailable')
  const loader=new T.TextureLoader()
  const bank=town.getObjectByName('Photostreet-18-849785172-5')
  const data=await response.json()
  const walls=Object.entries(data).map(([id,[camera,x,z,X,Z,h,low]])=>{
    // Boots uses the lower part of photo 4 on the full corner elevation.
    if(id==='4'&&town.getObjectByName('High Street retail fronts'))return ()=>{}
    // The ten-metre Lloyds return already covers all of 171 and
    // the beginning of 172. Preserve the remaining two window groups
    // and omit the pavement in these overlapping North Street views.
    let crop
    if(bank&&id==='171')return ()=>{}
    if(bank&&id==='172'){
      const [,startX,startZ]=data[171]
      const p=bank.geometry.attributes.position
      let length=0
      for(let i=0;i<p.count;i++)length=Math.max(length,Math.hypot(p.getX(i)-startX,p.getZ(i)-startZ))
      const f=(length-Math.hypot(x-startX,z-startZ))/Math.hypot(X-x,Z-z)
      x+=(X-x)*f
      z+=(Z-z)*f
      crop=[.521,.013,.759,.839]
    }
    if(bank&&id==='173')crop=[.294,.031,.866,.813]
    const w=Math.hypot(X-x,Z-z),a=Math.atan2(z-Z,X-x)
    const cx=(x+X)/2,cz=(z+Z)/2
    const group=new T.Group(),proposals=new T.Group()
    const depth=Math.abs(cx)<212&&Math.abs(cz)<108?.245:.035
    group.position.set(cx+Math.sin(a)*depth,floor(cx,cz),cz+Math.cos(a)*depth)
    group.rotation.y=a
    group.name='Survey-'+camera+'-'+id
    if(crop){
      const roof=bank.geometry.attributes.position
      h=-Infinity
      for(let i=0;i<roof.count;i++)h=Math.max(h,roof.getY(i)-group.position.y)
    }
    const height=h-low+.07,cols=Math.ceil(w)
    const geometry=new T.PlaneGeometry(w,height,cols,8)
    const {position:p,uv}=geometry.attributes
    const [l,t,r,b]=crop||[0,0,1,1]
    const [rise,lean]=alignment[id]||[0,0]
    const dx=lean*height/w,dy=rise*w/height
    for(let i=0;i<=cols;i++){
      const f=i/cols,grade=floor(x+(X-x)*f,z+(Z-z)*f)-group.position.y
      for(let j=i;j<p.count;j+=cols+1){
        const v=uv.getY(j)
        p.setY(j,h-height*(1-v)+grade*Math.max(0,1-v*height/1.2))
        uv.setXY(j,l+(r-l)*(f+(0.5-f)*Math.abs(dx)+dx*(.5-v)),
          1-b+(b-t)*(v+(.5-v)*Math.abs(dy)-dy*(f-.5)))
      }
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
