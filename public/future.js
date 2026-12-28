import {interiors} from './studio-windows.js'
import {lateOpening} from './late-opening.js'
import {conservation} from './conservation.js'
import * as T from 'three'
import {venues} from './venues.js'
import {paints,lettering,trim} from './frontage-style.js'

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
  const root=new T.Group(),obstacles=[],canopies=[],shops=[],batches=new Map()
  scene.add(root)
  const sky=texture(512,512,c=>{
    const g=c.createLinearGradient(0,0,0,512)
    for(const [t,col] of [[0,'#101733'],[.35,'#283c69'],[.44,'#626b98'],[.48,'#d58e84'],[.5,'#ffc098'],[.6,'#62627b'],[1,'#342f48']])g.addColorStop(t,col)
    c.fillStyle=g;c.fillRect(0,0,512,512)
  })
  sky.mapping=T.EquirectangularReflectionMapping
  const windows=interiors(render)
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
  const palette=Object.values(paints)
  const examples={'Kings Bakehouse':0,'Via Roma':1,'Cantina Sera':2}
  // Taller fascias in the original photographs need a deeper backing board.
  const backing={'Trattoria Bella':1.28,'TGJones • Post Office':.91,'Metro Bank':.91,
    'DEBRA • Home':.73,'Nail Forever':.52,'Cake Box':.48,'Shoe Zone':.57,'The Music Room':.68,'The Gorge':.48,
    'Momo Kingdom':.44,'Market Grill':.46,'Tesco Express':.45,'Boots':.56}
  // Keep adjacent returns in the same paint as the main sign.
  const families={r13378414:2,380786336:0,849785172:2,1278881115:1,380788641:3}
  const treat=conservation(root,shops,render,windows)
  let index=0
  for(const [name,[title,kind]] of Object.entries(venues)){
    const wall=town.getObjectByName(name)
    if(!wall)continue
    const pos=wall.geometry.attributes.position
    let x=Infinity,X=-Infinity,z,Z
    for(let i=0;i<pos.count;i++){
      if(pos.getX(i)<x){x=pos.getX(i);z=pos.getZ(i)}
      if(pos.getX(i)>X){X=pos.getX(i);Z=pos.getZ(i)}
    }
    // Nationwide and the glazed County Square entrance share one photo.
    // Leave the western side of the image and the original doors exposed.
    if(title==='Nationwide'){
      const dx=(X-x)*.41,dz=(Z-z)*.41
      base(x+dx/2,ground(x+dx/2,z+dz/2),z+dz/2,Math.atan2(dz,-dx))
      const entrance=texture(640,84,c=>{
        c.fillStyle=paints['Ink blue'];c.fillRect(0,0,640,84)
        c.strokeStyle=trim;c.lineWidth=2;c.strokeRect(5,5,630,74)
        c.fillStyle=lettering;c.textAlign='center';c.font='bold 48px Georgia,serif'
        c.fillText('County Square',320,58)
      })
      panel(new T.MeshBasicMaterial({map:entrance}),0,2.94,.2,Math.hypot(dx,dz),.66,'business-mix')
      x=X-(X-x)*.59
      z=Z-(Z-z)*.59
    }
    // The photo exporter runs along the outside of each footprint.
    const side=pos.getX(0)>pos.getX(2)?1:-1
    const width=Math.hypot(X-x,Z-z)-.06,a=Math.atan2(-side*(Z-z),side*(X-x))
    const y=Math.min(ground(x,z),ground(X,Z))-.09
    base((x+X)/2,y,(z+Z)/2,a)
    if(lateOpening[title])openingSign(title,width)
    wall.geometry.computeBoundingBox()
    const bounds=wall.geometry.boundingBox
    if(treat(name,title,kind,frame.matrix,width,bounds.max.y-y))continue
    const corner=name.startsWith('Photokings')||title==='Vino'
    const building=name.split('-')[2]
    const paint=palette[corner?1:examples[title]??families[building]??(index++ + kind*2)%5]
    const display=corner?2:kind
    const height=3.65+Math.abs(ground(x,z)-ground(X,Z))*.5
    const doorWidth=width>3&&title?1.3:0,panes=Math.max(1,Math.round((width-doorWidth)/3.6)),span=(width-doorWidth)/panes
    const entry=doorWidth?Math.floor(panes/2):panes+1
    put(box,paint,0,(height-.8)/2,.06,width,height-.8,.1)
    for(let j=0;j<panes+Number(!!doorWidth);j++){
      const door=j===entry,w=door?1.3:span,u=-width/2+Math.min(j,entry)*span+Math.max(0,j-entry-1)*span+(j>entry?1.3:0)+w/2
      const grid=display>=8?4:2,tile=display>=8?display-8:display%4
      const uv=panel(windows[Math.min(2,display>>2)],u,1.63,.13,w-.13,2.32,
        display>=4?'business-mix':'evening-offer')
      for(let k=0;k<4;k++){
        let t=uv.getX(k)
        // One continuous interior across all the panes and entrance.
        t=(u+width/2+(t-.5)*w)/width
        const ySample=uv.getY(k)
        uv.setXY(k,(tile%grid+.02+t*.96)/grid,(grid-1-Math.floor(tile/grid)+.02+ySample*.96)/grid)
      }
      for(const s of [-1,1])put(box,paint,u+s*(w/2-.064),1.46,.16,.125,2.92,.21)
      put(box,paint,u,2.32,.17,w,.065,.12)
      put(box,trim,u,.47,.18,w,.028,.12)
      if(door)put(round,trim,u+.42,1.14,.25,.045,.46,.045)
      else for(const s of [-1,1])put(box,paint,u+s*w*.17,1.63,.16,.045,2.34,.08)
    }
    const pixels=Math.round(width*100)
    const sign=texture(pixels,84,c=>{
      c.fillStyle=paint;c.fillRect(0,0,pixels,84)

      c.fillStyle=lettering;c.textAlign='center';c.textBaseline='middle'
      c.font='38px Georgia,serif'
      if(c.measureText(title).width>pixels*.84)c.font=Math.floor(38*pixels*.84/c.measureText(title).width)+'px Georgia,serif'
      c.fillText(title,pixels/2,43)
    })
    put(box,paint,0,height-.42,.14,width,.86,.24)
    panel(new T.MeshBasicMaterial({map:sign}),0,height-.42,.27,width,.84,'shopfront-guide')
    const extra=backing[title]||(building==='r13378414'&&kind===10&&title!=='Nationwide'?.91:.15)
    put(box,paint,0,height+extra/2,.085,width,extra,.15)
    put(box,paint,0,height,.19,width+.04,.1,.4)
    put(box,trim,0,height-.065,.39,width,.032,.04)
    if(title&&kind!==2&&kind<8&&width>4&&width<16){
      canopies.push([(x+X)/2,(z+Z)/2,Math.cos(a),Math.sin(a),width/2])
      put(box,paint,0,height-1.01,.69,width-.16,.07,1.18,.29)
      put(box,paint,0,height-1.25,1.24,width-.16,.19,.065)
      put(box,trim,0,height-1.33,1.28,width-.16,.018,.02)
    }
  }
  const terraces=[[-154, -42, 0.34], [-126, -34, 0.32], [-98, -27, 0.26], [-95, -26, 0.26], [-92, -25, 0.26], [-98, -14, 0.4], [-94, -13, 0.4], [-66, -22, 0.15], [-30, -16, 0.2], [14, -8, 0.2], [30, 4, 0.24], [45, 14, 0.22], [53, 15, 0.2], [71, 17, 0.2], [75, 18, 0.2], [96, 23, 0.25], [103, 25, 0.25], [111, 27, 0.2], [119, 28, 0.17], [131, 29, 0.05], [146, 28, -0.1], [160, 16, 0.18], [170, 26, -0.1], [176, 20, 0.1]]
  const wood='#ac6a3e',iron='#26312f',gold='#ffcf77'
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
  for(const [x,z,a] of terraces){
    const y=ground(x,z)
    const glow=new T.Mesh(pool.clone(),light)
    const points=glow.geometry.attributes.position
    for(let i=0;i<points.count;i++)points.setY(i,ground(x+points.getX(i),z+points.getZ(i))+.035)
    glow.position.set(x,0,z);root.add(glow)
    base(x,y,z,-a)
    obstacles.push([x,z,1.21])
    for(const side of [-1,1])obstacles.push([x+side*1.32*Math.cos(a)+.58*Math.sin(a),z+side*1.32*Math.sin(a)-.58*Math.cos(a),.43])
    put(round,iron,0,.05,0,.52,.08,.52)
    put(round,iron,0,.39,0,.085,.72,.085)
    put(round,wood,0,.75,0,1.03,.07,1.03)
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
  }
  base(-85.25,ground(-85.25,-17.96),-17.96,0)
  for(let i=0;i<88;i++){
    const t=i*Math.PI/44
    bulb(3.42*Math.cos(t),3.10,3.42*Math.sin(t),.103)
  }
  // Festoon lighting between freestanding posts at the ends of each terrace.
  for(const [x,z,a] of terraces){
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
  for(const {shape,mat,items} of batches.values()){
    const mesh=new T.InstancedMesh(shape,mat,items.length)
    items.forEach(([matrix,col],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(col))})
    root.add(mesh)
  }
  return {root,sky,shops,
    underAwning:(x,z)=>canopies.some(([u,v,c,s,w])=>{
      const depth=(x-u)*s+(z-v)*c
      return depth>=-.12&&depth<1.52&&Math.abs((x-u)*c-(z-v)*s)<w+.2
    }),
    blocked:(x,z)=>obstacles.some(([a,b,r])=>Math.hypot(a-x,b-z)<r)}
}
