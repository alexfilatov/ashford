import * as T from 'three'

const {sin,cos,PI}=Math
const vec=(...p)=>new T.Vector3(...p)
const offset=(p,a,r,y)=>vec(p.x+r*cos(a),p.y+y,p.z+r*sin(a))
function random(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
function texture(draw){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  draw(canvas.getContext('2d'),random(125))
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=4
  return map
}

function bark(c,rnd){
  c.fillStyle='#91806b'
  c.fillRect(0,0,512,512)
  for(let i=0;i<13000;i++){
    const scale=i<380?26:i<2200?8:2
    const x=rnd()*512,y=rnd()*512
    c.fillStyle=['#51483b77','#baa88799','#756553aa','#cec39a99','#48443766'][i%5]
    c.beginPath()
    for(let j=0;j<12;j++){
      const a=j*PI/6,r=(.3+rnd())*scale
      c.lineTo(x+r*cos(a),y+r*1.8*sin(a))
    }
    c.fill()
  }
}

// One cutout is a branchlet. Its lobed leaves, veins and stems are drawn
// once, then the branchlets are oriented in 3D around each terminal fork.
function sprig(c,rnd){
  function stem(x,y,X,Y,w){
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y)
    c.lineWidth=w;c.strokeStyle='#594729';c.stroke()
  }
  function leaf(x,y,a,s){
    c.save();c.translate(x,y);c.rotate(a);c.scale(s,s)
    const light=rnd()
    const gradient=c.createLinearGradient(-25,0,25,0)
    const hue=82+28*rnd(),l=21+light*22
    gradient.addColorStop(0,'hsl('+hue+' 48% '+(l+9)+'%)')
    gradient.addColorStop(.5,'hsl('+hue+' 51% '+l+'%)')
    gradient.addColorStop(.51,'hsl('+hue+' 46% '+(l-5)+'%)')
    gradient.addColorStop(1,'hsl('+hue+' 49% '+l+'%)')
    c.fillStyle=gradient
    c.beginPath()
    c.moveTo(0,0)
    for(const [u,v] of [[-16,2],[-14,-3],[-27,-7],[-18,-14],[-22,-24],[-12,-20],[-8,-27],[-5,-25],[0,-38],[7,-24],[12,-22],[22,-27],[19,-16],[27,-9],[15,-5],[17,0]])c.lineTo(u,v)
    c.closePath();c.fill()
    c.strokeStyle='#f9ed9566';c.lineWidth=.85
    c.beginPath()
    for(const u of [-18,0,18]){c.moveTo(0,0);c.lineTo(u,u?-18:-32)}
    c.stroke();c.restore()
  }
  const leaves=[]
  for(let i=0;i<12;i++){
    const a=(i-5.5)*.32,r=170+rnd()*60
    const x=256+sin(a)*r,y=300-cos(a)*r
    stem(256,468,x,y,3)
    for(let j=0;j<12;j++){
      const t=.18+.82*rnd(),u=256+(x-256)*t,v=468+(y-468)*t
      const b=a+(j%2?1:-1)*(.5+rnd()),d=15+24*rnd()
      const X=u+sin(b)*d,Y=v-cos(b)*d
      stem(u,v,X,Y,1.6)
      leaves.push([X,Y,b+rnd()-.5,.6+rnd()*.65])
    }
  }
  for(const args of leaves)leaf(...args)
}

export function plantTrees(town,floor){
  const wood=new T.MeshLambertMaterial({map:texture(bark),side:T.DoubleSide})
  const foliage=new T.MeshLambertMaterial({map:texture(sprig),side:T.DoubleSide,alphaTest:.39,alphaToCoverage:true})
  // Shade the two sides of a leaf alike, as sunlight passes through the blade.
  foliage.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\n normal=normalize(mat3(viewMatrix)*vec3(0.,1.,0.)+normal*.45);')
  }
  const plane=new T.PlaneGeometry(1,1)
  const dummy=new T.Object3D()
  const clusters=new Map()
  for(const [x,z,h,kind] of town.userData.trees){
    const key=Math.floor(x/40)+','+Math.floor(z/40)
    if(!clusters.has(key))clusters.set(key,{positions:[],uv:[],indices:[],sprays:[]})
    const {positions,uv,indices,sprays}=clusters.get(key)
    const rnd=random(Math.round(x*39511+z*17483))
    const hanging=kind==='weeping',width=h*(hanging?.31:.37+rnd()*.075)
    const base=vec(x,floor(x,z)-.1,z),radius=h*(.018+.009*rnd())
    // Parallel transport keeps the bark continuous around bends.
    function limb(path,radii,n=6){
      let side=vec(1,0,0),length=0
      path.forEach((p,i)=>{
        const tangent=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(0,i-1)]).normalize()
        const cross=vec().crossVectors(tangent,side).normalize()
        side=vec().crossVectors(cross,tangent)
        if(i)length+=p.distanceTo(path[i-1])
        for(let j=0;j<=n;j++){
          const a=2*PI*j/n,r=radii[i]*(1+.058*sin(5*a+i*.6))
          const v=p.clone().addScaledVector(side,r*cos(a)).addScaledVector(cross,r*sin(a))
          const k=positions.length/3
          positions.push(v.x,v.y,v.z);uv.push(j/n,length/1.6)
          if(i&&j)indices.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
        }
      })
    }
    const lean=rnd()*PI*2,axis=t=>offset(base,lean,.04*h*t,h*t)
    limb([base,axis(.04),axis(.18),axis(.32),axis(.48),axis(.69),axis(.91)],
      [1.58,1.1,1,.92,.72,.46,.05].map(s=>s*radius),12)
    for(let i=0;i<7;i++){
      const a=i*2.4
      limb([axis(.054),offset(base,a,radius*1.35,.15),offset(base,a,radius*2.7,.01)],[radius*.63,radius*.32,.018])
    }
    const phase=rnd()*6,shade=new T.Color().setHSL(.23+rnd()*.1,.23,.57+rnd()*.22)
    for(let j=0;j<12;j++){
      const a=phase+j*2.4,t=j/12,start=axis(.28+t*.39)
      const reach=width*(.68+.24*rnd())*Math.sqrt(1-t*t)
      const elbow=offset(start,a+.26,.45*reach,h*(.13+rnd()*.08))
      const tip=offset(axis(.54+.35*t+.055*rnd()),a,reach,0)
      limb([start,elbow,tip],[radius*(.58-.25*t),radius*.32,.038],8)
      for(let k=0;k<5;k++){
        const b=a+(k-2)*.81+rnd()*.42
        const fork=elbow.clone().lerp(tip,.35+k*.15)
        const end=offset(fork,b,width*(.23+.28*rnd()),h*(.15*rnd()-.026))
        const drop=hanging?h*(.18+rnd()*.19):0
        const tail=offset(end,b,.16,-drop)
        limb([fork,offset(fork,b,.42,.3),end,...(hanging?[tail]:[])],hanging?[.053,.036,.019,.006]:[.053,.036,.009],5)
        for(let m=0;m<8;m++){
          const f=rnd(),az=rnd()*PI*2
          const centre=offset(hanging?end.clone().lerp(tail,f):fork.clone().lerp(end,f),az,rnd()*width*.24,(rnd()-.43)*h*.17)
          const size=(.12+rnd()*.1)*h
          dummy.position.copy(centre)
          dummy.rotation.set(hanging?PI+rnd()*.6:rnd()*PI,az,rnd()*(hanging?.6:PI),'YXZ')
          dummy.scale.set(size*(hanging?.56:1),size,1)
          dummy.updateMatrix()
          const light=T.MathUtils.clamp(-.38+(centre.y-base.y)/h*1.46+rnd()*.38,.26,1.35)
          sprays.push([dummy.matrix.clone(),shade.clone().multiplyScalar(light)])
        }
      }
    }
  }
  for(const {positions,uv,indices,sprays} of clusters.values()){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(indices);g.computeVertexNormals()
    const trunk=new T.Mesh(g,wood),crown=new T.InstancedMesh(plane,foliage,sprays.length)
    sprays.forEach(([matrix,color],i)=>{crown.setMatrixAt(i,matrix);crown.setColorAt(i,color)})
    trunk.name='Branches';crown.name='Foliage'
    town.add(trunk,crown)
  }
}
