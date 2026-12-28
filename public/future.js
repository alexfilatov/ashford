import * as T from 'three'

// Small, removable seating clusters in the broad plaza around the bandstand.
// Their coordinates are proposals and stay in the concept layer only.
export function futureStreet(scene,ground){
  const root=new T.Group()
  root.name='Possible future street furniture'
  // Explicitly cover the former carriageway and its road paint with paving.
  // Sample the surveyed kerb lines so the change is legible from the aerial
  // overview as well as while walking beside the plaza.
  const north=[[9,-10.4],[14,-8.55],[28,-5.7],[33,-4.7],[37,-2.7],[43,1.25],[49,5],[55,7.95],[60,9.15],[70,11.5],[78,13.05],[81,13.75],[85,15.6],[89,17.8],[93,19.05],[110,22.4],[118,23.9],[123,23.75],[135,22.65],[150,21.1],[166,19.3],[172,18.8],[177,19.9],[185,22.3],[193,24.7]]
  const south=[[9,-6.15],[14,-4.25],[28,-1.35],[33,.1],[37,2.48],[43,6.45],[49,10.2],[55,12.9],[60,14.1],[70,16.4],[78,17.95],[81,18.65],[85,20.4],[89,22.32],[93,23.65],[110,26.95],[118,28.4],[123,28.25],[135,27.15],[150,25.6],[166,23.8],[172,23.35],[177,24.4],[185,26.8],[193,29.4]]
  const at=(edge,x)=>{let i=0;while(i<edge.length-2&&edge[i+1][0]<x)i++;const t=(x-edge[i][0])/(edge[i+1][0]-edge[i][0]);return edge[i][1]*(1-t)+edge[i+1][1]*t}
  const positions=[],uv=[],indices=[]
  for(let i=0;i<=368;i++)for(let j=0;j<=8;j++){
    const x=9+i*.5,t=j/8,z=(at(north,x)-5)*(1-t)+(at(south,x)+5)*t
    positions.push(x,ground(x,z)+.085,z);uv.push(x/4.4,t*3.1)
    if(i<368&&j<8){const a=i*9+j,b=a+9;indices.push(a,a+1,b,b,a+1,b+1)}
  }
  const roadGeometry=new T.BufferGeometry()
  roadGeometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  roadGeometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  roadGeometry.setIndex(indices);roadGeometry.computeVertexNormals()
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=512
  const brush=sheet.getContext('2d')
  brush.fillStyle='#8c897f';brush.fillRect(0,0,512,512)
  for(let row=0;row<8;row++)for(let col=0;col<4;col++){
    const x=col*128+(row%2)*64,y=row*64
    const v=180+((row*7+col*11)%19)
    brush.fillStyle=`rgb(${v},${v-2},${v-7})`;brush.fillRect(x+2,y+2,124,60)
  }
  const pavingTexture=new T.CanvasTexture(sheet)
  pavingTexture.colorSpace=T.SRGBColorSpace
  pavingTexture.wrapS=pavingTexture.wrapT=T.RepeatWrapping
  pavingTexture.repeat.set(16,2)
  const paving=new T.Mesh(roadGeometry,new T.MeshStandardMaterial({color:0xaaa69c,map:pavingTexture,roughness:.93}))
  paving.name='Continuous pedestrian paving'
  paving.receiveShadow=true
  root.add(paving)
  const metal=new T.MeshStandardMaterial({color:0x263c38,roughness:.62})
  const wood=new T.MeshStandardMaterial({color:0x936b4c,roughness:.84})
  const glass=new T.MeshStandardMaterial({color:0xf0be68,emissive:0xd87a31,emissiveIntensity:1.5,roughness:.3})
  const table=new T.CylinderGeometry(.56,.58,.075,24)
  const leg=new T.CylinderGeometry(.045,.07,.7,10)
  const seat=new T.BoxGeometry(.72,.085,.62)
  const post=new T.CylinderGeometry(.035,.04,.48,10)
  const lamp=new T.SphereGeometry(.13,12,8)
  for(const [x,z,angle] of [[-101,-25,.3],[-97,-29,.3],[-93,-25,-.2],[-89,-29,-.2]]){
    const y=ground(x,z)
    const top=new T.Mesh(table,wood);top.position.set(x,y+.73,z);root.add(top)
    const stem=new T.Mesh(leg,metal);stem.position.set(x,y+.365,z);root.add(stem)
    const light=new T.Mesh(lamp,glass);light.position.set(x,y+.84,z);root.add(light)
    for(const side of [-1,1]){
      const cx=x+Math.cos(angle)*.96*side,cz=z+Math.sin(angle)*.96*side
      const chair=new T.Group()
      const base=new T.Mesh(seat,wood);base.position.y=.47;chair.add(base)
      const back=new T.Mesh(seat,wood);back.scale.set(1,.95,.15);back.position.set(0,.78,-.23);chair.add(back)
      for(const q of [-.25,.25]){const foot=new T.Mesh(post,metal);foot.position.set(q,.23,0);chair.add(foot)}
      chair.position.set(cx,ground(cx,cz),cz);chair.rotation.y=angle+Math.PI/2
      root.add(chair)
    }
    const glow=new T.PointLight(0xffb36c,8,11,2);glow.position.set(x,y+2.5,z);root.add(glow)
  }
  root.visible=false
  scene.add(root)
  return value=>{root.visible=!!value}
}
