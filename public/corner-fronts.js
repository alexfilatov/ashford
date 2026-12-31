import * as T from 'three'
import {frame,surveyPanels} from './survey-panels.js'

// Tilman2007, May 2026. Pixel coordinates use the 750 by 500 previews.
// Keep every facet of the OSM curve, including its two short end returns.
export function cornerFronts(town,render){
  const today=new T.Group()
  today.name='Kings Parade and the High Street gable'
  const panel=surveyPanels('/corners/',{2:[750,500],4:[750,500],6:[750,500]},render)
  const lime=new T.MeshStandardMaterial({color:0xe9e4d8})
  const stone=new T.MeshStandardMaterial({color:0xb9afa0})
  const charcoal=new T.MeshStandardMaterial({color:0x272628})
  function box(g,material,x,y,z,w,h,d){
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material)
    mesh.position.set(x,y,z)
    g.add(mesh)
    return mesh
  }
  // The oblique view sees behind the lamp in the straight-on photo.
  // Read left to right around the columned entrance.
  for(const [id,photo,a,b,window] of [
    ['kings0',2,[107,54,473],[145,49,473,117,155]],
    ['street-23-4533731-4',2,[150,45,469],[294,26,469]],
    ['kings2',2,[296,24,466],[356,48,457]],
    ['kings3',2,[362,55,462],[505,71,453],[396,487]],
    ['kings4',6,[273,102,439],[346,103,440,281,354],[296,344]],
    ['kings5',6,[346,102,439],[417,119,433,354,425],[382,409]],
    ['kings6',6,[421,119,433],[461,136,429]],
    ['kings7',2,[113,53,472],[143,49,472,125,155]]
  ]){
    const wall=frame(town,'Photo'+id,today)
    if(!wall)continue
    const {group:g,width:w,height:h}=wall
    panel(g,photo,0,w,-.04,h,[...a,...b],.065)
    box(g,lime,w/2,h-.055,.075,w+.055,.12,.25)
    box(g,stone,w/2,h*.398,.065,w+.035,.11,.22)
    if(!window)continue
    const [l,r]=window
    // Window behind the paired columns. Reuse clear glass from the
    // oblique angle rather than projecting the lamp across the upper floor.
    const glass=id==='kings3'
      ?panel(g,2,.1,w-.1,h*.487,h*.83,[408,139,257,476,150,263],.09)
      :panel(g,6,.1,w-.1,h*.487,h*.83,[l,166,274,r,167,274],.09)
    glass.name='Parade glazing'
    if(id==='kings4'){
      // Only the unobstructed right leaf is visible. Reflect it about the stile.
      panel(g,6,0,w/2,0,h*.30,[342,352,437,316,352,437],.095)
      panel(g,6,w/2,w,0,h*.30,[316,352,437,342,352,437],.095)
      box(g,lime,w/2,h*.15,.11,.055,h*.30,.075)
      panel(g,6,0,w,h*.30,h*.397,[l,309,350,r,309,350],.1)
    }
    for(const x of [.095,w-.095]){
      const post=new T.Mesh(new T.CylinderGeometry(.095,.116,h*.358,12),lime)
      post.position.set(x,h*.67,.17)
      g.add(post)
      box(g,lime,x,h*.455,.15,.27,.56,.29)
      box(g,stone,x,h*.49,.18,.29,.09,.32)
      box(g,lime,x,h*.849,.16,.273,.112,.30)
    }
  }
  const side=frame(town,'Photohighst54side',today)
  if(side){
    const {group:g,width:w}=side
    // The previous projection included the opposite pavement inside the
    // parapet. Keep this return distinct from the long High Street face.
    const y=6.68
    panel(g,4,0,w,0,2.61,[443,346,434,641,334,472],.105)
    panel(g,4,0,w,2.61,3.98,[443,282,346,649,245,334],.18)
    panel(g,4,0,w,3.98,y,[443,189,282,649,120,245],.11)
    box(g,charcoal,w/2,2.61,.135,w,.105,.24)
    box(g,stone,w-.17,1.31,.21,.31,2.62,.41)
    box(g,lime,w*.72,4.07,.14,w*.42,.11,.23)
    box(g,lime,w/2,y,.14,w,.15,.38)
    const gable=new T.BufferGeometry()
    const points=[[0,y,396,182],[w,y,673,75],[w*.65,9.44,559,4],[w*.21,8.48,458,66]]
    gable.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(([x,Y])=>[x,Y,.147]),3))
    gable.setAttribute('uv',new T.Float32BufferAttribute(points.flatMap(([, ,x,Y])=>[x/750,1-Y/500]),2))
    gable.setIndex([0,1,2,0,2,3])
    gable.computeVertexNormals()
    g.add(new T.Mesh(gable,g.children[0].material))
    for(let i=1;i<4;i++){
      const [x1,y1]=points[i],[x2,y2]=points[(i+1)%4]
      const cap=box(g,lime,(x1+x2)/2,(y1+y2)/2,.095,Math.hypot(x2-x1,y2-y1),.125,.36)
      cap.rotation.z=Math.atan2(y2-y1,x2-x1)
    }

    // The neighbouring Bank Street photograph also extended into the
    // gable. End the newer reverse angle at the actual corner instead.
    const bank=new T.Group()
    bank.position.set(14.908,.82,-26.706)
    bank.rotation.y=Math.atan2(-9.467,-2.072)
    const width=Math.hypot(9.467,2.072)
    bank.userData.grade=(side.group.position.y-.82)/width
    today.add(bank)
    panel(bank,4,0,width,-.24,3.65,[247,315,404,437,281,431],.26)
    panel(bank,4,0,width,3.65,7.03,[247,231,315,437,192,281],.26)
    box(bank,stone,width/2,7.04,.23,width,.17,.31)
    box(bank,lime,width/2,3.59,.245,width,.11,.24)
  }
  town.add(today)
  return today
}
