import {mobilePhotos} from './mobile.js'
import * as T from 'three'

// Project a vertical strip onto each wall, correcting for perspective.
export function surveyPanels(folder,size,render){
  const maps=new Map()
  function material(id){
    if(!maps.has(id)){
      const m=new T.MeshBasicMaterial({visible:false})
      const path=folder+id+'.jpg'
      const show=()=>{m.visible=true;render()}
      if(mobilePhotos){
        m.map=new T.Texture()
        mobilePhotos.defer(m.map,done=>new T.ImageLoader().load(path,image=>{
          m.map.image=image
          m.map.needsUpdate=true
          done()
          show()
        },undefined,done))
      }else m.map=new T.TextureLoader().load(path,show)
      m.map.colorSpace=T.SRGBColorSpace
      m.map.anisotropy=8
      maps.set(id,m)
    }
    return maps.get(id)
  }
  return function panel(parent,id,l,r,base,top,crop,depth=.045,rows=1){
    // Read by index. Some WebKit clients fail while unpacking a crop in
    // the parameter list, before the function body can report which photo.
    const dimensions=size[id]
    if(!crop||!dimensions)throw new TypeError('Missing photo coordinates for '+folder+id)
    const w=dimensions[0],h=dimensions[1]
    const x=crop[0],y=crop[1],Y=crop[2],X=crop[3],t=crop[4],Tb=crop[5]
    const bottomX=crop[6]??x,bottomRight=crop[7]??X
    if(![w,h,x,y,Y,X,t,Tb,bottomX,bottomRight].every(Number.isFinite)||
       w<=0||h<=0||Y<=y||Tb<=t)throw new RangeError('Invalid photo coordinates for '+folder+id)
    // The nearer edge occupies more pixels per metre. The projected
    // midpoint must therefore lie closer to the shorter (far) edge.
    const leftHeight=Y-y,rightHeight=Tb-t
    const grade=base<.5 ? parent.userData.grade||0 : 0
    const oblique=leftHeight!==rightHeight||x!==bottomX||X!==bottomRight
    const g=new T.PlaneGeometry(1,1,32,Math.max(rows,grade||oblique?8:1))
    const {position,uv}=g.attributes
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),v=uv.getY(i)
      const f=u*leftHeight/((1-u)*rightHeight+u*leftHeight)
      const left=Y+(y-Y)*v,right=Tb+(t-Tb)*v
      // Optional bottom x coordinates follow the jambs in tilted shots.
      const lx=bottomX+(x-bottomX)*v,rx=bottomRight+(X-bottomRight)*v
      uv.setXY(i,(lx+(rx-lx)*f)/w,1-(left+(right-left)*f)/h)
      const at=l+(r-l)*u
      // Fit only the plinth to the pavement. Carrying the street
      // gradient through the upper floors tilts every lintel and sill.
      const height=base+v*(top-base)
      position.setXYZ(i,at,height+grade*at*Math.max(0,1-(height-base)/1.2),depth)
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

// The GLB already contains the backing walls. A failed photo overlay
// should leave them visible and allow the next row to load.
export function buildFrontages(town,render,builders){
  const rows=[]
  for(const build of builders){
    const start=town.children.length
    try{
      const row=build(town,render)
      if(row)rows.push(row)
    }catch(error){
      // Builders append groups before filling them with strips and trims.
      // Remove unfinished groups so neither viewing mode can pick them.
      while(town.children.length>start)town.remove(town.children[town.children.length-1])
      console.warn('Skipping frontage '+build.name,error)
    }
  }
  return rows
}
