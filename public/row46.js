import * as T from 'three'
import {frame,slope,surveyPanels} from './survey-panels.js'

// Tilman2007, 23 May 2026. Coordinates refer to 900 × 600 previews.
// The party walls and the divisions between the shops don't coincide.
export function marketRow(town,render){
  const today=new T.Group()
  today.name='46–52 High Street'
  town.add(today)
  const repaired=surveyPanels('/repairs/',{market:[900,600]},render)
  const salon=surveyPanels('/photos/',{highst48:[973,467]},render)
  const panel=surveyPanels('/row46/',{46:[900,600],52:[900,600]},render)
  const renderWall=new T.MeshStandardMaterial({color:0xe5dfd1})
  const lead=new T.MeshStandardMaterial({color:0x57514b})
  const brick=new T.MeshStandardMaterial({color:0x935c47})
  function box(g,material,x,y,z,w,h,d){
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material)
    mesh.position.set(x,y,z)
    mesh.castShadow=mesh.receiveShadow=true
    g.add(mesh)
    return mesh
  }
  function roof(g,w,eaves,ridge,run,material){
    // The existing scan has separate stepped strips behind this elevation.
    // Meet it on the rear pitch and close the ends under the new ridge.
    box(g,material,w/2,eaves-.7,-.08,w,1.4,.24)
    box(g,lead,w/2,eaves,.07,w,.1,.28)
    slope(town,g,w,eaves+.05,ridge,-.08,run)
    slope(town,g,w,ridge,ridge-1.5,run,run+2.6)
    const shape=new T.Shape()
    shape.moveTo(0,eaves-1)
    shape.lineTo(run+2.6,eaves-1)
    shape.lineTo(run+2.6,ridge-1.5)
    shape.lineTo(run,ridge)
    shape.lineTo(0,eaves)
    shape.closePath()
    const side=new T.ExtrudeGeometry(shape,{depth:.06,bevelEnabled:false})
    for(const x of [0,w-.06]){
      const mesh=new T.Mesh(side,material)
      mesh.rotation.y=Math.PI/2
      mesh.position.x=x
      g.add(mesh)
    }
  }
  // The panorama on the adjacent building includes a second pizza logo.
  // The left edge of the May view covers that overlap up to the pier.
  const neighbour=frame(town,'Photostreet-35-399511378-3',today)
  if(neighbour){
    const {group:g,width:w,height:h}=neighbour
    panel(g,52,w*.884,w,-.04,h,[60,113,532,122,111,534],.06)
  }
  for(const [id,centre,window] of [
    ['36-399511381-3',.29,[190,104,178,261,108,181]],
    ['37-399511389-0',.1,[449,146,193,501,148,194]],
    ['37-399511379-0',.21,[662,151,205,724,154,206]]
  ]){
    const wall=frame(town,'Photostreet-'+id,today)
    if(!wall)continue
    const {group:g,width:w}=wall
    const eaves=7.68-g.position.y
    // Follow the pavement at the threshold and level the roof across
    // all three meshes. Match the sign edges at each photographic join.
    const strip=(photo,l,r,coords)=>(photo==='market'?repaired:panel)(g,photo,w*l,w*r,-.05,eaves,coords,.085)
    if(id.startsWith('36')){
      strip(52,0,.70,[128,196,534,374,203,535])
      strip('market',.70,.75,[374,203,535,391,203,535])
      strip(52,.75,.82,[391,203,535,416,204,535])
      strip(52,.82,1,[416,204,535,478,206,536])
    }else if(id.startsWith('37-399511389')){
      strip(52,0,.35,[478,206,536,543,209,537])
      strip('market',.35,.73,[543,209,537,614,213,538])
      // The lettering behind the road sign is legible from another angle.
      salon(g,'highst48',0,w*.73,eaves*.342,eaves*.513,[504,215,296,680,215,296],.155)
      // Use photographed glazing in place of an invented door notice.
      salon(g,'highst48',w*.505,w*.68,eaves*.059,eaves*.328,[595,302,427,656,302,427],.156)
      strip(52,.73,1,[614,213,538,664,215,538])
    }else{
      // The second angle sees behind the lamp and flag at Chocolate Box.
      strip(52,0,.34,[664,215,538,717,217,538])
      strip(46,.34,1,[84,175,558,212,197,552])
    }
    roof(g,w,eaves,eaves+3.37,3.12,renderWall)
    if(id.startsWith('36')){
      box(g,brick,w*.5,eaves+3.4,-3.14,.82,.95,.58)
      box(g,lead,w*.5,eaves+3.9,-3.14,.9,.08,.65)
      const pot=new T.Mesh(new T.CylinderGeometry(.13,.15,.46,12),renderWall)
      pot.position.set(w*.52,eaves+4.15,-3.14)
      g.add(pot)
    }
    const x=w*centre,span=id.startsWith('36')?1.7:1.32
    const height=span>1.5?1.72:1.22
    box(g,renderWall,x,eaves+.46+height/2,-1.39,span,height,1.93)
    box(g,lead,x,eaves+.46+height,-1.39,span+.16,.09,2.12)
    const base=eaves+.56
    panel(g,52,x-span/2,x+span/2,base,base+height-.12,window,-.41)
  }
  const restaurant=frame(town,'Photostreet-38-399511377-0',today)
  if(restaurant){
    const {group:g,width}=restaurant
    // The rest of this mesh belongs to the white building next door.
    const w=width*.69,eaves=9.57
    panel(g,46,0,w,-.05,3.64,[216,368,552,707,396,547],.085)
    panel(g,46,0,w,3.64,eaves,[216,90,368,700,193,396],.085)
    box(g,lead,w/2,3.65,.08,w,.065,.2)
    roof(g,w,eaves,eaves+1.61,2.56,brick)
  }
  return today
}
