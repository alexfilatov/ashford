import {surveyPanels} from './survey-panels.js'
import * as T from 'three'
import {joins} from './high-street-bays.js'

// 23 May 2026, Tilman2007, CC BY-SA 4.0. See sources.html.
// Coordinates refer to the Commons previews. Interpolate each vertical
// strip in perspective using the apparent height at each end of the wall.
export function surveyedRow(town,render){
  const first=town.getObjectByName('Photostreet-18-849785171-1')
  const last=town.getObjectByName('Photostreet-14-849785171-1')
  if(!first||!last)return
  function endpoint(wall,left){
    const {position,uv}=wall.geometry.attributes
    let index=0
    for(let i=1;i<uv.count;i++){
      if(left?uv.getX(i)<uv.getX(index):uv.getX(i)>uv.getX(index))index=i
    }
    return new T.Vector3().fromBufferAttribute(position,index)
  }
  const a=endpoint(first,true),b=endpoint(last,false)
  const dx=b.x-a.x,dz=b.z-a.z,width=Math.hypot(dx,dz)
  const row=new T.Group(),today=new T.Group()
  row.name='83–87 High Street'
  row.position.set(a.x,0,a.z)
  row.rotation.y=Math.atan2(-dz,dx)
  town.add(row)
  row.add(today)
  today.userData.elevation=row.name
  today.userData.extent=[width,6.18,1.39]
  today.userData.grade=.14/width
  const panel=surveyPanels('/row83/',{830001:[960,667],830002:[960,640],850001:[500,750],870001:[960,640]},render)
  const cream=new T.MeshStandardMaterial({color:0xeee8d8})
  const slate=new T.MeshStandardMaterial({color:0x574638})
  function block(parent,mat,x,y,z,w,h,d){
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat)
    mesh.position.set(x,y,z)
    mesh.castShadow=mesh.receiveShadow=true
    parent.add(mesh)
    return mesh
  }
  const k=width*joins[1],h=width*(joins[1]+.468*(joins[2]-joins[1]))
  // The corner entrance, display and fascia occupy different planes.
  // Use the reverse view from 85 to see behind the freestanding noticeboard.
  panel(today,830001,0,2,5.10,7.57,[102,128,338,288,180,320])
  panel(today,830001,2,k,5.10,7.57,[288,180,320,660,261,376])
  panel(today,830001,0,2,1.39,5.10,[99,340,643,280,337,640],.085)
  panel(today,830001,2,k,4.21,5.10,[281,338,415,669,378,430],.105)
  panel(today,830001,2,7.25,1.39,4.21,[280,416,639,580,428,588])
  panel(today,850001,7.25,k,1.39,4.21,[1,466,744,164,476,721])
  panel(today,850001,k,h,5.10,7.57,[165,180,401,424,313,441])
  panel(today,850001,k,h,1.39,5.10,[165,401,722,424,441,652])
  panel(today,870001,h,width,1.39,7.57,[99,220,567,616,228,555])
  // Side elevation. The parked car masks the pavement in view 2.
  const side=new T.Group()
  const length=Math.hypot(4.769,9.39)
  side.rotation.y=Math.atan2(9.39,4.769)-row.rotation.y
  side.position.set(-length*Math.cos(side.rotation.y),0,length*Math.sin(side.rotation.y))
  today.add(side)
  panel(side,830002,0,length,5.10,7.57,[207,375,445,518,305,412],.085)
  panel(side,830002,0,length,4.21,5.10,[207,445,472,518,412,459],.085)
  panel(side,830002,0,length,2.18,4.21,[207,472,525,518,459,529],.085)
  // Model the painted stall riser seen from the opposite direction.
  // Its exact panel divisions under the car are uncertain.
  block(side,new T.MeshStandardMaterial({color:0xc9c5bb}),length/2,1.74,.035,length,.91,.105)
  block(side,cream,length/2,2.18,.105,length,.085,.11)
  block(side,cream,length/2,1.51,.105,length,.095,.11)
  for(const fraction of [.10,.24,.41,.58,.75,.92]){
    block(side,cream,length*fraction,1.84,.11,.075,.62,.075)
  }
  block(today,cream,-.015,4.46,.035,.18,6.1,.17)
  block(row,slate,width/2,7.65,.04,width,.16,.18)
  // Fascia caps cover the shallow reveals where the glazing steps back.
  const aqua=new T.MeshStandardMaterial({color:0x47898d})
  for(const y of [4.21,5.10]){
    block(today,aqua,k/2,y+.03,.064,k,.065,.101).rotation.z=Math.atan(.14/width)
  }
  block(today,cream,2,2.81,.065,.09,2.83,.11)
  block(today,cream,7.25,2.81,.065,.075,2.83,.1)
  // The shared roof is part of both versions. Cap the short flat section
  // above number 87 and seat three gabled dormers into the measured slope.
  const rise=.67
  const tiles=town.getObjectByName('Roofs').material
  const roof=new T.PlaneGeometry(width,4.59)
  const {position,uv}=roof.attributes
  const colors=[]
  for(let i=0;i<4;i++){
    const x=uv.getX(i)*width,d=uv.getY(i)*3.81
    position.setXYZ(i,x,7.73+d*rise,-d)
    uv.setXY(i,x,1000+d*1.204)
    colors.push(.24,.134,.085)
  }
  roof.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  roof.computeVertexNormals()
  row.add(new T.Mesh(roof,tiles))
  // Two stacks are visible above the ridge. Depths are estimates.
  const brick=new T.MeshStandardMaterial({color:0x995c43})
  for(const [x,height] of [[2.55,11.39],[17.35,10.74]]){
    block(row,brick,x,height-1,-3.57,1.22,2,.6)
    block(row,slate,x,height-.09,-3.57,1.33,.08,.69)
    block(row,brick,x,height,-3.57,1.29,.11,.65)
    if(x<3)for(const offset of [-.4,0,.4]){
      const pot=new T.Mesh(new T.CylinderGeometry(.11,.135,.38,12),brick)
      pot.position.set(x+offset,height+.22,-3.57)
      row.add(pot)
    }
  }
  for(const [i,x] of [4.9,11,15.85].entries()){
    const dormer=new T.Group()
    dormer.name='Dormer '+(i+1)
    dormer.position.set(x,8.25,-1.18)
    row.add(dormer)
    const shape=new T.Shape()
    shape.moveTo(-.79,0)
    shape.lineTo(.79,0)
    shape.lineTo(.79,1.17)
    shape.lineTo(0,1.87)
    shape.lineTo(-.79,1.17)
    shape.closePath()
    dormer.add(new T.Mesh(new T.ExtrudeGeometry(shape,{depth:2.55,bevelEnabled:false}).translate(0,0,-2.55),cream))
    const [id,window]=[
      [830001,[356,72,132,421,94,151]],
      [850001,[203,92,161,264,124,182]],
      [870001,[132,106,161,197,108,165]]
    ][i]
    panel(dormer,id,-.73,.73,.05,1.14,window,.012)
    for(const s of [-1,1])block(dormer,slate,s*.425,1.53,-1.21,1.19,.085,2.76).rotation.z=-s*.73
    block(dormer,cream,0,.07,.05,1.58,.09,.13)
  }
  return today
}
