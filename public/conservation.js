import {sharedWall,coffeeStart} from './high-street-bays.js'
import * as T from 'three'
import {shopReview} from './shop-review.js'
import {photos} from './frontage-photos.js'

const materials=new Map()
function photograph(path,render){
  if(!materials.has(path)){
    const map=new T.TextureLoader().load(path,()=>{
      material.visible=true
      render()
    })
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=8
    // Leave the surveyed building visible until the photograph is ready.
    const material=new T.MeshBasicMaterial({map,visible:false})
    materials.set(path,material)
  }
  return materials.get(path)
}

// Keep the reference studies' perspective corrections and the original
// doorway positions, including the entrance spanning two panels at H&B.
// A straight-on texture can override the guide's street-level photograph.
function study(group,[,file,l,r,top,corners,texture],width,height,render){
  const geometry=new T.PlaneGeometry((r-l)*width,(1-top)*height)
  for(const [i,k] of [0,1,3,2].entries()){
    geometry.attributes.uv.setXY(i,corners[2*k],1-corners[2*k+1])
  }
  const mesh=new T.Mesh(geometry,photograph(texture??'/comparisons/'+file+'-proposal.jpg',render))
  mesh.position.set((l+r-1)*width/2,(1-top)*height/2,.16)
  mesh.userData.action='shopfront-guide'
  group.add(mesh)
}

const fullElevation=new Set([12,14,15,16])
function tile(sheet,cell){
  if(fullElevation.has(sheet))return [0,0,1,1]
  const wide=sheet===10||sheet===11
  const row=wide?cell:Math.floor(cell/3),col=cell%3
  const xs=wide?[0,1]:sheet===3&&!row?[0,512/1536,1050/1536,1]:[0,1/3,2/3,1]
  const ys=sheet===9?[0,273/1024,515/1024,.75,1]:[0,.25,.5,.75,1]
  const x=wide?0:col
  return [xs[x]+.003,ys[row]+.005,xs[x+1]-.003,ys[row+1]-.005]
}

export function frontage(group,name,width,height,render){
  const review=shopReview[name]
  if(review?.[0]==='study')study(group,review,width,height,render)
  if(!photos[name])return
  if(name===sharedWall){
    const top=photos[name][2]
    const upper=new T.Mesh(new T.PlaneGeometry(width,height*top),
      photograph('/frontages/89-91-upper.jpg',render))
    upper.position.set(0,height*(1-top/2),.035)
    upper.userData.action='whole-front'
    group.add(upper)
    // The first third of tile 9:0 shows a neighbour from the overlapping view.
    panel(group,[9,0,top,.333,1],width,height,render,0,coffeeStart)
    panel(group,photos[name],width,height,render,coffeeStart,1)
    return
  }
  const left=review?.[1]==='barber'?review[3]:0
  const right=review?.[1]==='health'?review[2]:1
  panel(group,photos[name],width,height,render,left,right)
}

function panel(group,[sheet,cell,top,start=0,end=1],width,height,render,left,right){
  const [l,t,r,b]=tile(sheet,cell)
  // Keep complete elevations flush. Project only the trim on shopfronts.
  const profile=fullElevation.has(sheet)?[[0,.025],[1,.025]]:
    [[0,.13],[.026,.13],[.038,.075],[.22,.075],[.236,.09],[.25,.04],[1,.04]]
  const geometry=new T.PlaneGeometry(width,height,1,profile.length-1)
  const {position,uv}=geometry.attributes
  for(const [row,[v,depth]] of profile.entries()){
    for(const side of [0,1]){
      const u=side?end:start
      const x=side?right:left
      position.setXYZ(row*2+side,(x-.5)*width,height*(1-top)*(1-v),depth)
      uv.setXY(row*2+side,l+(r-l)*u,1-t-(b-t)*v)
    }
  }
  group.add(new T.Mesh(geometry,photograph('/frontages/'+sheet+'.jpg',render)))
}
