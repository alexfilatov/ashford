import * as T from 'three'
import {profiles} from './elevation-profiles.js'
import {frame} from './survey-panels.js'

// Keep the existing UVs, pavement grade and any hand-modelled bay depth.
// Insert cuts at architectural edges instead of extruding a uniform grid.
const clamp=x=>Math.max(0,Math.min(1,x))
const mix=(a,b,t)=>a+(b-a)*t
function relief(profile,w,h){
  const xs=[.045,w-.045],ys=[.045,h-.045]
  const parts=profile.map(([kind,l,r,t,b])=>{
    l*=w/100;r*=w/100;t*=h/100;b*=h/100
    const bevel=kind==='bay'?Math.min(.57,(r-l)*.24):.025
    xs.push(l,l+bevel,r-bevel,r)
    ys.push(t,t+.025,b-.025,b)
    if(kind==='window')ys.push(b+.02,b+.085,b+.11)
    if(kind==='fascia')ys.push(t+.055,t+.08)
    const radius=(r-l)/2
    const rise=Math.min(radius,(b-t)*.3)
    if(kind==='arch')for(let i=1;i<=8;i++){
      const angle=i*Math.PI/16
      xs.push(l+radius*(1-Math.cos(angle)),r-radius*(1-Math.cos(angle)))
      ys.push(t+rise*(1-Math.sin(angle)))
    }
    return {kind,l,r,t,b,bevel,radius,rise}
  })
  return {xs,ys,at(x,y){
    let z=.078,shade=1
    for(const {kind,l,r,t,b,bevel,radius,rise} of parts){
      if(x<l||x>r||y<t||y>b+.11)continue
      const side=Math.min(x-l,r-x)
      const edge=clamp(side/bevel)
      if(kind==='window'&&y>b){
        const sill=edge*clamp(Math.min(y-b,b+.11-y)/.02)
        z+=.075*sill
        shade-=.11*sill
        continue
      }
      if(y>b)continue
      const head=kind==='arch'?t+rise*(1-Math.sqrt(clamp(1-((x-l-radius)/radius)**2))):t
      const f=edge*clamp(Math.min(y-head,b-y)/.025)
      if(kind==='bay')z+=.30*f
      else if(kind==='ledge')z+=.115*f
      else if(kind==='fascia'){
        z+=f*(.119+.041*clamp((t+.08-y)/.025))
      }else{
        z-=f*(kind==='door' ? .076 : .062)
        shade-=f*(kind==='door' ? .13 : .055)
      }
    }
    // Flush at party walls, roof and sill line. No open edges at corners.
    const end=clamp(Math.min(x,w-x,y,h-y)/.045)
    return [Math.max(0,z)*end,Math.max(.6,shade)]
  }}
}

function cuts(start,end,divisions,features){
  const values=new Set(Array.from({length:divisions+1},(_,i)=>i/divisions))
  for(const p of features){
    const f=(p-start)/(end-start)
    if(f>0&&f<1)values.add(f)
  }
  return [...values].sort((a,b)=>a-b).filter((f,i,a)=>!i||f-a[i-1]>.00001||f===1)
}

// Measured rise/run of cornices and jambs in the original panoramas.
// Resample inside the wall texture so adjoining shops never bleed across.
const alignment={
  '02-1153855991-3':[-.052,0],
  '02-r13378414-14':[.034,0],
  '04-r13378414-15':[.01,-.026],
  '09-r13378414-18':[.048,0],
  '17-857781600-1':[-.088,0],
  '18-849785172-5':[.019,0],
  '19-849785172-6':[-.026,-.012],
  '20-857781600-1':[-.045,0],
  '42-444769364-0':[-.019,0]
}
// Interpolate only within each perspective-corrected survey patch.
function shape(mesh,field,bounds,world){
  const {position:p,uv}=mesh.geometry.attributes
  const {left,right,top,bottom}=bounds
  const cols=world?1:mesh.geometry.parameters.widthSegments
  const rows=world?1:mesh.geometry.parameters.heightSegments
  const [rise,lean]=world&&alignment[mesh.name.slice(12)]||[0,0]
  const dx=lean*(bottom-top)/(right-left),dy=rise*(right-left)/(bottom-top)
  const samples=[]
  if(world){
    for(let i=0;i<uv.count;i++){
      if(uv.getY(i)>.999)samples.push([uv.getX(i),p.getY(i)])
    }
    samples.sort((a,b)=>a[0]-b[0])
  }
  const xx=cuts(left,right,Math.max(cols,samples.length-1),field.xs)
  const yy=cuts(top,bottom,rows,world?[...field.ys,world.height-1.2]:field.ys)
  const g=new T.PlaneGeometry(1,1,xx.length-1,yy.length-1)
  const pos=g.attributes.position,tex=g.attributes.uv
  const color=new T.BufferAttribute(new Float32Array(pos.count*3),3)
  let i=0
  for(const v of yy)for(const u of xx){
    const x=mix(left,right,u),y=mix(top,bottom,v)
    const [d,c]=field.at(x,y)
    if(world){
      const {group,height}=world
      const angle=group.rotation.y,cs=Math.cos(angle),sn=Math.sin(angle)
      const base=group.position
      const f=u*(samples.length-1),j=Math.floor(f)
      const pavement=samples.length?mix(samples[j][1],samples[Math.ceil(f)][1],f-j):base.y+group.userData.grade*x
      pos.setXYZ(i,base.x+x*cs+d*sn,base.y+height-y+(pavement-base.y)*clamp(1-(height-y)/1.2),base.z-x*sn+d*cs)
      const s=u*(1-Math.abs(dx))+Math.abs(dx)/2+dx*(v-.5)
      const t=v*(1-Math.abs(dy))+Math.abs(dy)/2+dy*(u-.5)
      tex.setXY(i,.002+.996*s,t)
    }else{
      const a=Math.min(cols-1,Math.floor(u*cols)),b=Math.min(rows-1,Math.floor(v*rows))
      const j=b*(cols+1)+a,k=j+cols+1,du=u*cols-a,dv=v*rows-b
      const sample=(attr,n)=>{
        const get=q=>attr.array[q*attr.itemSize+n]
        return mix(mix(get(j),get(j+1),du),mix(get(k),get(k+1),du),dv)
      }
      pos.setXYZ(i,sample(p,0),sample(p,1),sample(p,2)+d)
      tex.setXY(i,sample(uv,0),sample(uv,1))
    }
    color.setXYZ(i,c,c,c)
    i++
  }
  g.computeVertexNormals()
  for(let j=0;j<pos.count;j++){
    const n=g.attributes.normal
    const facing=world?n.getX(j)*Math.sin(world.group.rotation.y)+n.getZ(j)*Math.cos(world.group.rotation.y):n.getZ(j)
    const c=color.getX(j)*(.71+.29*clamp(facing)+.08*n.getY(j))
    color.setXYZ(j,c,c,c)
  }
  g.setAttribute('color',color)
  return g
}

// Some survey strips cover only one end of the old panorama. Leave the
// backing flat underneath the new photograph so it cannot poke through.
const partial={
  '35-399511378-3':[0,.884],
  '22-857781600-1':[0,1,1,.636],
  '16-380936907-6':[0,1,1,.619],
  '38-399511377-0':[.69,1],
  '42-546433833-0':[.399,1,.48],
  '48-474390622-2':[.29,1]
}

export function elevationDepth(town,rows){
  const original=[],shaded=new Set(),surveyed=new Set(),frames=new Map(),holder=new T.Group()
  for(const wall of town.children){
    if(!wall.name.startsWith('Photo'))continue
    const id=wall.name.replace(/^Photo(street-)?/,'')
    if(!profiles[id])continue
    frames.set(id,frame(town,wall.name,holder))
  }
  for(const row of rows)row.traverse(group=>{
    if(!group.isGroup)return
    const id=group.userData.elevation||group.name.replace(/^Survey-(?:Photo(?:street-)?)?/,'')
    if(!profiles[id])return
    const wall=frames.get(id)
    const [w,h,base=0]=group.userData.extent||[wall?.width,wall?.height]
    if(!w||!h)return
    const field=relief(profiles[id],w,h)
    for(const mesh of group.children){
      if(!mesh.userData.surveyPanel)continue
      const p=mesh.geometry.attributes.position
      const last=mesh.geometry.parameters.widthSegments
      const left=p.getX(0),right=p.getX(last)
      const top=h+base-p.getY(0),bottom=h+base-p.getY(p.count-last-1)
      if(top>=h||bottom<=0||right<=left||p.getZ(0)<0)continue
      surveyed.add(id)
      shaded.add(mesh.material)
      mesh.geometry=shape(mesh,field,{left,right,top,bottom})
      mesh.material.vertexColors=true
    }
  })
  // Some dormers, gables and corner returns share a loaded material with
  // the main face. Supply a neutral colour where no shading was generated.
  town.traverse(mesh=>{
    if(!shaded.has(mesh.material)||!mesh.geometry||mesh.geometry.attributes.color)return
    const rgb=new Float32Array(mesh.geometry.attributes.position.count*3).fill(1)
    mesh.geometry.setAttribute('color',new T.BufferAttribute(rgb,3))
  })
  for(const [id,world] of frames){
    if(surveyed.has(id)&&!partial[id])continue
    const mesh=town.getObjectByName('Photostreet-'+id)||town.getObjectByName('Photo'+id)
    const {width:w,height:h}=world
    const field=relief(profiles[id],w,h)
    if(partial[id]){
      const [l,r,b=1,t=0]=partial[id],at=field.at
      field.xs.push(l*w,r*w)
      field.ys.push(t*h,b*h)
      field.at=(x,y)=>x<=l*w||x>=r*w||y>=b*h||y<=t*h?[0,1]:at(x,y)
    }
    const detailed=shape(mesh,field,{left:0,right:w,top:0,bottom:h},world)
    const material=mesh.material.clone()
    material.vertexColors=true
    original.push({mesh,detailed,material,flat:mesh.geometry,plain:mesh.material})
  }
  // Future uses the original right-hand vertex as its anchor. Restore
  // both the geometry and material before it measures any footprint.
  return today=>{
    for(const {mesh,detailed,material,flat,plain} of original){
      mesh.geometry=today?detailed:flat
      mesh.material=today?material:plain
    }
  }
}
