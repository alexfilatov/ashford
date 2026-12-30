import * as T from 'three'

// Project a vertical strip onto each wall, correcting for perspective.
export function surveyPanels(folder,size,render){
  const maps=new Map()
  function material(id){
    if(!maps.has(id)){
      const m=new T.MeshBasicMaterial({visible:false})
      m.map=new T.TextureLoader().load(folder+id+'.jpg',()=>{
        m.visible=true
        render()
      })
      m.map.colorSpace=T.SRGBColorSpace
      m.map.anisotropy=8
      maps.set(id,m)
    }
    return maps.get(id)
  }
  return function panel(parent,id,l,r,base,top,[x,y,Y,X,t,Tb],depth=.045,rows=1){
    const [w,h]=size[id]
    const g=new T.PlaneGeometry(1,1,32,rows)
    const {position,uv}=g.attributes
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),v=uv.getY(i)
      const f=u*(Tb-t)/((1-u)*(Y-y)+u*(Tb-t))
      const left=Y+(y-Y)*v,right=Tb+(t-Tb)*v
      uv.setXY(i,(x+(X-x)*f)/w,1-(left+(right-left)*f)/h)
      const at=l+(r-l)*u
      position.setXYZ(i,at,(base+v*(top-base))+(parent.userData.grade||0)*at,depth)
    }
    const mesh=new T.Mesh(g,material(id))
    mesh.userData.surveyPanel=true
    parent.add(mesh)
    return mesh
  }
}

// Align a local coordinate system to the panorama edges and pavement grade.
export function frame(town,name,parent){
  const wall=town.getObjectByName(name)
  if(!wall)return
  const {position,uv}=wall.geometry.attributes
  let lo=0,hi=0,top=-Infinity,left=Infinity,right=Infinity
  for(let i=0;i<position.count;i++){
    const u=uv.getX(i)
    if(u<uv.getX(lo))lo=i
    if(u>uv.getX(hi))hi=i
  }
  // A cropped texture may end before u=1.
  for(let i=0;i<position.count;i++){
    const u=uv.getX(i),y=position.getY(i)
    if(u===uv.getX(lo))left=Math.min(left,y)
    if(u===uv.getX(hi))right=Math.min(right,y)
    top=Math.max(top,y)
  }
  const dx=position.getX(hi)-position.getX(lo),dz=position.getZ(hi)-position.getZ(lo)
  const width=Math.hypot(dx,dz)
  const group=new T.Group()
  group.name='Survey-'+name
  group.position.set(position.getX(lo),left,position.getZ(lo))
  group.rotation.y=Math.atan2(-dz,dx)
  group.userData.grade=(right-left)/width
  parent.add(group)
  return {group,width,height:top-left}
}

export function slope(town,g,w,y0,y1,d0,d1){
  const tiles=town.getObjectByName('Roofs').material
  const surface=new T.PlaneGeometry(w,1)
  const {position,uv}=surface.attributes
  const colors=[]
  for(let i=0;i<4;i++){
    const u=uv.getX(i),v=uv.getY(i)
    position.setXYZ(i,u*w,v?y1:y0,v?-d1:-d0)
    uv.setXY(i,u*w,1000+v*Math.hypot(d1-d0,y1-y0))
    colors.push(.17,.106,.071)
  }
  surface.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  surface.computeVertexNormals()
  const mesh=new T.Mesh(surface,tiles)
  mesh.receiveShadow=true
  g.add(mesh)
}
