import * as T from 'three'
import {surveyPanels} from './survey-panels.js'

// Centre lines in the model grid, from survey/input/wider.osm. Separate
// the three crossing routes so they can follow their own gradients.
export const routes=[
  [[-173.7,-47.4],[-195.9,-50.1],[-216.4,-56.4],[-236.2,-65.7],[-241.8,-68.1],[-277.8,-85.1],[-281.7,-87.1]],
  [[-236.2,-65.7],[-224.9,-92.9],[-223.1,-97],[-216,-114.1]],
  [[-236.2,-65.7],[-247.2,-31.1]],
  [[-281.7,-87.1],[-282.2,-92.8],[-276.5,-97.7],[-253.1,-123.4],[-247.2,-126.7]],
  [[-277.8,-85.1],[-275,-90.2]]
]
export function promenade(points,width,floor,lift){
  const vertices=[],uv=[],idx=[]
  let run=0
  const angle=i=>Math.atan2(points[i+1][1]-points[i][1],points[i+1][0]-points[i][0])
  for(let i=0;i<points.length-1;i++){
    const [x,z]=points[i],[X,Z]=points[i+1],a=angle(i)
    const len=Math.hypot(X-x,Z-z),n=Math.ceil(len*2),m=Math.ceil(width*2)
    for(let j=0;j<=n;j++){
      const t=j/n
      const start=i?Math.tan((a-angle(i-1))/2):0
      const end=i+2<points.length?Math.tan((angle(i+1)-a)/2):0
      for(let k=0;k<=m;k++){
        const v=width*(k/m-.5),u=t*len+v*((1-t)*start-t*end)
        const px=x+u*Math.cos(a)-v*Math.sin(a),pz=z+u*Math.sin(a)+v*Math.cos(a)
        const b=vertices.length/3
        vertices.push(px,floor(px,pz)+lift,pz)
        uv.push((run+u)/3.5,v/3.5)
        if(j&&k)idx.push(b-m-2,b,b-1,b,b-m-2,b-m-1)
      }
    }
    run+=len
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

export function newRents(root,floor,render,{group,box,beam,post,face},map){
  const brick=map.clone()
  brick.repeat.set(1,1)
  for(const [i,route] of routes.entries()){
    const width=[13,10,12,3.6,4][i]
    const path=new T.Mesh(promenade(route,width,floor,.057-i*.008),new T.MeshLambertMaterial({
      map:brick,color:[0xf4e7db,0xcdc2b6,0xe2dfdb,0x958f89,0xaaa49e][i]
    }))
    path.receiveShadow=true
    root.add(path)
  }
  const panel=surveyPanels('/rents/',{1:[500,750],2:[500,750],5:[960,640],6:[960,640],p55:[4500,1200],q54:[4500,1200]},render)
  const edges=[]
  const wood=0x76513a,ink=0x282b30,cream=0xe2dfd4,blue=0x233f5a,green=0x2a493e
  function wall([x,z],[X,Z]){
    const w=Math.hypot(X-x,Z-z),y=floor(x,z)
    const g=group(root,x,y,z,Math.atan2(z-Z,X-x))
    edges.push([x,z,(X-x)/w,(Z-z)/w,w])
    g.userData.grade=(floor(X,Z)-y)/w
    return {g,w,y}
  }
  function photo(start,end,id,top,uv,depth=.12){
    const {g,w,y}=wall(start,end)
    panel(g,id,-.015,w+.015,-.05,top-y,uv,depth)
    box(g,ink,w/2,top-y,depth/2,w+.04,.085,depth+.14)
    return {g,w,y}
  }
  // The High Street end straddles the boundary of the detailed model.
  photo([-176.427,-42.939],[-196.672,-46.136],'p55',9.76,[4340,240,1186,2100,409,1110],.28)
  photo([-214.22,-57.85],[-204.35,-54.62],'q54',8.78,[2550,517,1073,3760,622,1055],.28)
  photo([-226.93,-63.94],[-220.88,-61.04],2,10.46,[46,132,685,445,273,629,36,450])
  const next=wall([-220.88,-61.04],[-216.45,-58.92])
  panel(next.g,1,0,next.w,-.05,3.25,[310,440,599,408,450,567],.12)
  panel(next.g,1,0,next.w,3.25,12.26-next.y,[307,193,440,402,276,450,310,408],.12)
  const end=[-286.6,-86.08]
  const {g,w,y}=wall([-281.63,-83.62],end),h=10.32-y
  photo(end,[-290.59,-78.04],6,10.31,[377,206,617,690,294,505])
  panel(g,5,0,w,-.04,3.18,[429,385,590,639,406,542],.146)
  panel(g,6,0,w,3.18,h,[185,275,415,374,204,398],.12)
  // Rectify the narrower top storey including the flat ridge. Interpolate
  // each side independently to keep the sash vertical under the pitch.
  const cap=panel(g,6,0,w,h,h+2.28,[185,166,275,374,119,204],.12,12)
  const {position,uv}=cap.geometry.attributes
  for(let i=0;i<position.count;i++){
    const u=position.getX(i)/w,v=(position.getY(i)-h)/2.28
    const t=.22*v+u*(1-.44*v),f=t*140/(194-t*54)
    position.setX(i,t*w)
    uv.setXY(i,(185+189*f)/960,1-(275-71*f-v*(109-24*f))/640)
  }
  const left=[0,h,.16],right=[w,h,.16],a=[w*.22,h+2.28,.16],b=[w*.78,h+2.28,.16]
  for(const [p,q] of [[left,a],[a,b],[b,right]]){
    beam(g,ink,p,q,.09)
    face(g,0x68483a,[p,q,[q[0],q[1],-8.5],[p[0],p[1],-8.5]])
  }
  box(g,0x8c6049,w*.63,h+2.5,-4.4,.8,1.54,.65)
  for(const u of [-.19,.19])post(g,0xb47b54,w*.63+u,h+3.45,-4.4,.105,.4)

  // Paired kerb markings and cast posts seen in the May photographs.
  function bollard(x,z){
    const base=floor(x,z)
    post(root,ink,x,base+.5,z,.063,.96)
    post(root,ink,x,base+.1,z,.096,.18)
    post(root,ink,x,base+.97,z,.086,.085)
    edges.push([x,z,0,1,.01])
  }
  bollard(-227.48,-62.64)
  bollard(-283.92,-83.55)
  for(const offset of [1.27,1.41]){
    const at=s=>{
      const x=-232.35+.902*s-.431*offset,z=-66.53+.431*s+.902*offset
      return [x,floor(x,z)+.071,z]
    }
    for(let i=0;i<40;i++)beam(root,0xb59147,at(i/2),at((i+1)/2),.012,.064)
  }

  // A small painted fascia on the modelled bays. Names come from the
  // local map snapshot. Leave uncertain tenants without lettering.
  function sign(g,name,w,base,paint){
    const canvas=document.createElement('canvas')
    canvas.width=768;canvas.height=96
    const ctx=canvas.getContext('2d')
    ctx.font='bold 59px Georgia'
    ctx.textAlign='center'
    ctx.fillStyle=paint===cream?'#253242':'#f8f7f0'
    ctx.fillText(name,384,69,721)
    const tex=new T.CanvasTexture(canvas)
    tex.colorSpace=T.SRGBColorSpace
    const plate=new T.Mesh(new T.PlaneGeometry(Math.min(w-.25,5.25),.57),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}))
    plate.position.set(w/2,base,.38)
    g.add(plate)
  }
  function retail(start,end,name,c,door=.22){
    const {g,w}=wall(start,end)
    const x=Math.max(.79,Math.min(w-.79,door*w))
    box(g,c,w/2,1.52,.15,w,3.26,.29)
    box(g,c,w/2,2.91,.27,w,.57,.19)
    box(g,ink,w/2,3.23,.25,w+.045,.085,.35)
    for(const u of [.11,w-.11])box(g,c,u,1.37,.30,.2,2.65,.09)
    for(const [a,b] of [[.22,x-.59],[x+.59,w-.22]]){
      if(b-a<.22)continue
      const n=Math.ceil((b-a)/1.65),s=(b-a)/n
      for(let i=0;i<n;i++){
        const mid=a+s*(i+.5)
        box(g,0x30424c,mid,1.42,.304,s-.06,1.93,.02)
        box(g,0x889599,mid,2.24,.327,s-.07,.31,.02)
        if(name==='Ashford Dental'){
          for(let j=0;j<11;j++)box(g,0xbfc7c6,mid,.55+j*.119,.33,s-.085,.105,.016)
        }else if(name==='Seoul Sarang'){
          box(g,0xdba363,mid,1.79,.34,.21,.27,.02)
          box(g,wood,mid,.97,.346,s-.13,.07,.03)
          box(g,wood,mid,.74,.34,.09,.48,.03)
        }else if(name==='The Music Shop'){
          box(g,0xb77d45,mid,1,.338,.4,.49,.035)
          box(g,0x36251e,mid,1.08,.36,.14,.14,.015)
          box(g,0x986139,mid,1.52,.34,.085,.63,.035)
        }else if(name){
          for(let j=0;j<3;j++){
            box(g,wood,mid,.53+j*.43,.326,s-.1,.045,.025)
            for(let k=0;k<4;k++)box(g,[0x967849,0x5d796f,0xbda183,0x816454,0x748797][(k+j+i)%5],
              mid+(k-1.5)*s*.205,.67+j*.43,.33,s*.16,.21+.03*((i+k)%3),.019)
          }
        }else{
          box(g,0x53626a,mid,1.57,.33,s-.095,.93,.015)
          box(g,0x879094,mid,1.99,.346,s-.08,.035,.02)
        }
      }
      box(g,c,(a+b)/2,.4,.33,b-a,.09,.11)
    }
    box(g,ink,x,1.22,.306,1.1,2.45,.025)
    box(g,0x45606a,x,1.24,.331,.93,1.92,.02)
    box(g,cream,x+.35,1.08,.36,.026,.34,.04)
    if(name)sign(g,name,w,2.91,c)
  }
  retail([-196.672,-46.136],[-205,-48.62],'',ink,.5)
  retail([-205,-48.62],[-216.7,-52.1],'',blue,.81)
  retail([-216.7,-52.1],[-228.69,-57.94],'',green,.46)
  retail([-232.35,-66.53],[-226.93,-63.94],'Ashford Sewing Centre',cream,.82)
  retail([-216.45,-58.92],[-214.22,-57.85],'',ink,.5)
  retail([-243.61,-72.3],[-238.21,-69.43],'Ashford Dental',green)
  retail([-248.2,-74.19],[-243.61,-72.3],'The Music Shop',0x602629,.72)
  retail([-257.42,-78.32],[-248.2,-74.19],'M.M Cash & Carry',blue,.51)
  retail([-266.49,-83.33],[-257.42,-78.32],'',ink)
  retail([-247.09,-65.83],[-253.51,-69.78],'',0x704844)
  retail([-253.51,-69.78],[-260.37,-72.89],'',blue,.75)
  retail([-260.37,-72.89],[-268.47,-77.12],'Seoul Sarang',0x6e302b,.5)
  retail([-268.47,-77.12],[-278.6,-81.84],'Wanhe',green,.76)

  // Residential and service doors down Gilbert Road and Drum Lane.
  // Keep these side elevations distinct from the retail windows.
  function lane(a,b,colour,spacing){
    const {g,w}=wall(a,b)
    const n=Math.max(1,Math.round(w/spacing))
    for(let i=0;i<n;i++){
      const u=w*(i+.5)/n,grade=u*g.userData.grade
      box(g,cream,u,1.15+grade,.065,1.29,2.43,.13)
      box(g,colour,u,1.1+grade,.15,1.08,2.27,.07)
      box(g,0x708184,u,1.72+grade,.195,.89,.74,.04)
      for(const dx of [-.23,.23]){
        box(g,ink,u+dx,.67+grade,.19,.38,1,.03)
        box(g,colour,u+dx,.67+grade,.212,.33,.93,.02)
      }
      box(g,0xbda572,u+.39,1.04+grade,.25,.08,.09,.07)
      box(g,ink,u,2.41+grade,.17,1.47,.095,.36)
    }
    box(g,ink,.08,2.48,.08,.085,5,.085)
  }
  lane([-224.04,-84.44],[-232.35,-66.53],green,9)
  lane([-238.21,-69.43],[-232.35,-82.26],blue,6)
  lane([-230.6,-85.54],[-228.26,-90.27],ink,6)
  lane([-228.78,-92.93],[-225.43,-101.08],green,8)
  lane([-224.29,-100.43],[-220.21,-110.1],0x74342a,8)
  lane([-213.96,-107.4],[-217.47,-98.15],ink,10)
  lane([-230.78,-57.04],[-234.93,-46.88],blue,8)
  lane([-234.93,-46.88],[-239.23,-22.53],ink,11)
  lane([-243.39,-49.67],[-242.22,-56.63],green,8)
  lane([-249.63,-36],[-243.39,-49.67],0x653633,8)
  lane([-242.22,-56.63],[-242.69,-60.24],blue,5)
  return edges
}

export function nearFrontage(edges,x,z){
  if(x> -175||x< -292||z< -112||z> -21)return false
  return edges.some(([a,b,u,v,w])=>{
    const s=(x-a)*u+(z-b)*v
    return s>=-.1&&s<=w+.1&&Math.abs((z-b)*u-(x-a)*v)<.43
  })
}
