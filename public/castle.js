import * as T from 'three'
import {surveyPanels} from './survey-panels.js'

// Left to right from High Street, following the surveyed wall edges.
// Heights are absolute in the model grid so the cornices stay horizontal.
const A=[-176.91,-52.095],B=[-176.966,-59.987],C=[-177.215,-65.645]
const D=[-177.129,-74.579],E=[-177.22,-79.586],F=[-177.281,-88.335]
const K=[-185.691,-97.093],L=[-185.981,-96.648],M=[-192.9,-99.518]
const N=[-192.624,-100.163],O=[-196.863,-102.013]
const bend=[F,[-177.583,-90.862],[-178.438,-92.677],[-179.654,-94.055],[-181.169,-95.176],K]
// Measured image columns, eaves, fascia and pavement on the curved shop.
const stops=[[177,230,374,557],[308,220,369,552],[408,219,369,551],
  [509,226,374,540],[592,237,382,530],[757,291,399,510]]

export function castleRow(root,floor,render,{box,group,beam,face},map){
  const panel=surveyPanels('/castle/',{corner:[960,640],1:[960,640],6:[800,1200],9:[800,1200],7:[960,640],p58:[4200,1000]},render)
  const chalk=0xd8d4c5,iron=0x343437
  function wall([x,z],[X,Z],top,trim=chalk){
    const y=floor(x,z),w=Math.hypot(X-x,Z-z),h=top-y
    const g=group(root,x,y,z,Math.atan2(z-Z,X-x))
    g.userData.grade=(floor(X,Z)-y)/w
    box(g,trim,w/2,h,.14,w+.12,.11,.38)
    return {g,w,h,y,photo:(id,uv,l=0,r=1)=>panel(g,id,l*w-.026,r*w+.026,-.08,h,uv,.26)}
  }
  const bank=wall(A,B,12.25)
  bank.photo(7,[342,138,594,717,228,557,344,717])
  const jewel=wall(B,C,10.89)
  jewel.photo(9,[203,220,1037,502,412,974,192,503])
  box(jewel.g,iron,.025,jewel.h/2,.29,.085,jewel.h,.09)
  wall(C,D,11.42).photo('p58',[1180,42,997,2530,60,997])
  wall(D,E,10.66).photo('p58',[2544,356,998,3115,356,998])
  const store=wall(E,F,11.56)
  // The later survey catches the end bay in shadow. Use its exposure
  // for the display window and align the lintels on both shots.
  const split=store.w*.62,sign=7.28-store.y
  panel(store.g,'p58',-.025,split,sign,store.h,[3130,349,580,3740,350,580],.26)
  const display=panel(store.g,'p58',-.025,split,-.08,sign,[3130,580,983,3740,580,967],.26)
  display.material=display.material.clone()
  display.material.visible=true
  display.material.color.setHex(0xe3dfdb)
  panel(store.g,'corner',split,store.w+.02,sign,store.h,[18,289,394,175,265,394],.26)
  panel(store.g,'corner',split,store.w+.02,-.08,sign,[18,394,545,175,394,553],.26)
  box(store.g,iron,store.w*.62,store.h/2,.29,.08,store.h,.09)

  // One continuous sign across five facets. Join the outer edges at
  // their angle bisectors so no sliver of the old wall shows through.
  const ridge=[-181.35,11.56,-91.74]
  const eaves=bend.map(([x,z],i)=>{
    const a=bend[Math.max(0,i-1)],b=bend[Math.min(i+1,bend.length-1)]
    const angle=Math.atan2(a[1]-b[1],b[0]-a[0])
    return [x+.36*Math.sin(angle),9.52,z+.36*Math.cos(angle)]
  })
  for(let i=1;i<bend.length;i++){
    const {g,w,h,y}=wall(bend[i-1],bend[i],9.46,iron)
    const [x,t,m,b]=stops[i-1],[X,Tp,Mp,Bp]=stops[i]
    const ledge=6.67-y
    panel(g,'corner',-.065,w+.065,-.07,ledge,[x,m,b,X,Mp,Bp],.26)
    panel(g,'corner',-.065,w+.065,ledge,h,[x,t,m,X,Tp,Mp],.26)
    box(g,iron,w/2,ledge,.26,w+.16,.065,.16)
    const a=eaves[i-1],c=eaves[i]
    face(root,0x775042,[a,c,ridge])
    for(let j=1;j<16;j++){
      const course=p=>p.map((v,k)=>v+(ridge[k]-v)*j/16)
      beam(root,0x603f33,course(a),course(c),.026)
    }
  }
  face(root,0x775042,[eaves[0],ridge,[-184,9.46,-87]])
  face(root,0x775042,[eaves.at(-1),[-186,9.46,-89],ridge])
  box(root,0x945742,-180.3,10.88,-90,.68,2.6,.94)
  box(root,0x6b4436,-180.3,12.18,-90,.78,.18,1.04)
  for(const z of [-89.74,-90.25])box(root,0xaf6747,-180.3,12.51,z,.23,.5,.23)

  const pizza=wall(L,M,12.48,iron)
  const roof=pizza.g
  const h=pizza.h+.05,w=pizza.w
  face(roof,0x725243,[[0,h,.3],[w,h,.3],[w-1.7,h+1.56,-2.25],[1.7,h+1.56,-2.25]])
  for(const side of [0,w])face(roof,0x674c3e,[[side,h,.3],[side,h,-4.8],[side?side-1.7:1.7,h+1.56,-2.25]])
  for(let j=0;j<15;j++){
    const t=j/15
    box(roof,0x513a32,w/2,h+t*1.56,.3-2.55*t,w-3.4*t,.02,.03)
  }
  pizza.photo(1,[272,146,587,674,196,545,280,688])
  wall(N,O,11.56).photo(6,[250,312,1084,577,376,1020,235,582])
  // Carry the brick paving into Castle Street, following the terrain.
  const paving=new T.PlaneGeometry(14,49,28,98).rotateX(-Math.PI/2)
  const pos=paving.attributes.position
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i)-170.4,z=pos.getZ(i)-73.5
    pos.setXYZ(i,x,floor(x,z)+.032,z)
  }
  paving.computeVertexNormals()
  const brick=map.clone()
  brick.repeat.set(4,14)
  const path=new T.Mesh(paving,new T.MeshLambertMaterial({map:brick,color:0xffeee0}))
  path.receiveShadow=true
  root.add(path)
}
