import * as T from 'three'
import {surveyPanels} from './survey-panels.js'

// May 2026 photographs by Tilman2007. Preserve the survey's four separate
// wall angles and levels. The first photo spans three businesses.
export function northFronts(town,render){
  const today=new T.Group()
  today.name='98–104 High Street'
  town.add(today)
  const street='1300084_0002',phone='1362833_0001'
  const panel=surveyPanels('/row98/',{[street]:[960,640],[phone]:[960,709]},render)
  const dormers={
    '05-1348962188-3':[[.26,[91,235,279,124,227,270]],[.79,[210,205,250,254,192,241]]],
    '05-1348962189-0':[[.51,[346,178,220,389,168,214]]],
    '07-1348962190-0':[[.33,[581,129,177,641,116,165]],[.78,[741,101,152,809,89,141]]]
  }
  const lime=new T.MeshStandardMaterial({color:0xe9dcc9})
  const tile=new T.MeshStandardMaterial({color:0x735446})
  for(const [name,id,box,fascia,bays] of [
    ['05-1348962188-3',street,[30,304,534,258,260,547],[394,385],[[.13,.46],[.67,.95]]],
    ['05-1348962189-0',street,[258,260,547,472,222,563],[385,373],[[.25,.72]]],
    ['07-1348962190-0',street,[472,222,563,875,162,584],[373,341],[[.56,.91]]],
    ['08-1348962191-0',phone,[132,135,673,730,103,687],[495,488],[[.15,.42],[.63,.90]]]
  ]){
    const wall=town.getObjectByName('Photostreet-'+name)
    if(!wall)continue
    const {position,uv}=wall.geometry.attributes
    const start=new T.Vector3(),end=new T.Vector3()
    let top=-Infinity,base=Infinity
    for(let i=0;i<position.count;i++){
      if(uv.getX(i)<.003)start.fromBufferAttribute(position,i)
      if(uv.getX(i)>.997)end.fromBufferAttribute(position,i)
      top=Math.max(top,position.getY(i))
      base=Math.min(base,position.getY(i))
    }
    const dx=end.x-start.x,dz=end.z-start.z,w=Math.hypot(dx,dz)
    const group=new T.Group()
    group.name='Survey-'+name
    group.position.set(start.x,0,start.z)
    group.rotation.y=Math.atan2(-dz,dx)
    group.userData.extent=[w,top-base,base]
    today.add(group)
    const [x,y,Y,X,t,Tb]=box
    const [signLeft,signRight]=fascia
    const split=base+(id===phone?2.68:3.62)
    panel(group,id,0,w,base-.04,split,[x,signLeft,Y,X,signRight,Tb],.06)
    panel(group,id,0,w,split,top,[x,y,signLeft,X,t,signRight],.045,24)
    // Fold the upper wall around the projecting window cheeks. The
    // original panorama stays in place until its replacement loads.
    const upper=group.children[1].geometry
    const pos=upper.attributes.position
    for(let i=0;i<pos.count;i++){
      const u=pos.getX(i)/w
      const v=(pos.getY(i)-split)/(top-split)
      const fraction=T.MathUtils.clamp(Math.min(v-.045,(id===phone?.59:.927)-v)*22,0,1)
      for(const [l,r] of bays)if(l<u&&u<r){
        pos.setZ(i,.045+fraction*Math.min(.28,(u-l)*w,(r-u)*w))
      }
    }
    upper.computeVertexNormals()
    for(const [fraction,window] of dormers[name]||[]){
      const dormer=new T.Group()
      const slim=w<5
      const span=slim?1.13:1.38
      dormer.position.set(w*fraction,top+(slim?.79:.48),slim?-.61:-.84)
      dormer.rotation.copy(group.rotation)
      dormer.position.applyEuler(group.rotation).add(group.position)
      town.add(dormer)
      const cheeks=new T.Mesh(new T.BoxGeometry(span,1.3,1.74),lime)
      cheeks.position.set(0,.39,-.87)
      dormer.add(cheeks)
      panel(dormer,street,-span/2,span/2,.02,1.04,window,.012)
      const hood=new T.Mesh(new T.CylinderGeometry(.08,1,.49,4),tile)
      hood.geometry.rotateY(Math.PI/4)
      hood.scale.set((span+.23)/Math.SQRT2,1,1.43)
      hood.position.set(0,1.28,-.86)
      dormer.add(hood)
    }
  }
  return today
}
