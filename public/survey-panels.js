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
    parent.add(mesh)
    return mesh
  }
}
