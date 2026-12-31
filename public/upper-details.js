import * as T from 'three'
import {frame,surveyPanels} from './survey-panels.js'

// These earlier licensed views fill architectural gaps only. Crop above
// the old signs and keep newer shop-level photographs on the same wall.
export function upperDetails(town,render){
  const today=new T.Group()
  today.name='High Street architectural references'
  const photo=surveyPanels('/photos/',{madeleine:[589,550],woolworths:[1024,755],natwest:[672,634]},render)
  function wall(id,build){
    const f=frame(town,'Photostreet-'+id,today)
    if(f)build(f.group,f.width,f.height)
  }
  const chalk=new T.MeshStandardMaterial({color:0xe4dfd3})
  const lead=new T.MeshStandardMaterial({color:0x534f4b})
  function block(g,m,x,y,z,w,h,d){
    const part=new T.Mesh(new T.BoxGeometry(w,h,d),m)
    part.position.set(x,y,z)
    g.add(part)
    return part
  }
  function dormer(g,x,y,width,depth){
    const bottom=y+.32,top=bottom+.95
    block(g,chalk,x,y+.72,-depth-1,width,1.35,2)
    block(g,lead,x,top+.12,-depth-1,width+.15,.11,2.19)
    block(g,lead,x,bottom-.05,-depth,width+.04,.08,.17)
    const pane=new T.MeshStandardMaterial({color:0x435361})
    block(g,pane,x,bottom+.475,-depth+.01,width-.21,.95,.055)
    block(g,chalk,x,bottom+.475,-depth+.05,.045,.96,.055)
    block(g,chalk,x,bottom+.475,-depth+.05,width-.20,.048,.055)
  }
  // Three dormers on the long slope beside the corner gable at 54.
  // The exported pitch rises 0.93–1.16 m at the 0.67 m setback.
  const corner=frame(town,'Photostreet-35-399511378-3',today)
  if(corner){
    const {group:g,width:w,height:h}=corner
    for(const f of [.14,.45,.76])dormer(g,f*w,h+.93,1.34,.67)
    block(g,chalk,w/2,h,.11,w,.13,.33)
    block(g,lead,w/2,h-.14,.13,w,.065,.26)
  }
  const hotel=frame(town,'Photostreet-49-444573122-1',today)
  if(hotel){
    const {group:g,width:w,height:h}=hotel
    const brick=new T.MeshStandardMaterial({color:0x8c5041})
    block(g,brick,w/2,h-.18,-.25,w,.64,.51)
    block(g,lead,w/2,h+.16,-.22,w,.08,.62)
    block(g,brick,w*.69,h+.61,-2.25,.79,1.35,.63)
    block(g,lead,w*.69,h+1.31,-2.25,.89,.09,.74)
    for(const dx of [-.20,.20]){
      const pot=new T.Mesh(new T.CylinderGeometry(.09,.12,.42,12),brick)
      pot.position.set(w*.69+dx,h+1.55,-2.25)
      g.add(pot)
    }
  }
  // 74–76. The shop sign is below the fluted apron. Keep the stepped
  // window heads and the two narrow lights at either end of the row.
  wall('22-857781600-1',(g,w,h)=>{
    photo(g,'madeleine',0,w,h*.364,h,[33,3,284,568,4,281],.082)
    block(g,chalk,w/2,h*.55,.135,w,.105,.29)
    for(const x of [.195,.397,.598,.801]){
      block(g,chalk,w*x,h*.708,.118,.10,h*.40,.21)
    }
  })
  // 82–86. Retain the existing B&M below the brick grille. No part
  // of the former shop's fascia or lower entrance is reused.
  wall('16-380936907-6',(g,w,h)=>{
    photo(g,'woolworths',0,w,h*.381,h,[3,2,469,1020,1,467],.078)
    for(const x of [.19,.805])block(g,chalk,w*x,h*.676,.11,.14,h*.45,.20)
    block(g,lead,w*.499,h*.452,.105,w*.624,.096,.23)
  })
  // 18–20. The four tall bank windows are visible in the 2025 view.
  // This is the brick return, separate from the white ATM frontage.
  wall('45-474390621-1',(g,w,h)=>{
    dormer(g,.445*w,h+.78,1.55,.64)
    photo(g,'natwest',0,w,0,h*.64,[24,228,632,657,234,632,1,634],.085)
    // Repeat the clear sash pair on the same storey behind the canopy.
    for(const x of [0,.48]){
      photo(g,'natwest',x*w,(x+.48)*w,h*.64,h,[44,17,228,348,23,231,34,338],.085)
    }
    photo(g,'natwest',w*.96,w,h*.64,h,[322,22,230,346,23,231],.085)
    for(const x of [.16,.38,.605,.82]){
      block(g,chalk,w*x,h*.184,.132,w*.153,.10,.22)
    }
  })
  // The Cake Box dormer is visible in the July 2025 street photograph.
  // Seat its cheeks into the existing roof without extending the footprint.
  wall('47-1342069045-0',(g,w,h)=>{
    const x=w*.435
    h+=.22
    dormer(g,x,h,1.29,.39)
    for(const sign of [-1,1]){
      block(g,lead,x+sign*.334,h+1.57,-1.37,.92,.09,2.14).rotation.z=-sign*.54
    }
    const outline=new T.Shape()
    outline.moveTo(-.64,0)
    outline.lineTo(.64,0)
    outline.lineTo(0,.39)
    outline.closePath()
    const pediment=new T.ExtrudeGeometry(outline,{depth:2,bevelEnabled:false})
    const hood=new T.Mesh(pediment,chalk)
    hood.position.set(x,h+1.35,-2.365)
    g.add(hood)
  })
  // The branch locator confirms the new trading name, not the exact
  // installed sign. Keep the separate Post Office and the shared entry.
  wall('25-857781601-1',(g,w,h)=>{
    const label=`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="180" viewBox="0 0 1024 180">
      <rect width="1024" height="180" fill="#143568"/>
      <text x="512" y="137" text-anchor="middle" font-size="139" font-family="Georgia,serif" fill="white">TGJones</text>
    </svg>`
    const map=new T.TextureLoader().load('data:image/svg+xml,'+encodeURIComponent(label),()=>render())
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=8
    const sign=new T.Mesh(new T.PlaneGeometry(w*.564,h*.16),new T.MeshBasicMaterial({map}))
    sign.position.set(w*.282,h*.562,.235)
    g.add(sign)
    block(g,lead,w*.282,h*.562,.11,w*.564,h*.16,.236)
  })
  town.add(today)
  return today
}
