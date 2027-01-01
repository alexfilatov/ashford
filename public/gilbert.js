import * as T from 'three'
import {surveyPanels} from './survey-panels.js'

// New Street beyond the Gilbert Road junction. The district roof survey
// gives the eaves heights in the same absolute metres as the core model.
const row=[[-220.21,-110.1],[-231.84,-114.75],[-238.19,-117.46],[-243.33,-119.13]]
export function gilbertRow(root,floor,render,{box,group,beam},map){
  const panel=surveyPanels('/castle/',{2:[960,640],3:[960,640],4:[960,640],5:[500,750]},render)
  const iron=0x292829
  function bay(index,top){
    const [x,z]=row[index],[X,Z]=row[index+1]
    const w=Math.hypot(X-x,Z-z),y=floor(x,z)
    const g=group(root,x,y,z,Math.atan2(z-Z,X-x))
    g.userData.grade=(floor(X,Z)-y)/w
    if(index!==2)box(g,iron,w/2,top-y,.08,w+.08,.105,.23)
    box(g,iron,.03,(top-y)/2,.13,.072,top-y,.075)
    return {g,w,h:top-y}
  }
  const shop=bay(0,10.44)
  const split=shop.w*.635
  panel(shop.g,2,-.01,split,-.06,shop.h,[292,103,567,804,176,533,274,812],.1)
  panel(shop.g,3,split,shop.w+.01,-.06,shop.h,[446,156,543,606,206,509,442,610],.1)
  box(shop.g,iron,split,shop.h/2,.135,.085,shop.h,.09)
  const middle=bay(1,10.14)
  panel(middle.g,4,0,middle.w,-.05,middle.h,[372,154,588,623,228,546],.1)

  // The timbered end has a projecting, asymmetric gable in the photo.
  // Rectify its three corners separately from the vertical shop wall.
  const {g,w,h}=bay(2,10.06)
  panel(g,5,0,w,-.08,h,[116,261,646,271,326,599,109,266],.105)
  const peak=[w*.5,h+2.48,.105],left=[0,h,.105],right=[w,h,.105]
  const cap=panel(g,5,0,w,h,h+2.48,[115,149,261,271,149,326],.105)
  cap.geometry.dispose()
  cap.geometry=new T.BufferGeometry().setFromPoints([left,right,peak].map(p=>new T.Vector3(...p)))
  cap.geometry.setAttribute('uv',new T.Float32BufferAttribute([115/500,1-261/750,271/500,1-326/750,231/500,1-154/750],2))
  cap.geometry.computeVertexNormals()
  for(const edge of [left,right])beam(g,iron,edge,peak,.16,.22)
  box(g,iron,w/2,h,.13,w,.11,.14)

  // Continue the brick surface west from the tank. The route follows
  // the shop edges and samples the coarser district terrain at each vertex.
  const paving=new T.PlaneGeometry(56,14,112,28).rotateX(-Math.PI/2)
  const pos=paving.attributes.position
  for(let i=0;i<pos.count;i++){
    const s=28-pos.getX(i),t=pos.getZ(i)-6.5
    const x=-194-.927*s-.375*t,z=-100.8-.375*s+.927*t
    pos.setXYZ(i,x,floor(x,z)+.031,z)
  }
  paving.computeVertexNormals()
  const brick=map.clone()
  brick.repeat.set(16,4)
  const path=new T.Mesh(paving,new T.MeshLambertMaterial({map:brick}))
  path.receiveShadow=true
  root.add(path)
  // Paired painted kerb lines visible in the survey at the grocery shop.
  for(const offset of [1.2,1.34]){
    const at=s=>{
      const x=-220.21-.9285*s+.371*offset,z=-110.1-.371*s-.9285*offset
      return [x,floor(x,z)+.047,z]
    }
    for(let i=0;i<48;i++)beam(root,0xba9241,at(i/2),at((i+1)/2),.012,.062)
  }
}

// The core survey clips the corner at z=-108. Continue over the short
// district edge and turn the door onto the diagonal facing Gilbert Road.
export function newStreetShops(root,floor,{group,box},render){
  const slate=0x515762,wood=0x573b2d,white=0xe2dcca,black=0x242328
  const panel=surveyPanels('/castle/',{1:[960,640]},render)
  function front([x,z],[X,Z],paint,height=3.15){
    const y=floor(x,z),w=Math.hypot(X-x,Z-z)
    const g=group(root,x,y,z,Math.atan2(z-Z,X-x))
    const block=(c,u,v,d,b,h,t)=>box(g,c,u,v,d,b,h,t)
    block(paint,w/2,height/2-.06,.16,w+.02,height+.12,.23)
    block(black,w/2,.105,.28,w,.3,.09)
    block(paint,w/2,height-.04,.26,w+.06,.12,.31)
    block(black,w/2,height+.03,.26,w+.1,.05,.33)
    for(const u of [.11,w-.11]){
      block(paint,u,height*.46,.31,.2,height*.92,.11)
      block(paint,u,.25,.34,.23,.5,.13)
    }
    function glass(a,b,base,top,panes,frame){
      const u=(a+b)/2
      block(frame,u,(base+top)/2,.285,b-a,top-base,.05)
      for(let i=0;i<panes;i++){
        const span=(b-a)/panes,mid=a+span*(i+.5)
        block([0x52636b,0x49575f,0x606d72][i%3],mid,(base+top)/2,.315,span-.055,top-base-.08,.025)
        for(const j of [-1,1])block(0x94a0a0,mid+j*span/4,top-.29,.34,span/2-.032,.47,.018)
        block(frame,mid,top-.565,.34,span,.045,.04)
      }
      if(frame===wood){
        for(let i=0;i<panes;i++){
          const span=(b-a)/panes,mid=a+span*(i+.5)
          block(0xc6c3b4,mid,base+.65,.332,span-.09,1.22,.014)
          for(let k=0;k<8;k++)block(0xb2afa1,mid+span*(k-3.5)/9,base+.65,.343,.015,1.22,.01)
        }
      }
      block(frame,u,base,.35,b-a+.05,.065,.12)
    }
    return {g,w,block,glass}
  }
  const a=[-196.863,-102.013],b=[-202.03,-104.117],c=[-207.38,-106.28]
  const d=[-212.14,-108.22],e=[-213.96,-107.4]
  const clinic=front(a,b,0xb9bab8)
  // The left door and first pane appear beside Durbar in the May photo.
  panel(clinic.g,1,0,2.18,-.05,3.15,[826,355,525,959,359,517,843,959],.44)
  clinic.glass(2.17,clinic.w-.3,.54,2.59,3,white)
  clinic.block(0x354146,clinic.w/2,2.8,.32,clinic.w-.42,.35,.06)
  const studio=front(b,c,0x51456a)
  studio.glass(.26,1.28,.19,2.61,1,black)
  studio.glass(1.48,studio.w-1.41,.36,2.61,2,black)
  studio.glass(studio.w-1.23,studio.w-.26,.21,2.61,1,black)
  for(const u of [1.06,studio.w-1.05])studio.block(0xb4b4aa,u,1.15,.36,.045,.44,.05)
  studio.block(0x172b28,studio.w/2,2.79,.33,studio.w-.2,.39,.08)
  for(const [start,end] of [[c,d],[e,[-215.65,-102.95]]]){
    const {w,block,glass}=front(start,end,slate)
    glass(.38,w-.38,.71,2.78,3,wood)
    block(wood,w/2,.565,.31,w-.76,.29,.075)
    for(let i=0;i<3;i++)block(0x705342,.38+(w-.76)*(i+.5)/3,.565,.356,(w-.76)/3-.09,.2,.025)
  }
  const door=front(d,e,slate),mid=door.w/2
  door.block(white,mid,1.16,.31,1.08,2.32,.07)
  door.glass(mid-.49,mid+.49,.72,2.22,1,white)
  door.block(0x383731,mid,.51,.365,.36,.055,.04)
  for(let j=-5;j<=5;j++)door.block(0x6e7779,mid+j*.085,2.51,.31,.068,.43,.04)
}
