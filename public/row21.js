import * as T from 'three'
import {surveyPanels} from './survey-panels.js'
import {valeriesRoof} from './valeries.js'

// Tilman2007, 23 May 2026. Pixel references use the 500 × 750 Commons
// previews. Fractions follow the street from left to right, facing south.
export const bays21='Photostreet-44-444769366-1'
export const bays25='Photostreet-43-444769365-3'
const bays31A='Photostreet-42-1496414462-1'
const bays31='Photostreet-41-1496414462-1'
const divider=.52
const passage=[.515,.618]

function frame(town,name,parent){
  const wall=town.getObjectByName(name)
  if(!wall)return
  const {position,uv}=wall.geometry.attributes
  let lo=0,hi=0,top=-Infinity,left=Infinity,right=Infinity
  for(let i=0;i<position.count;i++){
    const u=uv.getX(i),y=position.getY(i)
    if(u<uv.getX(lo))lo=i
    if(u>uv.getX(hi))hi=i
    if(u<.003)left=Math.min(left,y)
    if(u>.997)right=Math.min(right,y)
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

export function lowerStreet(town,render){
  const today=new T.Group()
  today.name='21–27 and 31–31A High Street'
  town.add(today)
  const size=Object.fromEntries([21,23,25,27].map(n=>[n,[500,750]]))
  size[31]=[960,640]
  const panel=surveyPanels('/row21/',size,render)
  const lime=new T.MeshStandardMaterial({color:0xf0e8d8})
  const slate=new T.MeshStandardMaterial({color:0x4d4540})
  function box(group,material,x,y,z,w,h,d){
    const m=new T.Mesh(new T.BoxGeometry(w,h,d),material)
    m.position.set(x,y,z)
    m.castShadow=m.receiveShadow=true
    group.add(m)
    return m
  }
  function slope(g,w,y0,y1,d0,d1){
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
  const pair=frame(town,bays25,today)
  if(pair){
    const {group:g,width:w,height:h}=pair
    // Join the two views on plain render. The second angle sees behind
    // the lamp column in the first and shows the separate black door at 27.
    const main=panel(g,25,0,.474*w,-.05,h,[22,227,599,344,191,601],.098)
    panel(g,27,.474*w,w,-.05,h,[35,230,619,414,227,615],.098)
    valeriesRoof(town,main.material)

    // The B&B passage is a distinct entrance, never part of the wine bar.
    const [l,r]=passage
    panel(g,25,l*w,r*w,0,3.28,[379,418,601,446,418,602],.106)
    box(g,slate,w*.654,h/2,.14,.055,h,.08)
    box(g,lime,w*.832,h-.015,.05,w*.338,.18,.23)
    box(g,slate,w*.832,h+.085,.05,w*.338,.036,.25)
  }
  const shops=frame(town,bays21,today)
  if(shops){
    const {group:g,width:w,height:h}=shops
    const mid=w*divider,sign=3.31,eave=h+1.63
    panel(g,21,0,mid,-.04,sign,[119,511,655,262,484,694],.084)
    panel(g,23,mid,w,-.04,sign,[74,441,657,252,405,686],.084)
    function upper(id,l,r,corners,bay){
      const m=panel(g,id,l,r,sign,eave,corners,.06,48)
      const p=m.geometry.attributes.position
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i)-x*g.userData.grade
        const inset=Math.min(x-l-bay[0],r-x-bay[1],(y-sign-.09)*3,(6.08-y)*3)
        p.setZ(i,.06+T.MathUtils.clamp(inset,0,.39))
      }
      m.geometry.computeVertexNormals()
    }
    upper(21,0,w*.35,[119,281,511,200,210,496],[.46,.33])
    upper(23,w*.35,w,[20,181,451,252,37,405],[2.51,.58])
    // The older survey cut the two upper storeys off at the neighbouring
    // cornice. Return the taller elevation into the measured ridge.
    const top=eave+(w/2)*g.userData.grade
    box(g,lime,w/2,top-.96,-.11,w,1.92,.295)
    for(const [y,d,t,mat] of [[0,.32,.18,lime],[.12,.37,.075,slate]]){
      box(g,mat,w/2,top+y,.02,w+.09,t,d).rotation.z=g.userData.grade
    }
    const ridge=12.12,run=2.43
    // Overlap the scan slightly on both sides of its uneven ridge.
    slope(g,w,top+.19,ridge,-.11,run)
    slope(g,w,ridge,11.42,run,4.88)
    box(g,slate,w/2,ridge,-run,w,.095,.145)
    // Stacks are visible at the gable ends in the wider 25–27 views.
    const brick=new T.MeshStandardMaterial({color:0x82604a})
    for(const centre of [.54,w-.55]){
      box(g,brick,centre,ridge+.23,-run,.79,1.14,.54)
      box(g,slate,centre,ridge+.76,-run,.86,.09,.61)
      for(const offset of [-.2,.2]){
        const pot=new T.Mesh(new T.CylinderGeometry(.095,.12,.37,12),brick)
        pot.position.set(centre+offset,ridge+.95,-run)
        g.add(pot)
      }
    }
    for(const x of [.14,w-.14]){
      const shape=new T.Shape()
      shape.moveTo(0,h-.1)
      shape.lineTo(4.88,h-.1)
      shape.lineTo(4.88,11.42)
      shape.lineTo(run,ridge)
      shape.lineTo(0,top+.19)
      shape.closePath()
      const side=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.2,bevelEnabled:false}),lime)
      side.rotation.y=Math.PI/2
      side.position.x=x-.1
      g.add(side)
    }
  }
  // The source model split a continuous elevation into two equal meshes.
  // The fascia joint is actually about one third of the way across.
  const left=frame(town,bays31A,today),right=frame(town,bays31,today)
  if(left&&right){
    const {group:g,width:a,height:h}=left
    const w=a+right.width
    g.userData.grade=(a*g.userData.grade+right.width*right.group.userData.grade)/w
    right.group.removeFromParent()
    const sign=3.83
    panel(g,31,0,w,-.04,sign,[40,365,540,674,355,533],.08)
    const upper=panel(g,31,0,w,sign,h,[58,203,365,662,186,355],.075,32)
    const p=upper.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i)-x*g.userData.grade
      for(const [l,r] of [[.1,.285],[.704,.905]]){
        if(x>l*w&&x<r*w){
          p.setZ(i,.075+Math.min(.43,x-l*w,r*w-x,(y-sign)*2,(h-y)*2))
        }
      }
    }
    upper.geometry.computeVertexNormals()
    const top=h+w*g.userData.grade/2
    box(g,slate,w/2,top,.05,w,.11,.32).rotation.z=g.userData.grade
    slope(g,w,top+.06,top+1.58,-.08,3.54)
    for(const [u,window] of [[.239,[182,158,194,234,157,194]],[.53,[350,155,191,400,154,190]],[.811,[516,148,181,575,146,180]]]){
      const x=u*w
      box(g,lime,x,top+.81,-1.5,1.29,1.03,2.1)
      box(g,slate,x,top+1.35,-1.5,1.44,.09,2.29)
      const y=top+.37-x*g.userData.grade
      panel(g,31,x-.62,x+.62,y,y+.945,window,-.44)
    }
  }
  return today
}
