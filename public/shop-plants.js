import * as T from 'three'
import {paints,trim} from './frontage-style.js'
import {planting} from './planting.js'

// Build each species once. Fold each leaf about its midrib and shade the
// lower, inner foliage more heavily than the tips exposed to the sky.
function crown(type){
  const vertices=[],colours=[]
  let seed=199
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function leaf(x,y,z,a,length,width,rise,colour){
    const c=Math.cos(a),s=Math.sin(a),u=x+c*length/2,v=z+s*length/2
    const start=[x,y,z],tip=[x+c*length,y+rise,z+s*length]
    const mid=[u,y+rise*.5+width*.7,v]
    for(const k of [-1,1]){
      const side=[u-k*width*s,y+rise*.5,v+k*width*c]
      vertices.push(...start,...mid,...side,...tip,...mid,...side)
      const light=colour.clone().multiplyScalar(k===1?1:.73).toArray()
      for(let j=0;j<6;j++)colours.push(...light)
    }
  }
  const olive=type==='olive',bay=type==='bay',lavender=type==='lavender'
  const green=new T.Color(olive?'#98ac75':lavender?'#809d78':bay?'#578043':'#64954a')
  for(let i=0;i<(olive?580:380);i++){
    const a=i*2.39996,h=rand()*2-1
    const r=Math.sqrt(1-h*h)*(.13+.19*rand())*(olive?1+.18*Math.sin(a*5):1)
    const y=h*(olive?.43:bay?.32:.23)
    const tint=green.clone().multiplyScalar((.32+.74*rand())*(.8+.4*h))
    leaf(r*Math.cos(a),y,r*Math.sin(a),a+rand()*1.5-.75,.08+rand()*.07,olive?.023:.043,.13*rand()+.055*h,tint)
  }
  if(type==='rose'||lavender||type==='herb'){
    for(let i=0;i<34;i++){
      const a=i*2.4,r=.29*Math.sqrt(rand()),x=r*Math.cos(a),z=r*Math.sin(a)
      const y=.29-r*.48+.06*rand()
      if(lavender){
        const h=.15+.19*rand()
        leaf(x,0,z,a,.05,.006,h,green)
        for(let j=0;j<6;j++)leaf(x+.05*Math.cos(a),h-.07+j*.019,z+.05*Math.sin(a),j*2,.025,.016,.04,new T.Color(j%2?'#ab8ad6':'#755595'))
      }else{
        const flower=new T.Color(type==='herb'?'#ece3c5':i%3?'#d66485':'#ffc6ad')
        for(let k=0;k<8;k++)leaf(x,y,z,k*2.4,type==='herb'?.026:.055,.022,k<4?.024:.056,flower)
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  return geometry
}

export function shopPlants({root,ground,base,put,round,ball,obstacles}){
  const shadow=new T.CircleGeometry(.54,20).rotateX(-Math.PI/2)
  const opacity=new Float32Array(shadow.attributes.position.count*4).fill(1)
  for(let i=3;i<opacity.length;i+=4)opacity[i]=i===3?.76:0
  shadow.setAttribute('color',new T.BufferAttribute(opacity,4))
  const shade=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})
  const foliage=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const crowns=new Map(),pot=new T.CylinderGeometry(.31,.215,.55,24)
  for(const [name,[type,...positions]] of Object.entries(planting)){
    const group=root.getObjectByName('Future-'+name)
    if(!group)continue
    const width=group.userData.width
    if(!crowns.has(type))crowns.set(type,crown(type))
    const tree=type==='bay'||type==='olive'
    const finish=type==='olive'||type==='lavender'?'#c97852':
      type==='rose'?paints.Oxblood:type==='bay'?paints['Bottle green']:paints['Ink blue']
    for(const u of positions){
      const {x,z}=group.localToWorld(new T.Vector3(width*(u-.5),0,tree?.64:.55))
      const size=tree?1:.87
      base(x,ground(x,z),z,x*3)
      obstacles.push([x,z,.33*size+.25])
      put(shadow,'#180e1b',0,.036,0,size,1,size,0,0,shade)
      put(pot,finish,0,.255*size,0,size,size,size)
      put(round,finish,0,.51*size,0,.67*size,.09*size,.67*size)
      put(round,trim,0,.455*size,0,.62*size,.016,.62*size)
      put(round,'#46362b',0,.557*size,0,.59*size,.018,.59*size)
      if(tree){
        const olive=type==='olive',y=olive?1.53:1.36
        put(round,'#775339',0,.94,0,.066,.81,.066)
        for(const s of [-1,1]){
          put(round,'#775339',s*.075,1.24,0,.035,.46,.035,0,-s*.42)
          if(olive)put(crowns.get(type),'#ffffff',s*.18,y-.08,s*.095,.71,.74,.71,0,-s*.35,foliage)
        }
        put(ball,'#294528',0,y,0,.53,.55,.53)
        put(crowns.get(type),'#ffffff',0,y,0,1,1,1,0,0,foliage)
      }else{
        put(ball,'#304928',0,.595,0,.59,.33,.59)
        put(crowns.get(type),'#ffffff',0,.61,0,.87,.88,.87,0,0,foliage)
      }
    }
  }
}
