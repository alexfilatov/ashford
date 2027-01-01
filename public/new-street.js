import {newRents} from './new-rents.js'
import {gilbertRow,newStreetShops} from './gilbert.js'
import {castleRow} from './castle.js'
import * as T from 'three'
import {mergeGeometries} from './vendor/examples/jsm/utils/BufferGeometryUtils.js'
import {surveyPanels} from './survey-panels.js'
import {plantTrees} from './trees.js'

// St George's Square. Coordinates in the same east/south grid as district.js.
// Shelter way 1153855997, Jay's 1153855998 and the café 1276235132.
export const tank=[-174.59,-111.61]
const turn=-.389
const restaurant=[-188.4,-109.57,1.22]
const cafe=[-180.2,-126.51,-.344]
export function squareBuilding(ring){
  return [restaurant,cafe].some(([x,z])=>ring.some(([a,b])=>Math.hypot(x-a,z-b)<.08))
}
function world([x,z,r],u,v){
  return [x+u*Math.cos(r)+v*Math.sin(r),z-u*Math.sin(r)+v*Math.cos(r)]
}
const shelter=[...tank,turn]
const tables=[6.1,8.35,11.75]
const tree=world(restaurant,10.1,3.55)
const posts=[-1,1].flatMap(i=>[-1,1].map(j=>world(shelter,i*3.68,j*4.54)))
const bollards=[-11,-9,-7,-5,3,5,7].map(u=>world(shelter,u,5.35))
// The square looks onto the fenced edge of the former Park Mall site.
const fence=[[-170.7,-123.4],[-166,-121.6],[-164.4,-110],[-155,-106.4],[-136,-106.4]]
const obstacles=[...posts,...bollards,tree]
export function squareBlocked(x,z){
  if(x>-172&&x<-135&&z>-124&&z<-106){
    for(let i=1;i<fence.length;i++){
      const [a,b]=fence[i-1],[c,d]=fence[i],dx=c-a,dz=d-b
      const along=T.MathUtils.clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1)
      if(Math.hypot(a+along*dx-x,b+along*dz-z)<.24)return true
    }
  }
  if(x<-205||x>-164||z<-132||z>-96)return false
  const [u,v]=world([0,0,-turn],x-tank[0],z-tank[1])
  if(Math.abs(u)<2.08&&Math.abs(v)<4.35)return true
  if(obstacles.some(([a,b])=>Math.hypot(a-x,b-z)<.32))return true
  const [s,t]=world([0,0,-restaurant[2]],x-restaurant[0],z-restaurant[1])
  return t>.45&&t<2.6&&tables.some(a=>Math.abs(s-a)<1)
}

export function newStreet(town,floor,render,streetTrees=[]){
  const root=new T.Group()
  root.name="St George’s Square"
  const photo=surveyPanels('/new-street/',{r1:[960,640],r2:[960,640],cafe:[500,778],t6:[960,640],t3:[960,640]},render)
  const V=T.Vector3,pi=Math.PI
  const metal=0x262b30,olive=0x666839,trim=0x40442c,wood=0x694331,white=0xe7e4da
  const pieces=[],unit=new T.BoxGeometry(),rod=new T.CylinderGeometry(1,1,1,12)
  function group(parent,x,y,z,angle=0){
    const g=new T.Group()
    parent.add(g);g.position.set(x,y,z);g.rotation.y=angle
    return g
  }
  function piece(parent,c,geometry,x,y,z,w,h,d){
    const o=group(parent,x,y,z)
    o.scale.set(w,h,d)
    pieces.push([o,c,geometry])
    return o
  }
  const box=(p,c,x,y,z,w,h,d)=>piece(p,c,unit,x,y,z,w,h,d)
  const post=(p,c,x,y,z,r,h)=>piece(p,c,rod,x,y,z,r,h,r)
  function beam(p,c,a,b,w,d=w){
    const v=new V(...b).sub(new V(...a)),m=new V(...a).addScaledVector(v,.5)
    box(p,c,m.x,m.y,m.z,w,v.length(),d).quaternion.setFromUnitVectors(new V(0,1,0),v.normalize())
  }
  function face(p,c,points){
    const g=new T.BufferGeometry().setFromPoints(points.map(a=>new V(...a)))
    if(points.length===4)g.setIndex([0,1,2,0,2,3])
    g.computeVertexNormals()
    piece(p,c,g,0,0,0,1,1,1)
  }
  // Hip roof with open trusses at the shelter and tiled ridges on the shops.
  function roof(p,x,y,z,w,d,h,c,tiles){
    const a=w/2,b=d/2,r=Math.max(0,a-b),s=Math.max(0,b-a)
    const edge=[[-a,0,-b],[a,0,-b],[a,0,b],[-a,0,b]]
    const ridge=edge.map(([u,,v])=>[Math.sign(u)*r,h,Math.sign(v)*s])
    const g=group(p,x,y,z)
    for(let i=0;i<4;i++){
      const j=(i+1)%4,A=edge[i],B=edge[j],C=ridge[j],D=ridge[i]
      face(g,c,[A,B,C,D])
      beam(g,metal,A,B,.12,.12)
      beam(g,tiles?0x643e30:metal,A,D,.1)
      if(tiles)for(let k=1;k<h/.15;k++){
        const f=k*.15/h
        const at=(u,v)=>u.map((n,j)=>n+(v[j]-n)*f)
        beam(g,0x543128,at(A,D),at(B,C),.028)
      }
    }
    beam(g,metal,ridge[0],ridge[2],.13)
  }

  // Profile traced on the May 2026 side photograph. +Z is the raised nose.
  const g=group(root,tank[0],floor(...tank),tank[1],turn)
  const outline=[[24,418],[33,396],[116,312],[184,274],[257,251],[462,223],[542,218],[807,229],[839,242],[854,267],[855,298],[843,320],[816,342],[620,447],[532,484],[445,503],[353,505],[212,492],[54,460],[30,449]]
  const profile=outline.map(([u,v])=>[(u-440)*.0096,(506-v)*.00825+.58])
  const paint=new T.TextureLoader().load('/new-street/t3.jpg',render)
  paint.colorSpace=T.SRGBColorSpace;paint.anisotropy=8
  const panel=new T.MeshBasicMaterial({map:paint,side:T.DoubleSide})
  const triangles=T.ShapeUtils.triangulateShape(profile.map(([a,b])=>new T.Vector2(a,b)),[]).flat()
  for(const side of [-1,1]){
    const hull=new T.BufferGeometry().setFromPoints(profile.map(([z,y])=>new V(side*1.33,y,z)))
    hull.setIndex(triangles)
    hull.setAttribute('uv',new T.Float32BufferAttribute(outline.flatMap(([u,v])=>[u/960,1-v/640]),2))
    g.add(new T.Mesh(hull,panel))
    const path=new T.CurvePath()
    profile.forEach(([z,y],i)=>{
      const [Z,Y]=profile[(i+1)%profile.length]
      path.add(new T.LineCurve3(new V(side*1.02,y,z),new V(side*1.02,Y,Z)))
      face(g,trim,[[side*.71,y,z],[side*.71,Y,Z],[side*.71,1.67,0]])
    })
    const count=96
    for(let i=0;i<count;i++){
      const a=path.getPoint(i/count),b=path.getPoint((i+1)/count)
      beam(g,i%3?0x393b39:0x474846,a.toArray(),b.toArray(),.675,.084)
      const link=box(g,0x1e2224,a.x,a.y,a.z,.685,.038,.119)
      link.rotation.x=Math.atan2(b.z-a.z,b.y-a.y)
    }
    // Projecting machine-gun sponsons.
    box(g,olive,side*1.455,2.17,-.65,.29,.74,1.8)
    const port=group(g,side*1.61,0,-.65,side*pi/2)
    photo(port,'t3',-.89,.89,1.815,2.54,[263,283,359,478,267,355],.006)
    box(g,trim,side*1.46,1.79,-.65,.32,.044,1.86)
    for(const y of [1.86,2.47])for(let k=0;k<12;k++)
      post(g,trim,side*1.613,y,-1.47+k*.147,.019,.025).rotation.z=pi/2
    post(g,metal,side*1.81,2.2,.012,.046,.46).rotation.z=pi/2
    post(g,metal,side*1.46,2.18,-1.85,.041,.62).rotation.x=pi/2
  }
  // Keep the digits readable from the reverse side of the hull.
  const starboard=group(g,1.335,0,0,pi/2)
  photo(starboard,'t3',-1.881,-.422,1.884,2.59,[484,262,348,636,262,348],.004)
  photo(starboard,'t3',3.149,3.42,1.363,1.512,[84,393,411,112,393,411],.004)
  box(g,olive,0,1.94,-.05,1.55,1.23,5.03)
  box(g,olive,0,2.71,1.59,1.28,.71,1.08)
  box(g,trim,0,3.077,1.59,1.37,.065,1.13)
  face(g,olive,[[-.74,1.37,2.42],[.74,1.37,2.42],[.74,2.61,3.32],[-.74,2.61,3.32]])
  for(const i of [-1,1]){
    face(g,olive,[[i*.74,1.37,2.42],[i*.74,2.61,3.32],[i*.74,2.61,2.42]])
    box(g,olive,i*.327,2.759,2.147,.456,.298,.055)
    box(g,metal,i*.327,2.817,2.184,.22,.034,.027)
    box(g,white,i*.415,3.135,1.99,.41,.079,.135)
  }
  post(g,metal,0,2.701,2.49,.058,.84).rotation.x=pi/2
  box(g,0x303135,0,.827,0,1.89,1.05,5.43)
  photo(g,'t6',-.49,.49,.48,1.06,[420,442,501,511,442,501],2.726)
  const base=new T.CylinderGeometry(1,1.34,.64,4,1,false,pi/4)
  piece(g,0xb1a690,base,0,.106,0,2.16,1,4.54)
  for(const i of [-1,1])for(const j of [-1,1]){
    const x=i*3.68,z=j*4.54
    post(g,metal,x,1.89,z,.099,4.88)
    for(const y of [.37,3.81,4.16])post(g,metal,x,y,z,.136,.107)
    beam(g,metal,[x,3.39,z],[x-i*.86,4.21,z],.09)
    beam(g,metal,[x,3.39,z],[x,4.21,z-j*.86],.09)
    beam(g,metal,[x,4.21,z],[x,4.21,-z],.12)
    beam(g,metal,[x,4.21,z],[-x,4.21,z],.12)
  }
  roof(g,0,4.3,0,8.66,10.37,2.01,0x625146,true)
  for(const z of [-2.54,2.54]){
    beam(g,metal,[-3.72,4.21,z],[3.72,4.21,z],.11)
    for(const i of [-1,1])beam(g,metal,[i*3.7,4.21,z],[0,5.33,z],.085)
  }

  // Project the corner and street-facing return independently. Keep the
  // entrance on the square and the projecting white cornice over it.
  const shop=group(root,restaurant[0],floor(restaurant[0],restaurant[1]),restaurant[1],restaurant[2])
  box(shop,white,7.43,2.35,-6.85,14.84,6.6,13.7)
  box(shop,metal,7.43,.134,-6.85,14.87,.33,13.74)
  photo(shop,'r2',0,4.46,-.07,3.38,[133,374,530,347,371,546],.24)
  photo(shop,'r2',0,4.46,3.38,5.69,[198,274,357,355,255,354],.045)
  photo(shop,'r2',4.46,8.68,-.07,5.69,[347,253,537,629,208,552],.045)
  // Another angle sees behind the plane tree. Sample clear plaster
  // either side of the last window rather than baking in the street post.
  photo(shop,'r1',8.68,10.2,-.1,5.69,[496,298,541,550,299,534],.055)
  photo(shop,'r1',10.2,14.85,-.1,5.69,[579,300,536,727,309,522],.055)
  const side=group(shop,0,0,-13.7,-pi/2)
  photo(side,'r1',0,13.7,-.18,5.65,[115,332,542,211,308,560],.032)
  box(side,white,6.85,3.36,.13,13.71,.13,.36)
  box(side,metal,6.85,3.47,.12,13.71,.056,.36)
  box(shop,white,2.23,3.36,.19,4.69,.19,.68)
  box(shop,metal,2.23,3.49,.19,4.75,.052,.7)
  roof(shop,7.43,5.72,-6.85,15.27,14.13,3.44,0x884e33,true)
  for(const x of [4.42,11.5]){
    box(shop,0x974727,x,7.77,-3.97,.89,3.15,.84)
    box(shop,0x6d3c2d,x,9.34,-3.97,1.02,.15,.97)
    for(const dx of [-.205,.205])post(shop,0x9b4223,x+dx,9.72,-3.97,.139,.64)
  }
  for(const x of tables){
    const [a,b]=world(restaurant,x,1.52)
    const table=group(shop,x,floor(a,b)-shop.position.y,1.52)
    for(let k=-2;k<=2;k++)box(table,wood,0,.77,k*.157,1.73,.068,.145)
    for(const s of [-1,1]){
      box(table,wood,0,.433,s*.718,1.73,.075,.318)
      for(const j of [-1,1])beam(table,wood,[j*.591,.02,s*.728],[j*.591,.76,-s*.167],.093)
    }
  }
  const tea=group(root,cafe[0],floor(cafe[0],cafe[1]),cafe[1],cafe[2])
  box(tea,white,4.68,2.71,-4.105,9.36,6.83,8.21)
  photo(tea,'cafe',0,8,-.11,6.15,[1,373,634,361,337,651],.052)
  photo(tea,'cafe',8,9.36,-.11,6.15,[341,350,650,357,347,651],.052)
  roof(tea,4.68,6.17,-4.105,9.77,8.56,2.23,0x715344,true)
  box(tea,0x754533,8.25,7.56,-4.25,.8,2.91,.75)
  for(const [x,z] of bollards){
    const y=floor(x,z)
    post(root,metal,x,y+.44,z,.068,.9)
    post(root,metal,x,y+.885,z,.1,.075)
  }
  root.userData.trees=[[...tree,8.8,'plane'],...streetTrees]
  plantTrees(root,floor)

  // Stepped panel heights follow the change of level towards Edinburgh Road.
  for(let i=1;i<fence.length;i++){
    const [x,z]=fence[i-1],[X,Z]=fence[i],length=Math.hypot(X-x,Z-z)
    const count=Math.ceil(length/2.4),angle=-Math.atan2(Z-z,X-x)
    for(let j=0;j<count;j++){
      const t=(j+.5)/count,a=x+t*(X-x),b=z+t*(Z-z)
      const panel=group(root,a,floor(a,b),b,angle)
      const w=length/count
      box(panel,0x30363b,0,.86,0,w+.01,2.52,.106)
      box(panel,0x636462,-w/2,1.04,0,.065,2.26,.158)
      box(panel,0x8b8881,0,2.13,0,w,.053,.14)
    }
  }
  // A fine brick surface across the seam between the 2 m and 8 m surveys.
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#645349';ctx.fillRect(0,0,512,512)
  let seed=245
  for(let j=0;j<32;j++)for(let i=-1;i<16;i++){
    seed=(seed*16807)%2147483647
    ctx.fillStyle='hsl('+(13+seed%12)+' 23% '+(41+seed%14)+'%)'
    ctx.fillRect(32*i+(j%2)*16,16*j,31,15)
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8
  map.repeat.set(12,9)
  const paving=new T.PlaneGeometry(42,31.5,84,63).rotateX(-pi/2)
  const attr=paving.attributes.position
  for(let k=0;k<attr.count;k++){
    const [x,z]=world(shelter,attr.getX(k)-4,attr.getZ(k))
    attr.setXYZ(k,x,floor(x,z)+.045,z)
  }
  paving.computeVertexNormals()
  const street=new T.Mesh(paving,new T.MeshLambertMaterial({map}))
  street.receiveShadow=true;root.add(street)

  castleRow(root,floor,render,{box,group,beam,face},map)
  newStreetShops(root,floor,{group,box},render)
  gilbertRow(root,floor,render,{box,group,beam},map)
  root.userData.rentsEdges=newRents(root,floor,render,{group,box,beam,post,face},map)

  // Merge repeated treads, rivets and roof courses into one static draw.
  root.updateMatrixWorld(true)
  const geometries=pieces.map(([o,c,source])=>{
    const geo=source.index?source.toNonIndexed():source.clone()
    geo.deleteAttribute('uv')
    geo.applyMatrix4(o.matrixWorld)
    const color=new T.Color(c),values=new Float32Array(geo.attributes.position.count*3)
    for(let i=0;i<values.length;i+=3)color.toArray(values,i)
    geo.setAttribute('color',new T.BufferAttribute(values,3))
    o.removeFromParent()
    return geo
  })
  const details=new T.Mesh(mergeGeometries(geometries),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  details.castShadow=details.receiveShadow=true
  root.add(details)
  town.add(root)
  return root
}
