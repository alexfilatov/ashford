import {shopPlants} from './shop-plants.js'
import {garden} from './garden.js'
import {dogFriendly} from './dogs.js'
import {lateOpening} from './late-opening.js'
import {frontage} from './conservation.js'
import * as T from 'three'
import {venues} from './venues.js'
import {lettering,trim} from './frontage-style.js'

function texture(w,h,paint){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  paint(c.getContext('2d'))
  const t=new T.CanvasTexture(c)
  t.colorSpace=T.SRGBColorSpace
  t.anisotropy=4
  return t
}
export function futureStreet(scene,town,ground,render){
  const root=new T.Group(),obstacles=[],shops=[],batches=new Map()
  scene.add(root)
  const sky=texture(512,512,c=>{
    const g=c.createLinearGradient(0,0,0,512)
    for(const [t,col] of [[0,'#101733'],[.35,'#283c69'],[.44,'#626b98'],[.48,'#d58e84'],[.5,'#ffc098'],[.6,'#62627b'],[1,'#342f48']])g.addColorStop(t,col)
    c.fillStyle=g;c.fillRect(0,0,512,512)
  })
  sky.mapping=T.EquirectangularReflectionMapping
  const box=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,14),ball=new T.SphereGeometry(.5,10,8)
  const matte=new T.MeshStandardMaterial(),lit=new T.MeshBasicMaterial()
  const frame=new T.Object3D(),part=new T.Object3D()
  function base(x,y,z,a){
    frame.position.set(x,y,z);frame.rotation.y=a;frame.updateMatrix()
  }
  function put(shape,col,x,y,z,w,h,d,rx=0,rz=0,mat=matte){
    const key=shape.id+'-'+mat.id
    if(!batches.has(key))batches.set(key,{shape,mat,items:[]})
    part.position.set(x,y,z);part.scale.set(w,h,d);part.rotation.set(rx,0,rz);part.updateMatrix()
    batches.get(key).items.push([part.matrix.clone().premultiply(frame.matrix),col])
  }
  function panel(mat,x,y,z,w,h,id){
    const m=new T.Mesh(new T.PlaneGeometry(w,h),mat)
    m.position.set(x,y,z);m.applyMatrix4(frame.matrix)
    m.userData.action=id;root.add(m);shops.push(m)
    return m.geometry.attributes.uv
  }
  const hours=new Map()
  function openingSign(title,width){
    const [until,x]=lateOpening[title]
    if(!hours.has(until)){
      const map=texture(384,148,c=>{
        c.fillStyle='#16382f';c.fillRect(0,0,384,148)
        c.strokeStyle=trim;c.lineWidth=5;c.strokeRect(6,6,372,136)
        c.fillStyle=lettering;c.textAlign='center';c.font='600 44px system-ui'
        c.fillText('OPEN UNTIL',192,60)
        c.font='bold 62px Georgia';c.fillText((until-12)+' pm',192,119)
      })
      hours.set(until,new T.MeshBasicMaterial({map}))
    }
    panel(hours.get(until),(x-.5)*width,1.52,.29,.82,.316,'late-opening')
  }
  // The two survey panels step with the hill. Give the theatre one datum.
  const theatre=['Photostreet-40-356000205-3','Photostreet-39-356000205-3']
  const extent=new T.Box3()
  for(const id of theatre){
    const wall=town.getObjectByName(id)
    if(wall)extent.expandByObject(wall)
  }
  for(const [name,[title,kind]] of Object.entries(venues)){
    const wall=town.getObjectByName(name)
    if(!wall)continue
    // The survey exporter starts at the viewer’s right, including returns
    // that run north–south. Measure along the actual edge, not the X axis.
    const p=wall.geometry.attributes.position
    const X=p.getX(0),Z=p.getZ(0)
    let width=0,x,z
    for(let i=1;i<p.count;i++){
      const d=Math.hypot(p.getX(i)-X,p.getZ(i)-Z)
      if(d>width){width=d;x=p.getX(i);z=p.getZ(i)}
    }
    if(!width)continue
    const odeon=theatre.includes(name)
    const y=odeon?extent.min.y-.06:Math.min(ground(x,z),ground(X,Z))-.09
    base((x+X)/2,y,(z+Z)/2,Math.atan2(z-Z,X-x))
    if(lateOpening[title])openingSign(title,width)
    wall.geometry.computeBoundingBox()
    const group=new T.Group()
    group.name='Future-'+name
    group.userData.width=width
    group.applyMatrix4(frame.matrix)
    const height=(odeon?extent.max.y:wall.geometry.boundingBox.max.y)-y
    frontage(group,name,width,height,render)
    if(name===theatre[0]){
      // Carry the printed fascia out onto a projecting canopy.
      const w=width*1.18,h=height*.086
      const canopy=new T.Mesh(new T.BoxGeometry(w,h,1.22),new T.MeshStandardMaterial({color:0xe6d5c0}))
      canopy.position.set(width/2,height*.373,.625)
      group.add(canopy)
      const face=new T.Mesh(new T.PlaneGeometry(w,h),group.children[0].material)
      const uv=face.geometry.attributes.uv
      for(let i=0;i<uv.count;i++)uv.setXY(i,.205+.59*uv.getX(i),.33+.086*uv.getY(i))
      face.position.set(width/2,height*.373,1.24)
      group.add(face)
      for(let i=-3;i<=3;i++)put(round,'#ffdf9e',width/2+i*1.36,height*.33,.86,.21,.025,.21,0,0,lit)
    }
    for(const mesh of group.children){
      if(odeon)mesh.userData.action='odeon'
      mesh.userData.action??=kind>=4?'business-mix':title?'evening-offer':'shopfront-guide'
      shops.push(mesh)
    }
    if(group.children.length)root.add(group)
  }
  const terraces=[[-154, -42, 0.34], [-126, -34, 0.32], [-98, -27, 0.26], [-95, -26, 0.26], [-92, -25, 0.26], [-98, -14, 0.4], [-94, -13, 0.4], [-66, -22, 0.15], [-30, -16, 0.2], [14, -8, 0.2], [30, 4, 0.24], [42,12.5,.22],[45.5,13.25,.22],[49,14,.2],
    // Leave the full theatre entrance clear. Café terraces follow the south wall.
    [66,16,.2],[69.4,16.7,.2],[72.8,17.4,.2],[76.2,18.1,.2],[79.6,18.8,.2],[83,19.5,.2],
    [68.4,13.6,.2,'bistro'],[71.8,14.3,.2,'bistro'],[75.2,15,.2,'bistro'],
    // The courtyard approach crosses the terrace between these two tables.
    [88.2,20.6,.28,'wine'],[94.3,22.35,.28,'wine'],[97.8,23.35,.28], [103, 25, 0.25], [111, 27, 0.2], [119, 28, 0.17], [131, 29, 0.05], [146, 28, -0.1], [160, 16, 0.18], [170, 26, -0.1], [176, 20, 0.1]]
  const wood='#ac6a3e',iron='#26312f'
  function bulb(x,y,z,r){
    put(ball,'#fff0ad',x,y,z,r,r,r,0,0,lit)
  }
  const halo=texture(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'rgba(255,166,69,.42)');g.addColorStop(1,'rgba(255,152,51,0)')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const light=new T.MeshBasicMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const pool=new T.PlaneGeometry(4.8,4.8,8,8).rotateX(-Math.PI/2)
  let guest=0
  function illuminate(x,z){
    const glow=new T.Mesh(pool.clone(),light)
    const points=glow.geometry.attributes.position
    for(let i=0;i<points.count;i++)points.setY(i,ground(x+points.getX(i),z+points.getZ(i))+.035)
    glow.position.set(x,0,z);root.add(glow)
  }
  function seated(){
    const n=guest++,skin=['#d19470','#e8b38a','#905137','#c28258'][n%4]
    const shirt=['#b94e3a','#245454','#e2c6a1','#566984','#a37848','#6b4258','#526043'][n%7]
    const hair=['#39241d','#83553b','#231f22','#bb8248','#ada7a2'][n%5]
    put(ball,shirt,0,.79,0,.46,.68,.35,.12)
    put(round,skin,0,1.1,.05,.135,.21,.135)
    put(ball,skin,0,1.24,.07,.275,.337,.29)
    put(ball,hair,0,1.31,.025,.30,.27,.30)
    if(n%3===0)put(ball,hair,0,1.17,-.08,.32,.42,.19)
    for(const s of [-1,1]){
      put(ball,'#32201b',s*.055,1.25,.205,.022,.019,.015)
      put(ball,'#273243',s*.11,.54,.19,.19,.18,.55)
      put(ball,'#273243',s*.11,.30,.39,.145,.49,.15)
      put(ball,iron,s*.11,.08,.45,.155,.13,.30)
      put(ball,shirt,s*.222,.85,.092,.143,.385,.15,-.53)
      put(ball,shirt,s*.22,.77,.30,.12,.345,.12,1.18)
      put(ball,skin,s*.20,.846,.47,.09,.09,.135)
    }
  }
  // Listeners use the existing benches, leaving gaps for other visitors.
  for(const [x,z,a] of town.userData.benches){
    if((x>80&&x<90&&z>4&&z<9)||Math.abs(x+85)<2&&z<-22){
      for(const s of [-1,1]){
        base(x+s*.38*Math.cos(a),ground(x,z),z+s*.38*Math.sin(a),-a-s*.14)
        seated()
      }
    }
  }
  garden({seated,root,ground,put,base,obstacles,box,round,ball,lit,illuminate})
  dogFriendly({root,ground,base,put,box,round,ball,obstacles})
  for(const [x,z,a,style] of terraces){
    const y=ground(x,z)
    illuminate(x,z)
    base(x,y,z,-a)
    obstacles.push([x,z,1.21])
    const wine=style==='wine'
    if(!style)for(const side of [-1,1])obstacles.push([x+side*1.32*Math.cos(a)+.58*Math.sin(a),z+side*1.32*Math.sin(a)-.58*Math.cos(a),.43])
    put(round,iron,0,.05,0,.52,.08,.52)
    put(round,iron,0,.39,0,.085,.72,.085)
    put(round,wine?'#fff0dd':wood,0,.75,0,1.03,.07,1.03)
    if(wine){
      put(round,'#253a2a',.14,.91,.21,.085,.255,.085)
      put(round,trim,.14,1.08,.21,.042,.1,.042)
      put(round,'#eee1b9',.14,.9,.21,.087,.105,.087)
      put(round,'#ede3ce',0,.67,0,1.04,.17,1.04)
    }
    put(round,trim,0,.83,0,.09,.1,.09)
    bulb(0,.94,0,.14)
    for(const side of [-1,1]){
      const u=x+.78*side*Math.cos(a),v=z+.78*side*Math.sin(a)
      base(u,ground(u,v),v,-a-side*Math.PI/2)
      put(box,wood,0,.46,0,.48,.05,.45)
      for(const s of [-1,1]){
        for(const t of [-1,1])put(round,iron,s*.20,t<0?.46:.22,t*.19,.035,t<0?.92:.45,.035)
        put(box,wood,0,.8+s*.08,-.2,.47,.09,.04)
      }
      put(round,'#fff2d6',0,y-ground(u,v)+.80,.48,.23,.02,.23)
      put(ball,'#cd7133',0,y-ground(u,v)+.83,.48,.17,.06,.17)
      put(round,lettering,.21,.87,.59,.018,.16,.018)
      put(ball,'#942f37',.21,.94,.59,.09,.11,.09)
      seated()
    }
  }
  base(-85.25,ground(-85.25,-17.96),-17.96,0)
  for(let i=0;i<88;i++){
    const t=i*Math.PI/44
    bulb(3.42*Math.cos(t),3.10,3.42*Math.sin(t),.103)
  }
  // Festoon lighting between freestanding posts at the ends of each terrace.
  for(const [x,z,a,style] of terraces){
    if(style)continue
    base(x,ground(x,z),z,-a)
    for(const s of [-1,1]){
      put(round,iron,1.32*s,1.52,-.58,.044,3.04,.044)
      put(round,'#a65f43',1.32*s,.22,-.58,.42,.44,.42)
      put(ball,'#486034',1.32*s,.51,-.58,.58,.43,.57)
      for(let k=0;k<7;k++)put(ball,k%2?'#e88071':'#fff3ce',1.32*s+.2*Math.cos(k),.67,-.58+.18*Math.sin(k),.10,.11,.10)
    }
    for(let i=-5;i<=5;i++){
      const h=2.77+.01*i*i
      put(box,iron,i*.24,h,-.58,.255,.017,.017,0,.083*i)
      bulb(i*.24,h-.05,-.58,.081)
    }
  }
  shopPlants({root,ground,base,put,round,ball,obstacles})
  for(const {shape,mat,items} of batches.values()){
    const mesh=new T.InstancedMesh(shape,mat,items.length)
    items.forEach(([matrix,col],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(col))})
    root.add(mesh)
  }
  return {root,sky,shops,
    blocked:(x,z)=>obstacles.some(([a,b,r])=>Math.hypot(a-x,b-z)<r)}
}
