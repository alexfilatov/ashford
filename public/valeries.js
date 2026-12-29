import * as T from 'three'

// The supplied Street View looks up at the front only. Retain the surveyed
// roof behind the parapet. Dimensions are estimates from the two sash bays.
export function valeriesRoof(town,render){
  const wall=town.getObjectByName('Photostreet-43-444769365-3')
  if(!wall)return
  const {position:p,uv}=wall.geometry.attributes
  let left=0,right=0,top=-Infinity
  for(let i=0;i<p.count;i++){
    if(uv.getX(i)<uv.getX(left))left=i
    if(uv.getX(i)>uv.getX(right))right=i
    top=Math.max(top,p.getY(i))
  }
  const dx=p.getX(right)-p.getX(left),dz=p.getZ(right)-p.getZ(left)
  const width=Math.hypot(dx,dz)
  const roof=new T.Group()
  roof.name='ValeriesPediment'
  roof.position.set(p.getX(left),top,p.getZ(left))
  roof.rotation.y=Math.atan2(-dz,dx)
  town.add(roof)

  const stone=new T.MeshStandardMaterial({color:0xfff8e8})
  const shadow=new T.MeshStandardMaterial({color:0xc4b9a5})
  const flashing=new T.MeshStandardMaterial({color:0x807e79})
  function add(geometry,material,x,y,z){
    const mesh=new T.Mesh(geometry,material)
    mesh.position.set(x,y,z)
    mesh.castShadow=mesh.receiveShadow=true
    roof.add(mesh)
    return mesh
  }
  function ledge(x,y,length,h,depth,material){
    add(new T.BoxGeometry(length,h,depth),material,x,y,depth/2-.46)
  }
  // The cornice ends over the passage, before the adjoining house.
  const span=.66*width,centre=.34*width,half=.218*width,rise=1.14
  ledge(span/2,.075,span,.22,.54,stone)
  ledge(span/2,.195,span,.04,.59,shadow)
  ledge(span/2,.27,span,.11,.67,stone)
  ledge(span/2,.337,span,.025,.69,flashing)

  const outline=new T.Shape()
  outline.moveTo(-half,0)
  outline.lineTo(half,0)
  outline.lineTo(0,rise)
  outline.closePath()
  add(new T.ExtrudeGeometry(outline,{depth:.52,bevelEnabled:false}),stone,centre,.34,-.46)
  // Mitre each continuous course at the ridge and cut its feet level
  // with the horizontal cornice, including the projecting lead cap.
  function course(lo,hi,depth,material){
    const inner=half*lo/rise,outer=half*hi/rise
    const band=new T.Shape()
    band.moveTo(-outer,0)
    band.lineTo(-inner,0)
    band.lineTo(0,lo)
    band.lineTo(inner,0)
    band.lineTo(outer,0)
    band.lineTo(0,hi)
    band.closePath()
    add(new T.ExtrudeGeometry(band,{depth,bevelEnabled:false}),material,centre,.34,-.46)
  }
  course(rise-.105,rise-.05,.59,shadow)
  course(rise-.05,rise+.08,.67,stone)
  course(rise+.08,rise+.115,.69,flashing)
  // Sample only the recessed triangle, avoiding the sky, lantern and
  // perspective of the surrounding street. The white horse stays on axis.
  const face=new T.BufferGeometry()
  face.setAttribute('position',new T.Float32BufferAttribute([-half,0,0,half,0,0,0,rise,0],3))
  face.setAttribute('uv',new T.Float32BufferAttribute([164,220,687,166,427,82].map(
    (v,i)=>i%2?1-v/1167:v/1114),2))
  face.computeVertexNormals()
  const map=new T.TextureLoader().load('/valeries-pediment.png',render)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  add(face,new T.MeshStandardMaterial({map}),centre,.34,.063)
}
