import {compact} from './mobile.js'
import {nearFrontage} from './new-rents.js'
import {newStreet,squareBlocked,squareBuilding} from './new-street.js'
import * as T from 'three'
import {plan} from './minimap.js'

export const cx=-85.25,cz=-17.96
export const radius=(x,z)=>Math.hypot(x-cx,z-cz)
const core=(x,z)=>Math.abs(x)<=212&&Math.abs(z)<=108
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const clamp=T.MathUtils.clamp

// Render the projected satellite colours under map features, in metres.
function groundMap({satellite,layers,buildings}){
  const source=document.createElement('canvas')
  source.width=source.height=253
  const s=source.getContext('2d'),pixels=s.createImageData(253,253),rgb=bytes(satellite)
  for(let i=0;i<253*253;i++){
    pixels.data.set(rgb.subarray(3*i,3*i+3),4*i)
    pixels.data[4*i+3]=255
  }
  s.putImageData(pixels,0,0)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=compact||innerWidth<800?2048:4096
  const ctx=canvas.getContext('2d'),scale=canvas.width/2016
  ctx.scale(scale,scale)
  ctx.fillStyle='#d7cdb7'
  ctx.fillRect(0,0,2016,2016)
  ctx.globalAlpha=.48
  ctx.drawImage(source,-4,-4,2024,2024)
  ctx.globalAlpha=1
  ctx.translate(1088,1024)
  ctx.lineJoin=ctx.lineCap='round'
  function path(points){
    ctx.moveTo(...points[0])
    for(const p of points.slice(1))ctx.lineTo(...p)
  }
  function draw(kind,colour,width=0,dash=[]){
    ctx.fillStyle=ctx.strokeStyle=colour
    ctx.setLineDash(dash)
    ctx.lineWidth=width||1
    for(const points of layers[kind]||[]){
      ctx.beginPath()
      path(points)
      if(width)ctx.stroke()
      else ctx.fill()
    }
  }
  draw('green','#7f9e62bf')
  draw('parking','#989693')
  draw('water','#679aa5')
  draw('river','#679aa5',7)
  draw('stream','#679aa5',3)
  for(const k of ['footway','cycleway','path','pedestrian','steps','track'])draw(k,'#d8c9b3',k==='pedestrian'?5:2)
  const roads={service:3.6,residential:6,unclassified:6,tertiary:7,primary:8,primary_link:5,trunk:9,motorway_link:7,motorway:12}
  for(const [k,w] of Object.entries(roads))draw(k,'#c9c4b9',w+2.4)
  for(const [k,w] of Object.entries(roads))draw(k,'#747579',w)
  for(const [k,w] of Object.entries(roads))if(w>=7)draw(k,'#e8deca',.36,[3,4])
  draw('rail','#695f56',3)
  draw('rail','#b5a697',1.6,[.55,.65])
  ctx.setLineDash([])
  ctx.fillStyle='#372a224f'
  ctx.translate(2,-2)
  for(const [,,rings] of buildings){
    ctx.beginPath()
    rings.forEach(path)
    ctx.fill('evenodd')
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

function terrainMesh(data,floor){
  // Stitch the original 2 m boundary to the surrounding 8 m height grid.
  const axis=(start,bound)=>Array.from(new Set([
    ...Array.from({length:253},(_,i)=>start+i*8),
    ...Array.from({length:bound+1},(_,i)=>2*i-bound)
  ])).sort((a,b)=>a-b)
  const xs=axis(-1088,212),zs=axis(-1024,108),w=xs.length
  const pos=[],uv=[],idx=[]
  for(const [j,z] of zs.entries())for(const [i,x] of xs.entries()){
    const a=j*w+i
    pos.push(x,floor(x,z),z)
    uv.push((x+1088)/2016,1-(z+1024)/2016)
    if(!i||!j||radius(x,z)>1013||core((x+xs[i-1])/2,(z+zs[j-1])/2))continue
    idx.push(a-w-1,a-1,a,a,a-w,a-w-1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  g.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({map:groundMap(data)})
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      if(distance(vMapUv*vec2(2016.,-2016.)+vec2(-1088.,992.),vec2(-85.25,-17.96))>1000.) discard;
      #include <map_fragment>
      vec2 m=vMapUv*2016.;
      float grain=fract(sin(dot(floor(m*14.),vec2(127.1,311.7)))*43758.5);
      diffuseColor.rgb*=1.+(grain-.5)*.32*(1.-smoothstep(5.,25.,length(vViewPosition)));
    `)
  }
  const m=new T.Mesh(g,mat)
  m.receiveShadow=true
  return m
}

// Overlapping courses on sloping roofs. Coordinates are metres along the eaves and up the slope.
export const roofTiles=`
  float roofMetres=length(vViewPosition);
  if(vUv.y>=500.){
    vec2 tile=vUv/vec2(.24,.17);
    float course=floor(tile.y);
    tile.x+=.5*mod(course,2.);
    float grain=fract(sin(dot(floor(tile),vec2(12.99,78.23)))*4375.85);
    vec2 inside=fract(tile);
    float close=1.-smoothstep(14.,48.,roofMetres);
    float edge=max(step(.84,inside.y),step(.95,inside.x)*.6);
    diffuseColor.rgb*=1.+close*((grain-.5)*.26-edge*.34);
    // Weathered bands stay visible after single tiles blur together.
    float band=fract(sin(floor(vUv.y/.68)*91.7+floor(vUv.x/2.9)*37.3)*951.13);
    diffuseColor.rgb*=1.+(band-.5)*.1*(1.-smoothstep(80.,260.,roofMetres));
  }else if(vUv.y<-500.){
    // Strips of felt on flat roofs.
    float strip=floor(vUv.x/1.1),shade=fract(sin(strip*57.3+floor(vUv.y/7.)*13.1)*951.13);
    float seam=step(.95,fract(vUv.x/1.1))*(1.-smoothstep(25.,90.,roofMetres));
    diffuseColor.rgb*=1.+(shade-.5)*.12*(1.-smoothstep(90.,300.,roofMetres))-seam*.22;
  }
`

// Bricks, and sash windows with frames, for the High Street. See wall() in survey/model.py.
export const brickwork=`
  float wallMetres=length(vViewPosition);
  if(vUv.y>=2999.){
    vec2 pane=vec2(vUv.x,vUv.y-3000.),d=abs(pane-.5);
    float soft=fwidth(pane.x)+.002,bar=max(smoothstep(.43-soft,.43,d.x),smoothstep(.455-soft,.455,d.y));
    bar=max(bar,1.-smoothstep(.018,.018+soft,d.x));
    bar=max(bar,1.-smoothstep(.02,.02+soft,d.y));
    bar=max(bar,.8*(1.-smoothstep(.008,.008+soft,abs(d.y-.24))));
    vec3 glass=mix(diffuseColor.rgb*.55,vec3(.34,.43,.48),smoothstep(.25,1.25,pane.y+pane.x*.35));
    diffuseColor.rgb=mix(glass,vec3(.82,.79,.71),bar);
  }else if(vUv.y>=0.){
    vec2 brick=vUv/vec2(.225,.075);
    brick.x+=.5*mod(floor(brick.y),2.);
    float tone=fract(sin(dot(floor(brick),vec2(12.99,78.23)))*4375.85);
    vec2 inside=fract(brick);
    float close=1.-smoothstep(9.,30.,wallMetres);
    float joint=max(step(.86,inside.y),step(.95,inside.x));
    diffuseColor.rgb*=1.+(tone-.5)*.34*(1.-smoothstep(18.,60.,wallMetres));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.5,.43),joint*.42*close);
    float patchy=fract(sin(dot(floor(vUv/vec2(1.35,.6)),vec2(41.3,17.7)))*951.13);
    diffuseColor.rgb*=1.+(patchy-.5)*.05;
  }else if(vUv.y<-500.){
    // Painted render: soft uneven patches, damp at the foot and streaks below the eaves.
    vec2 q=vec2(vUv.x,vUv.y+1000.);
    float cloud=sin(q.x*1.7+sin(q.y*1.3)*1.6)*sin(q.y*2.1+sin(q.x*.9)*1.9);
    float grain=fract(sin(dot(floor(q*42.),vec2(12.99,78.23)))*4375.85)-.5;
    float streak=sin(q.x*9.+sin(q.x*3.7)*4.);
    diffuseColor.rgb*=1.+cloud*.035+grain*.07*(1.-smoothstep(4.,16.,wallMetres))+streak*.018;
    diffuseColor.rgb*=mix(vec3(.74,.73,.68),vec3(1.),smoothstep(.9,2.6,q.y+cloud*.25));
  }
`

// Repeating bays fade out at aerial distances. Only vertical faces use UVs.
function wallMaterial(){
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  mat.userData.straightBays=true
  mat.defines={USE_UV:''}
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      ${roofTiles}
      float metres=length(vViewPosition);
      if(vUv.y>=0. && vUv.y<500. && metres<500.){
        vec2 bay=fract(vUv);
        vec2 d=abs(bay-vec2(.5,.55));
        float detail=1.-smoothstep(140.,500.,metres);
        vec3 base=diffuseColor.rgb;
        // Vertical walls use one UV unit per bay. Preserve straight
        // glazing bars and stagger the mortar across consecutive courses.
        float closeUp=1.-smoothstep(15.,45.,metres);
        vec2 course=vUv*vec2(12.,41.);
        course.x+=mod(floor(course.y),2.)*.5;
        float tone=fract(sin(dot(floor(course),vec2(23.71,42.98)))*6432.);
        float joint=max(step(.94,fract(course.x)),step(.88,fract(course.y)));
        base*=1.+(tone-.5)*.29*closeUp;
        base=mix(base,vec3(.53,.46,.4),joint*closeUp*.38);
        if(bay.y<.025)base*=.73;
        if(d.x<.245 && d.y<.295){
          base=vec3(.68,.63,.54);
          if(d.x>.229||d.y>.28)base*=.38;
          if(d.x<.206 && d.y<.258 && d.x>.009 && abs(bay.y-.55)>.012){
            float shade=fract(sin(dot(floor(vUv),vec2(15.49,71.13)))*5785.);
            base=mix(vec3(.024,.032,.045),vec3(.18,.25,.33),bay.y*bay.y);
            if(d.x>.132+shade*.048)base=mix(base,vec3(.32,.29,.25),.57);
            if(bay.y>.777 || bay.x<.316)base*=.52;
            if(abs(bay.y-.68)<.006||abs(bay.y-.42)<.006)base=vec3(.47,.45,.4);
          }
        }
        if(d.x<.27&&bay.y>.224&&bay.y<.265)
          base=bay.y<.239?base*.42:vec3(.61,.57,.49);
        if(d.x<.254&&bay.y>.845&&bay.y<.882)base*=.75;
        diffuseColor.rgb=mix(diffuseColor.rgb,base,detail);
      }
    `)
  }
  return mat
}

const palette=['#b47859','#c99e7f','#bd9174','#e3d7c3','#ac7862','#c0ada0','#d6c8b2'].map(c=>new T.Color(c))
const slates=['#746b64','#775750','#827b74','#5f6061','#95887b'].map(c=>new T.Color(c))
// Survey 153 passes under the building at the north end of North Street.
const passage=ring=>ring[0][0]===19.42&&ring[0][1]===-172.3&&ring[1][0]===18.76
function batch(data,ids,details,floor,material){
  const pos=[],colors=[],uv=[]
  function put(p,c,u=0,v=-1){
    pos.push(...p)
    colors.push(c.r,c.g,c.b)
    uv.push(u,v)
  }
  const flat=new T.Color('#74767a')
  for(const i of ids){
    const [,y,rings]=data.buildings[i]
    const [,faces,walls,steps]=details?.get(i)||[]
    const wall=palette[i%palette.length],slate=slates[i%slates.length]
    const quad=(a,b,h,H,low,Low,uv)=>{
      const p=[[a[0],low,a[1]],[a[0],h,a[1]],[b[0],H,b[1]],[b[0],Low,b[1]]]
      for(const k of [0,1,2,2,3,0])put(p[k],wall,...(uv?.[k]||[]))
    }
    const covered=passage(rings[0])
    if(covered)for(const k of [0,1,2,2,3,0]){
      const [x,z]=rings[0][k]
      put([x,floor(x,z)+3.15,z],flat)
    }
    const base=covered?3.15:-.55
    let edge=0
    for(const ring of rings)for(let k=0;k<ring.length;k++){
      const a=ring[k],b=ring[(k+1)%ring.length],pieces=walls?.[edge++]
      const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
      for(const [s,h,t,H] of pieces?.length?pieces:[[0,y,1,y]]){
        const p=at(s),q=at(t),low=floor(...p)+base,Low=floor(...q)+base
        const eaves=Math.max(Math.min(h,H),low+2.35)
        const w=Math.max(1,Math.round(Math.hypot(p[0]-q[0],p[1]-q[1])/2.7))
        const rows=Math.max(1,Math.round((eaves-low)/3.4))
        quad(p,q,eaves,eaves,low,Low,[[0,0],[0,rows],[w,rows],[w,0]])
        // Gable ends rise above the windows.
        if(Math.max(h,H)>eaves+.02)quad(p,q,Math.max(h,eaves),Math.max(H,eaves),eaves,eaves)
      }
    }
    for(const [a,h,b,c,H,d,low] of steps||[])quad([a,b],[c,d],h,H,low,low)
    if(!faces){
      const top=rings.flat().map(([x,z])=>[x,Math.max(floor(x,z)+1.8,y),z])
      const indices=T.ShapeUtils.triangulateShape(rings[0].map(p=>new T.Vector2(...p)),rings.slice(1).map(r=>r.map(p=>new T.Vector2(...p)))).flat()
      for(const k of indices)put(top[k],slate)
      continue
    }
    for(const f of faces){
      const p=[]
      for(let k=0;k<f.length;k+=3)p.push(new T.Vector3(f[k],f[k+1],f[k+2]))
      const n=new T.Vector3()
      p.forEach((v,k)=>{const w=p[(k+1)%p.length];n.x+=(v.y-w.y)*(v.z+w.z);n.y+=(v.z-w.z)*(v.x+w.x);n.z+=(v.x-w.x)*(v.y+w.y)})
      n.normalize()
      if(n.y<0)n.negate()
      const g=Math.hypot(n.x,n.z),sloped=g>.05
      for(const k of T.ShapeUtils.triangulateShape(p.map(v=>new T.Vector2(v.x,v.z)),[]).flat()){
        const {x,y:h,z}=p[k]
        // Uphill is opposite to the way the surface normal leans.
        put([x,h,z],sloped?slate:flat,...(sloped?[(z*n.x-x*n.z)/g,1000-(x*n.x+z*n.z)/g/n.y]:[x,z-5000]))
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  return new T.Mesh(g,material)
}

function landscape(data,root,floor){
  function instances(geometry,colour,rows){
    const m=new T.InstancedMesh(geometry,new T.MeshLambertMaterial({color:colour}),rows.length)
    rows.forEach(([x,z,y,w,h,d],i)=>{
      m.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,floor(x,z)+y,z))
    })
    root.add(m)
  }
  // Keep both running rails on the terrain even where the track curves.
  const rails=[]
  for(const line of data.layers.rail||[])for(let k=1;k<line.length;k++){
    const [a,b]=line[k-1],[c,d]=line[k],dx=c-a,dz=d-b
    const len=Math.hypot(dx,dz),count=Math.ceil(len/4)
    for(let i=0;i<count;i++)for(const side of [-.718,.718]){
      const x=a+dx*(i+.5)/count+side*dz/len,z=b+dz*(i+.5)/count-side*dx/len
      const dy=floor(x+dx/count/2,z+dz/count/2)-floor(x-dx/count/2,z-dz/count/2)
      const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),new T.Vector3(dx/count,dy,dz/count).normalize())
      rails.push(new T.Matrix4().compose(new T.Vector3(x,floor(x,z)+.09,z),rotation,new T.Vector3(len/count+.015,.14,.11)))
    }
  }
  const track=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({color:0x504942}),rails.length)
  rails.forEach((matrix,i)=>track.setMatrixAt(i,matrix))
  root.add(track)
  instances(new T.CylinderGeometry(.12,.17,1,6),'#664a36',data.trees.map(([x,z,h])=>[x,z,h*.28,1,h*.6,1]))
  instances(new T.IcosahedronGeometry(1,1),'#597940',data.trees.map(([x,z,h])=>[x,z,h*.69,h*.25,h*.32,h*.25]))
  for(const [type,colour,w,h,d] of [['post_box','#ab3228',.52,1.3,.52],['bench','#765a40',1.65,.5,.48],['waste_basket','#293d36',.48,.92,.48],['bicycle_parking','#627671',1,.78,.09]]){
    instances(new T.BoxGeometry(),colour,data.objects.filter(a=>a[0]===type).map(([,x,z])=>[x,z,h/2,w,h,d]))
  }
}

export async function district(town,original,render){
  const req=await fetch('/tiles/district.json')
  if(!req.ok)throw Error('District unavailable')
  const data=await req.json()
  const grid=new Int16Array(bytes(data.terrain).buffer)
  function floor(x,z){
    if(core(x,z))return original(x,z)
    const u=clamp((x+1088)/8,0,251.999),v=clamp((z+1024)/8,0,251.999)
    const i=Math.floor(v)*253+Math.floor(u),a=u%1,b=v%1
    return ((1-b)*((1-a)*grid[i]+a*grid[i+1])+b*((1-a)*grid[i+253]+a*grid[i+254]))/100
  }
  const root=new T.Group(),tiles=new Map(),cells=new Map(),material=wallMaterial()
  const streetTrees=data.trees.filter(([x,z])=>x<-205&&x>-245&&z<-120&&z>-134)
  data.trees=data.trees.filter(tree=>!streetTrees.includes(tree))
  const square=newStreet(root,floor,render,streetTrees)
  data.names["Totally Wicked · 33 New Rents"]=[-284.12,-84.85]
  data.names["Super Pizza · 3–5 New Street"]=[-189.45,-98.08]
  data.names["Durbar · 7 New Street"]=[-194.74,-101.08]
  data.names["Jay’s Soul Food · 12 New Street"]=[-187.05,-111.91]
  data.names["By the Tank Café · 8 New Street"]=[-175.72,-124.95]
  root.add(terrainMesh(data,floor))
  const cell=(a,b)=>a*1000+b
  data.buildings.concat(data.core.map(r=>[null,0,[r]])).forEach(([id,,rings],i)=>{
    if(id&&squareBuilding(rings[0]))id=null
    if(id&&!tiles.has(id))tiles.set(id,{ids:[]})
    if(id)tiles.get(id).ids.push(i)
    if(passage(rings[0]))return
    const xs=rings[0].map(p=>Math.floor(p[0]/20)),zs=rings[0].map(p=>Math.floor(p[1]/20))
    for(let a=Math.min(...xs);a<=Math.max(...xs);a++)for(let b=Math.min(...zs);b<=Math.max(...zs);b++){
      const k=cell(a,b)
      if(!cells.has(k))cells.set(k,[])
      cells.get(k).push(rings)
    }
  })
  function inside(x,z){
    if(squareBlocked(x,z)||nearFrontage(square.userData.rentsEdges,x,z))return true
    for(const rings of cells.get(cell(Math.floor(x/20),Math.floor(z/20)))||[]){
      let hit=false
      for(const r of rings)for(let i=0,j=r.length-1;i<r.length;j=i++){
        const [a,b]=r[i],[c,d]=r[j]
        if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit
      }
      if(hit)return true
    }
    return false
  }
  for(const tile of tiles.values()){
    tile.base=batch(data,tile.ids,null,floor,material)
    root.add(tile.base)
    await new Promise(resolve=>requestAnimationFrame(resolve))
  }
  landscape(data,root,floor)
  town.add(root)
  function update(x,z,distance){
    for(const [id,tile] of tiles){
      const dx=Math.max(0,Math.abs(x-cx+750-id[0]*500)-250)
      const dz=Math.max(0,Math.abs(z-cz+750-id[1]*500)-250)
      const near=distance<750&&Math.hypot(dx,dz)<(tile.active?320:250)
      if(near&&!tile.fine&&!tile.pending&&(!tile.retry||Date.now()>tile.retry)){
        tile.pending=true
        fetch('/tiles/'+id+'.json').then(r=>r.json()).then(rows=>{
          tile.fine=batch(data,tile.ids,new Map(rows.map(row=>[row[0],row])),floor,material)
          render()
        }).catch(()=>{tile.retry=Date.now()+30000}).finally(()=>{tile.pending=false})
      }
      const active=near&&!!tile.fine
      if(active!==!!tile.active){
        root.remove(active?tile.base:tile.fine)
        root.add(active?tile.fine:tile.base)
        tile.active=active
      }
    }
  }
  const rails=(data.layers.rail||[]).flatMap(line=>line.slice(1).map((b,i)=>[...line[i],...b]))
  function onTrack(x,z){
    return rails.some(([a,b,c,d])=>{
      const t=clamp(((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2||1),0,1)
      return Math.hypot(a+t*(c-a)-x,b+t*(d-b)-z)<4
    })
  }
  // The nearest wall to a tapped point, as the whole side of one building.
  function edge(x,z){
    let best=null,near=.9
    const seen=new Set()
    for(const i of [-1,0,1])for(const j of [-1,0,1])for(const rings of cells.get(cell(Math.floor(x/20)+i,Math.floor(z/20)+j))||[]){
      if(seen.has(rings))continue
      seen.add(rings)
      for(const r of rings)r.forEach(([a,b],k)=>{
        const [c,d]=r[(k+1)%r.length],length=(c-a)**2+(d-b)**2
        if(length<1)return
        const t=clamp(((x-a)*(c-a)+(z-b)*(d-b))/length,0,1),off=Math.hypot(a+t*(c-a)-x,b+t*(d-b)-z)
        if(off<near){near=off;best=[[a,b],[c,d]]}
      })
    }
    return best
  }
  function pathNear(x,z,free){
    // Choose the closest reachable sample on a mapped pedestrian route.
    let best,score=120
    for(const kind of ['pedestrian','footway','path'])for(const line of data.layers[kind]||[]){
      for(let i=1;i<line.length;i++){
        const [a,b]=line[i-1],[c,d]=line[i]
        const length=Math.hypot(c-a,d-b)
        const steps=Math.ceil(length/3)
        if(Math.hypot(x-a,z-b)>length+score+10)continue
        for(let j=0;j<=steps&&steps;j++){
          const X=a+(c-a)*j/steps,Z=b+(d-b)*j/steps
          const delta=Math.abs(Math.hypot(X-x,Z-z)-10)
          if(delta<score&&free(X,Z)&&!onTrack(X,Z)){best=[X,Z];score=delta}
        }
      }
    }
    return best
  }
  return {floor,inside,edge,core,update,pathNear,names:data.names,plan:plan(data)}
}
