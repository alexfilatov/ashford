import * as T from 'three'
import {sharedWall,coffeeStart} from './high-street-bays.js'
import {frame,surveyPanels} from './survey-panels.js'

// One OSM wall, three canted bays, two doorcases (Historic England 1184508).
// Do not use the obscured panorama as a texture for the projected bays.
// May 2026 covers the left shop and two upstairs sashes. The October 2023
// oblique view supplies the dark glazing only, without the obsolete signs.
export function highStreet89(town,render){
  const today=new T.Group()
  const wall=frame(town,sharedWall,today)
  if(!wall)return
  const {group:g,width:w,height:h}=wall
  today.name='89–91 High Street'
  town.add(today)
  const recent=surveyPanels('/row83/',{870001:[750,500]},render)
  const historic=surveyPanels('/photos/',{highst91:[530,329]},render)
  const wordmark=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 140" width="1200" height="140">
  <g font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="112" letter-spacing="6" text-anchor="middle" stroke-width="3">
    <text x="604" y="116" stroke="#796f62" fill="#796f62">STARBUCKS</text>
    <text x="600" y="110" stroke="#302d27" fill="#302d27">STARBUCKS</text>
  </g>
</svg>`
  const lettering=new T.TextureLoader().load("data:image/svg+xml,"+encodeURIComponent(wordmark),()=>render())
  lettering.colorSpace=T.SRGBColorSpace
  lettering.anisotropy=8
  const letters=new T.MeshBasicMaterial({map:lettering,transparent:true})
  const base=h*.381
  const cream=0xfffaf0,stone=0xbfb7aa,black=0x242225,glass=0x211e1e
  const blocks=[]
  function trim(color,x,y,z,width,height,depth,angle=0,yaw=0){
    blocks.push([color,x,y+g.userData.grade*x,z,width,height,depth,angle,yaw])
  }
  // Repeat one clear sash pair vertically across the eight positions.
  // Use plain render between storeys so the diagonal wire is not repeated.
  for(let i=0;i<8;i++){
    const l=i*w/8,r=(i+1)*w/8
    const band=base+(h-base)*.58,sill=base+(h-base)*.44
    recent(g,870001,l,r,band,h,[585,3,112,677,3,112])
    recent(g,870001,l,r,sill,band,[600,138,144,615,138,144])
    recent(g,870001,l,r,base,sill,[585,149,264,677,149,264])
  }
  trim(cream,w/2,h-.04,.09,w,.10,.23)
  trim(stone,w/2,h-.14,.075,w,.07,.17)
  trim(cream,w/2,base+(h-base)*.58,.072,w,.18,.14)
  trim(cream,w/2,base,.08,w,.09,.12)
  trim(cream,w/2,base/2,.025,w,base,.045)
  trim(black,w/2,.19,.052,w,.38,.04)

  function project(mesh,l,r){
    const p=mesh.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i)
      p.setZ(i,.08+.39*Math.max(0,Math.min(1,(x-l)/.82,(r-x)/.82)))
    }
    mesh.geometry.computeVertexNormals()
  }
  const stop=w*.24
  project(recent(g,870001,0,stop,0,base,[486,267,441,682,266,438]),0,stop)
  for(const [left,right] of [[coffeeStart,.646],[.765,1]]){
    const l=w*left,r=w*right,mid=(l+r)/2
    // Split the centre in two to avoid stretching two panes across four.
    // Keep the pavement furniture and old signs out of the projection.
    const top=base-.8
    for(const [a,b,cols] of [[l,l+.82,2],[l+.82,r-.82,4],[r-.82,r,2]]){
      const z=x=>.08+.39*Math.max(0,Math.min(1,(x-l)/.82,(r-x)/.82))
      const angle=-Math.atan2(z(b)-z(a),b-a)
      const length=Math.hypot(b-a,z(b)-z(a))
      for(let col=0;col<cols;col+=2){
        const x=a+(b-a)*col/cols
        const pane=historic(g,'highst91',x,x+2*(b-a)/cols,.42,top,[233,231,301,283,230,301])
        project(pane,l,r)
      }
      for(let i=0;i<=cols;i++){
        const x=a+(b-a)*i/cols
        trim(cream,x,(top+.42)/2,z(x)+.015,(i===0||i===cols) ? .09 : .034,top-.42,.065)
      }
      for(let i=1;i<=3;i++){
        const x=(a+b)/2
        trim(cream,x,.42+(top-.42)*i/4,z(x)+.019,length,i===2 ? .06 : .034,.045,0,angle)
      }
    }
    // Raised individual letters on the render, above the cornice.
    const sign=new T.Mesh(new T.PlaneGeometry(3.04,.355),letters)
    sign.position.set(mid,base-.215+g.userData.grade*mid,.085)
    g.add(sign)
    trim(black,mid,.205,.245,r-l-.11,.41,.46)
    trim(cream,mid,.435,.26,r-l-.09,.09,.48)
    for(const x of [l+.82,r-.82])trim(cream,x,1.73,.47,.10,2.6,.085)
    trim(stone,mid,top+.08,.26,r-l,.17,.47)
    trim(cream,mid,top+.21,.27,r-l,.11,.54)
    for(let x=l+.09;x<r-.06;x+=.15)trim(cream,x,top+.083,.5,.065,.125,.10)
  }

  // The left door sits between shops. The entrance to the café is
  // between its two display windows. Recesses and trim depths estimated.
  for(const [l,r,cafe] of [[stop,w*coffeeStart,false],[w*.646,w*.765,true]]){
    const x=(l+r)/2,d=r-l
    trim(stone,x,1.51,.084,d,3,.11)
    trim(glass,x,1.52,.15,1.27,2.87,.04)
    if(!cafe){
      trim(cream,x,1.28,.18,1.23,2.21,.05)
      for(const side of [-1,1])for(const y of [.62,1.39,2.06]){
        trim(stone,x+side*.29,y,.21,.48,.55,.03)
        trim(cream,x+side*.29,y,.232,.41,.48,.025)
      }
    }else{
      trim(0x493123,x-.47,1.25,.18,.24,2.26,.055)
      trim(0x927646,x-.38,1.19,.215,.03,.35,.03)
    }
    for(const side of [-1,1]){
      trim(cream,x+side*.72,1.54,.193,.21,2.94,.23)
      trim(cream,x+side*.72,2.93,.21,.3,.14,.30)
      trim(black,x+side*.72,.24,.21,.24,.48,.25)
      if(cafe)trim(stone,x+side*.31,2.67,.21,.025,.52,.04)
      trim(cream,x+side*.48,3.31,.24,1.12,.105,.34,-side*.43)
    }
    if(!cafe)for(let i=0;i<=16;i++){
      const a=i*Math.PI/16
      trim(cream,x+.61*Math.cos(a),2.39+.60*Math.sin(a),.21,.13,.08,.1,a+Math.PI/2)
    }
    trim(cream,x,2.39,.22,1.27,.09,.13)
    trim(stone,x,3.015,.22,d,.10,.35)
    trim(cream,x,3.07,.23,d,.12,.37)
    trim(stone,x,3.17,.095,1.31,.11,.09)
    trim(cream,x,3.15,.15,1.35,.045,.10)
    for(let i=0;i<3;i++)trim(stone,x,.035+i*.07,.39-i*.09,1.29,.07,.23)
  }
  // Keep the mouldings in a single draw call.
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),blocks.length)
  const part=new T.Object3D()
  blocks.forEach(([color,x,y,z,a,b,c,angle,yaw=0],i)=>{
    part.position.set(x,y,z)
    part.rotation.set(0,yaw,angle)
    part.scale.set(a,b,c)
    part.updateMatrix()
    mesh.setMatrixAt(i,part.matrix)
    mesh.setColorAt(i,new T.Color(color))
  })
  g.add(mesh)
  return today
}
