import * as T from 'three'

// A jointed figure 1.75 m tall. The origin is between the feet and it faces -z.
export function avatar(){
  const root=new T.Group(),body=new T.Group()
  const mat=color=>new T.MeshLambertMaterial({color})
  const jacket=mat(0x1d6354),jeans=mat(0x33435c),skin=mat(0xb98263),hair=mat(0x2c211c),shoe=mat(0xe9e4d8),bag=mat(0xe9a63c),sole=mat(0x3a3a3a)
  function part(geometry,material,parent,x,y,z,sx=1,sy=1,sz=1){
    const m=new T.Mesh(geometry,material)
    m.position.set(x,y,z)
    m.scale.set(sx,sy,sz)
    m.receiveShadow=true
    parent.add(m)
    return m
  }
  const joint=(parent,x,y,z=0)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
  const tube=(r,l)=>new T.CapsuleGeometry(r,l,4,12)
  const ball=new T.SphereGeometry(1,18,14)
  body.position.y=.93
  root.add(body)
  const chest=joint(body,0,0)
  part(ball,jeans,body,0,0,0,.165,.12,.115)
  part(tube(.17,.27),jacket,chest,0,.29,0,1.06,1,.66)
  part(tube(.075,.2),jacket,chest,0,.485,0,1,1,1).rotation.z=Math.PI/2
  part(tube(.055,.06),skin,chest,0,.58,0)
  part(tube(.115,.17),bag,chest,0,.3,.145,1.05,1,.62)
  part(tube(.075,.08),bag,chest,0,.22,.215,1,1,.55)
  const head=joint(chest,0,.6)
  part(ball,skin,head,0,.105,-.006,.088,.118,.1)
  part(ball,skin,head,0,.088,-.106,.014,.018,.018)
  part(new T.SphereGeometry(1,18,10,0,Math.PI*2,0,Math.PI*.56),hair,head,0,.12,.014,.098,.118,.107).rotation.x=.38
  const legs=[],arms=[]
  for(const side of [-1,1]){
    const hip=joint(body,side*.088,-.02)
    part(tube(.076,.29),jeans,hip,0,-.2,0)
    const knee=joint(hip,0,-.42)
    part(tube(.058,.3),jeans,knee,0,-.2,0)
    part(tube(.048,.13),shoe,knee,0,-.43,-.045).rotation.x=Math.PI/2
    part(new T.BoxGeometry(.088,.025,.24),sole,knee,0,-.475,-.045)
    legs.push([hip,knee])
    const shoulder=joint(chest,side*.215,.475)
    shoulder.rotation.z=side*.1
    part(tube(.052,.2),jacket,shoulder,0,-.13,0)
    const elbow=joint(shoulder,0,-.28)
    part(tube(.043,.19),jacket,elbow,0,-.11,0)
    part(ball,skin,elbow,0,-.275,0,.038,.055,.042)
    arms.push([shoulder,elbow])
  }
  const spot=document.createElement('canvas')
  spot.width=spot.height=64
  const c=spot.getContext('2d'),fade=c.createRadialGradient(32,32,4,32,32,32)
  fade.addColorStop(0,'#1a1a1a99')
  fade.addColorStop(1,'#1a1a1a00')
  c.fillStyle=fade
  c.fillRect(0,0,64,64)
  const shadow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(spot),transparent:true,depthWrite:false}))
  shadow.rotation.x=-Math.PI/2
  root.add(shadow)

  // phase: stride angle. run: 0 walking to 1 running. effort: 0 standing to 1 moving.
  // act: a gesture that began `since` seconds ago and lasts 2.4 seconds.
  function pose(phase,run,effort,air,act='',since=9){
    const swing=(.48+.42*run)*effort,flying=Math.min(1,air*4)
    legs.forEach(([hip,knee],i)=>{
      const p=phase+i*Math.PI
      hip.rotation.x=(Math.sin(p)*swing+run*.12*effort)*(1-flying)+flying*(i?.75:-.1)
      knee.rotation.x=-(.06+Math.max(0,Math.cos(p))*(.75+.75*run)*effort)*(1-flying)-flying*(i?1.05:.55)
    })
    arms.forEach(([shoulder,elbow],i)=>{
      const p=phase+(1-i)*Math.PI
      shoulder.rotation.x=Math.sin(p)*swing*.85*(1-flying)+flying*.5
      elbow.rotation.x=.14+(.2+1.15*run)*effort*(1-flying)+flying*.6
    })
    const raised=Math.min(1,since*5,Math.max(0,(2.4-since)*4)),mix=(a,b)=>a+(b-a)*raised
    arms.forEach(([shoulder,elbow],i)=>{
      const base=i?.1:-.1
      shoulder.rotation.z=base
      elbow.rotation.z=0
      if(!act||!raised||(act!=='cheer'&&!i))return
      const [x,z,bend,swing]={
        wave:[2.75,.35,.35,Math.sin(since*13)*.55],
        point:[1.5,0,.02,0],
        cheer:[2.85+Math.sin(since*14)*.18,i?.4:-.4,.2,0]
      }[act]
      shoulder.rotation.x=mix(shoulder.rotation.x,x)
      shoulder.rotation.z=mix(base,z)
      elbow.rotation.x=mix(elbow.rotation.x,bend)
      elbow.rotation.z=swing*raised
    })
    chest.rotation.x=-(.03+.16*run)*effort
    chest.rotation.y=Math.sin(phase)*.09*effort
    head.rotation.x=.1*run*effort
    body.position.y=.93-(.015+.035*run)*effort+Math.abs(Math.cos(phase))*(.025+.045*run)*effort
    shadow.position.y=.03-air
    shadow.scale.setScalar(.95+air*.4)
    shadow.material.opacity=1-Math.min(.6,air*.5)
  }
  pose(0,0,0,0)
  return {root,pose,jacket}
}
