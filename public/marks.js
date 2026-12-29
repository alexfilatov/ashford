import * as T from 'three'

// Where a business gets its mark: once per side of the building, in the middle of the widest
// shopfront there. [x,z,nx,nz,width], where n points out over the pavement.
export function places(shop){
  const out=[]
  const sides=(shop.fronts||[]).map(([a,b,c,d])=>{
    const l=Math.hypot(c-a,d-b)
    return {l,at:[(a+c)/2,(b+d)/2,(b-d)/l,(c-a)/l,l]}
  }).sort((p,q)=>q.l-p.l)
  for(const {l,at} of sides){
    if(out.length&&(l<3||out.some(o=>o[2]*at[2]+o[3]*at[3]>.5)))continue
    out.push(at)
  }
  return out
}

const leafy=o=>/Foliage|Branches/.test(o.name)
function badge(){
  const c=document.createElement('canvas'),g=c.getContext('2d')
  c.width=c.height=128
  const disc=(r,fill)=>{g.beginPath();g.arc(64,64,r,0,7);g.fillStyle=fill;g.fill()}
  disc(62,'#fffdf6')
  disc(53,'#134f44')
  g.fillStyle='#fffdf6'
  g.beginPath();g.arc(64,37,8.5,0,7);g.fill()
  g.beginPath();g.roundRect(56,53,16,43,4);g.fill()
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  return map
}

// An "i" above each shopfront. Tapping it opens the business; everything around it stays free for ideas.
export function shopMarks(scene,shops,floor,free,town){
  const root=new T.Group(),material=new T.SpriteMaterial({map:badge(),alphaTest:.3,toneMapped:false,fog:false})
  scene.add(root)
  const ray=new T.Raycaster(),v=new T.Vector3(),leaves=[]
  town.traverse(o=>{if(leafy(o))leaves.push(o)})
  // A tree in front would hide the mark, so try along the shopfront and then below the branches.
  const spot=(x,z,nx,nz,width=0)=>{
    const ground=floor(x+nx,z+nz),tries=[]
    for(const up of [4.3,2.6])for(const along of [0,.3,-.3])tries.push([x+nz*along*width,ground+up,z-nx*along*width])
    return tries.find(([a,y,b])=>[4,8].every(d=>{
      ray.set(v.set(a+nx*d,ground+2.2,b+nz*d),new T.Vector3(-nx*d,y-ground-2.2,-nz*d).normalize())
      ray.far=d
      return !ray.intersectObjects(leaves,false).length
    }))||tries[0]
  }
  for(const shop of shops){
    let spots=places(shop)
    // Without a known shopfront, use the nearest open ground around the point on the map.
    if(!spots.length)outer:for(let r=0;r<12;r+=.5)for(let j=0;j<16;j++){
      const nx=Math.sin(j*Math.PI/8),nz=Math.cos(j*Math.PI/8),x=shop.point[0]+r*nx,z=shop.point[1]+r*nz
      if(free(x,z)){spots=[[x,z,nx,nz]];break outer}
    }
    for(const place of spots){
      const mark=new T.Sprite(material),[x,y,z]=spot(...place)
      mark.userData={shop,x,y,z,nx:place[2],nz:place[3]}
      root.add(mark)
    }
  }
  return {
    root,
    // About 32 pixels wide from close by, shrinking with the street and gone from far above.
    place(camera,height,show){
      root.visible=show
      if(!show)return
      const pixel=2*Math.tan(camera.fov*Math.PI/360)/height
      for(const mark of root.children){
        const {x,y,z,nx,nz}=mark.userData
        const far=Math.hypot(camera.position.x-x,camera.position.y-y,camera.position.z-z)
        const size=Math.min(3,Math.max(.7,far*pixel*32))
        mark.visible=size/far/pixel>12
        mark.scale.setScalar(size)
        const offset=size/2+.1+(mark.userData.shop.markerDepth||0)
        mark.position.set(x+nx*offset,y,z+nz*offset)
      }
    },
    // The business whose mark is under a pointer and not behind a building. At least 44 pixels to aim at.
    at(e,camera,canvas,town){
      if(!root.visible)return
      const r=canvas.getBoundingClientRect()
      let best
      for(const mark of root.children){
        if(!mark.visible)continue
        const far=v.copy(mark.position).sub(camera.position).length()
        v.copy(mark.position).project(camera)
        if(v.z>1)continue
        const off=Math.hypot(r.left+(1+v.x)*r.width/2-e.clientX,r.top+(1-v.y)*r.height/2-e.clientY)
        const reach=Math.max(22,mark.scale.x/far*r.height/4/Math.tan(camera.fov*Math.PI/360))
        if(off<=reach&&(!best||off<best.off))best={off,mark,far}
      }
      if(!best)return
      ray.set(camera.position,v.copy(best.mark.position).sub(camera.position).normalize())
      ray.far=best.far-best.mark.scale.x/2
      return ray.intersectObject(town,true).some(h=>!leafy(h.object))?undefined:best.mark.userData.shop
    }
  }
}
