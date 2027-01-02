import * as T from 'three'

function surface(part){
  const {color,material}=part
  const finish=new T.MeshStandardMaterial({color,roughness:material==='glass'?.15:.85})
  if(material==='glass')finish.emissive.set(color).multiplyScalar(.22)
  if(!['brick','timber','slate'].includes(material))return finish
  const tile=document.createElement('canvas')
  tile.width=tile.height=256
  const c=tile.getContext('2d')
  c.fillStyle='#999'
  c.fillRect(0,0,256,256)
  const timber=material==='timber',rows=timber?1:material==='brick'?12:6
  const width=timber?32:64,height=256/rows
  for(let i=0;i<rows;i++)for(let j=-1;j<256/width;j++){
    const value=225+((i*17+j*7+21)%30)
    c.fillStyle='rgb('+[value,value,value].join(',')+')'
    c.fillRect(j*width+(i%2)*width/2,i*height,width-2,height-2)
  }
  const map=new T.CanvasTexture(tile)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(part.w,part.h)
  finish.map=map
  return finish
}

function geometry(shape){
  if(shape==='sphere')return new T.SphereGeometry(.5,16,12)
  if(shape==='cylinder')return new T.CylinderGeometry(.5,.5,1,20)
  if(shape==='gable'){
    const profile=new T.Shape()
    profile.moveTo(-.5,-.5)
    profile.lineTo(0,.5)
    profile.lineTo(.5,-.5)
    profile.closePath()
    return new T.ExtrudeGeometry(profile,{depth:1,bevelEnabled:false}).center().rotateY(Math.PI/2)
  }
  return new T.BoxGeometry()
}

export function overlay(data){
  const root=new T.Group()
  root.position.fromArray(data.point)
  for(const version of ['today','future']){
    const group=new T.Group()
    group.name=version
    for(const part of data[version]){
      const mesh=new T.Mesh(geometry(part.shape),surface(part))
      mesh.position.set(part.x,part.y,part.z)
      mesh.rotation.y=T.MathUtils.degToRad(part.yaw)
      mesh.scale.set(part.w,part.h,part.d)
      group.add(mesh)
    }
    root.add(group)
  }
  return root
}

export async function loadEdits({scene,node,canvas,render,focus,id,isFuture}){
  const groups=[]
  function update(){
    for(const root of groups)for(const group of root.children)
      group.visible=group.name===(isFuture()?'future':'today')
    render()
  }
  const res=await fetch('/.netlify/functions/map-edits',{cache:id?'no-store':'default'})
  if(!res.ok)throw Error('Map additions unavailable')
  for(const data of await res.json())groups.push(overlay(data))
  if(id){
    const draft=await fetch('/.netlify/functions/improve?draft='+encodeURIComponent(id),{
      headers:{Authorization:'Bearer '+sessionStorage.owner}
    })
    if(!draft.ok)throw Error('Sign in again or select a current draft.')
    const data=await draft.json(),root=overlay(data)
    groups.push(root)
    focus(data)
    const bar=node('div','',canvas.parentElement,'map-admin')
    const button=node('button','Show original',bar)
    button.onclick=()=>{
      root.visible=!root.visible
      button.textContent=root.visible?'Show original':'Show draft'
      render()
    }
    node('a','Back to requests',bar).href='/admin.html'
  }
  for(const group of groups)scene.add(group)
  update()
  return update
}
