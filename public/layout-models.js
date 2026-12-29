import * as T from 'three'
import {plantTrees} from './trees.js'
import {furniture} from './layout.js'

// A pool shared between preview and review avoids recreating GPU resources on moves.
export function layoutModels(scene,floor){
  const root=new T.Group(),pool=new Map()
  scene.add(root)
  const matte=new T.MeshStandardMaterial({roughness:.78})
  const box=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,20)
  const ball=new T.SphereGeometry(.5,12,9),arch=new T.TorusGeometry(.17,.026,8,16,Math.PI/2)
  const ring=new T.Mesh(new T.RingGeometry(.96,1,64).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xffbc42,depthTest:false,transparent:true,opacity:.95}))
  ring.renderOrder=5
  root.add(ring)
  const wood='#bd7950',metal='#1d493e',brass='#c3a066'
  function build(kind){
    const model=new T.Group(),batches=new Map()
    function put(shape,color,x,y,z,w,h,d,rz=0,rx=0){
      if(!batches.has(shape))batches.set(shape,[])
      const part=new T.Object3D()
      part.position.set(x,y,z)
      part.scale.set(w,h,d)
      part.rotation.set(rx,0,rz)
      part.updateMatrix()
      batches.get(shape).push([part.matrix,new T.Color(color)])
    }
    if(kind==='tree'){
      model.userData.trees=[[0,0,5,'round']]
      plantTrees(model,()=>0)
      put(round,metal,0,.02,0,1.25,.06,1.25)
      put(round,'#594231',0,.06,0,1.12,.04,1.12)
    }
    if(kind==='bench'){
      for(let i=0;i<5;i++){
        put(box,wood,0,.46,i*.105-.21,1.92,.05,.092)
        put(box,wood,0,.57+i*.104,-.23-i*.014,1.92,.088,.05,0,-.14)
      }
      for(const x of [-.78,.78]){
        put(box,metal,x,.51,-.23,.07,1.06,.065,0,-.13)
        put(box,metal,x,.34,.18,.07,.71,.07)
        put(box,metal,x,.68,0,.075,.07,.56)
        put(box,metal,x,.42,0,.09,.06,.52)
        put(ball,brass,x,.68,.28,.07,.07,.06)
      }
    }
    if(kind==='planter'){
      put(box,metal,0,.3,0,1.32,.64,.64)
      put(box,brass,0,.56,0,1.34,.025,.66)
      for(let i=0;i<40;i++){
        const x=(i%10-4.5)*.126,z=(Math.floor(i/10)-1.5)*.15,y=.69+Math.sin(i*4)*.09
        put(ball,i%2?'#547441':'#335230',x,y,z,.31,.36,.32)
        for(let j=0;j<3;j++)put(ball,i%3?'#ffd6c5':'#c4506a',x+.05*Math.cos(j*2),y+.17,z+.05*Math.sin(j*2),.09,.095,.09)
      }
    }
    if(kind==='rack'){
      put(box,metal,0,.84,0,.61,.052,.052)
      for(const s of [-1,1]){
        put(arch,metal,s*.3,.67,0,1,1,1,s<0?Math.PI/2:0)
        put(round,metal,s*.47,.32,0,.052,.7,.052)
        put(round,brass,s*.47,.57,0,.057,.08,.057)
        put(round,metal,s*.47,.02,0,.16,.06,.16)
      }
    }
    if(kind==='table'){
      put(round,metal,0,.035,0,.55,.09,.55)
      put(round,metal,0,.4,0,.09,.76,.09)
      put(round,wood,0,.77,0,.98,.065,.98)
      put(round,brass,0,.88,0,.115,.16,.115)
      for(const s of [-1,1]){
        const x=.8*s
        for(const u of [-1,1])for(const v of [-1,1])
          put(round,metal,x+.185*u,u===s?.44:.22,.19*v,.037,u===s?.94:.48,.037)
        for(let i=0;i<4;i++)put(box,wood,x,.46,.11*i-.165,.44,.04,.095)
        for(let i=0;i<3;i++)put(box,wood,s*.99,.7+i*.09,0,.045,.075,.44)
        put(round,'#fff4da',s*.29,.821,0,.22,.025,.22)
      }
    }
    for(const [geometry,parts] of batches){
      const mesh=new T.InstancedMesh(geometry,matte,parts.length)
      parts.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
      model.add(mesh)
    }
    root.add(model)
    return model
  }
  function show(items=[],selected=-1){
    for(const models of pool.values())for(const model of models)model.visible=false
    ring.visible=false
    items.forEach(({kind,x,z,angle},i)=>{
      if(!pool.has(kind))pool.set(kind,[])
      const models=pool.get(kind)
      let model=models.find(m=>!m.visible)
      if(!model){model=build(kind);models.push(model)}
      model.visible=true
      model.position.set(x,floor(x,z),z)
      model.rotation.y=angle*Math.PI/180
      if(i===selected){
        ring.visible=true
        ring.position.copy(model.position)
        ring.position.y+=.065
        ring.scale.setScalar(furniture[kind].radius)
      }
    })
  }
  show()
  return show
}
