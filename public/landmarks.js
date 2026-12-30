import * as T from 'three'
import {frame} from './survey-panels.js'

// Coordinates on the existing street textures, normalised to a 525 × 475
// drawing. Keep the original GLB walls behind the joinery and use their
// loaded textures. Projections are estimates, in metres.
export function frontageTools(town,name){
  const today=new T.Group()
  today.name=name
  const wall=id=>town.getObjectByName((id.startsWith('highst')?'Photo':'Photostreet-')+id)
  function build(id,draw,datum){
    const source=wall(id)
    if(!source)return
    const {group:g,width,height}=frame(town,source.name,today)
    const sx=width/525,sy=datum?.sy??height/475
    const top=datum?.top??g.position.y+height
    const level=y=>y>=475?0:top-g.position.y-y*sy
    const batches=new Map(),trim=[]
    function patch(l,t,r,b,z,L=l,T=t,R=r,B=b,from=source,shade=1,skew=0){
      if(!batches.has(from))batches.set(from,{xyz:[],uv:[],colors:[]})
      const {xyz,uv,colors}=batches.get(from)
      for(const [x,y,u,v] of [[l,t,L,T],[l,b,L,B],[r,t,R,T+skew],[r,t,R,T+skew],[l,b,L,B],[r,b,R,B+skew]]){
        // Only the threshold follows the paving. The lintel stays level.
        const grade=y>=475?x*sx*g.userData.grade:0
        xyz.push(x*sx,level(y)+grade,z)
        colors.push(...(typeof shade==='number'?[shade,shade,shade]:shade(y)))
        uv.push(.002+.996*u/525,.002+.996*v/475)
      }
    }
    const bar=(x,y,z,w,h,d,color,angle=0)=>trim.push([x*sx,level(y),z,w*sx,h*sy,d,color,angle])
    draw(patch,bar,sx,sy,g)
    for(const [from,{xyz,uv,colors}] of batches){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geo.computeVertexNormals()
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      const material=from.material.clone()
      material.vertexColors=true
      g.add(new T.Mesh(geo,material))
    }
    const parts=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),trim.length)
    const dummy=new T.Object3D()
    trim.forEach(([x,y,z,w,h,d,c,a],i)=>{
      dummy.position.set(x,y,z)
      dummy.scale.set(w,h,d)
      dummy.rotation.z=a
      dummy.updateMatrix()
      parts.setMatrixAt(i,dummy.matrix)
      parts.setColorAt(i,new T.Color(c))
    })
    g.add(parts)
    return {top,sy}
  }

  town.add(today)
  return {today,wall,build}
}

export function landmarks(town){
  const {today,wall,build}=frontageTools(town,'High Street landmarks')
  // One six-light elevation across the two halves. The right-hand market
  // awning hides the underside, so repeat the visible left canopy panels.
  const left='40-356000205-3',right='39-356000205-3'
  if(wall(right))build(left,(patch,bar)=>{
    const blue=0x26344e,stone=0xc0b7a6
    const other=wall(right)
    bar(525,230,.09,1050,460,.30,0x81685a)
    patch(0,0,525,308,.25)
    patch(525,0,1050,308,.25,0,0,525,308,other)
    patch(525,133,765,280,.27,0,136,240,268,other)
    patch(765,135,1050,314,.27,253,138,26,271,undefined,.91)
    // Six individual window reveals between the two brick wings.
    for(let i=0;i<6;i++){
      const l=330+i*70
      patch(l,130,l+70,268,.29,328,130,398,252)
      bar(l-1,199,.26,10,139,.19,stone)
    }
    bar(750,199,.26,10,139,.19,stone)
    bar(525,72,.21,1050,14,.39,stone)
    bar(525,129,.22,1050,5,.26,0x867e71)
    patch(0,302,265,475,.26,1,302,266,471)
    patch(265,331,525,475,.26,268,351,525,471)
    patch(525,331,1050,475,.26,0,371,525,472,other)
    // Continue the painted rays through the foreground market trader.
    patch(525,379,671,475,.27,389,386,277,471)
    for(const x of [132,919]){
      bar(x,328,.23,264,38,.31,blue)
      patch(x-132,313,x+132,343,.39,6,317,255,344)
    }
    bar(525,304,.73,524,77,1.42,0x9a9da0)
    for(let i=0;i<8;i++){
      const x=264+i*65.25
      patch(x,267,x+65.25,341,1.45,335,256,391,322)
      bar(x,304,1.45,2,74,.055,0x737c86)
    }
    for(const y of [265,342])bar(525,y,.76,530,5,1.51,blue)
  })

  // The atrium shares panorama 11 with Nationwide. The turn onto the
  // Metro Bank side is a separate angled wall and keeps its own glazing.
  build('11-r13378414-19',(patch,bar,sx,sy)=>{
    const metal=0xa4a6a2,stone=0xd3cfc2
    bar(262.5,230,.09,525,460,.30,0x958678)
    patch(0,0,525,475,.245)
    // Restore the bank's gutter and right sash behind the street lamp.
    patch(282,0,310,274,.25,211,0,239,274)
    patch(244,0,286,68,.26,152,0,194,68)
    patch(244,108,286,212,.255,152,108,194,212)
    patch(0,356,58,475,.26,50,354,61,469)
    // Recessed cash machine. The original lower half is hidden by a passer-by.
    bar(27,387,.265,39,58,.07,0x77797c)
    bar(27,382,.303,34,44,.035,0x172032)
    bar(27,379,.323,21,18,.02,0x40576b)
    bar(27,396,.324,20,2,.022,0x919498)
    patch(104,345,143,475,.26,143,345,182,470)
    patch(212,345,308,475,.26,143,345,198,470)
    patch(150,442,307,475,.265,144,418,198,439)
    patch(311,345,333,475,.26,314,185,326,270)
    bar(149,300,.21,293,52,.27,0x18274d)
    patch(3,276,294,324,.35,11,276,291,322)
    for(const x of [82,174,267]){
      bar(x,203,.23,36,4,.21,0xbeb8a6)
      bar(x,161,.25,31,1.5,.045,metal)
    }
    for(const x of [60,104,148,193,237,280])bar(x,396,.22,3,141,.135,0x282e32)
    // Two fixed sidelights, open central leaves and full-height steelwork.
    patch(323,348,493,475,.27,336,350,485,468)
    patch(437,349,489,475,.28,378,351,338,469)
    patch(493,346,525,475,.27,313,175,326,270)
    for(const x of [309,333,493]){
      bar(x,237,.21,8,475,.3,stone)
    }
    for(const x of [354,387,420,453,486])bar(x,167,.27,1.6,334,.085,metal)
    for(const y of [67,141,214,285]){
      bar(412,y,.32,153,2,.13,metal)
      for(let i=0;i<4;i++){
        const run=38*sx,rise=12*sy
        bar(355+i*38,y-6,.34,Math.hypot(run,rise)/sx,1.3,.04,metal,(i%2?1:-1)*Math.atan2(rise,run))
      }
    }
    for(const x of [337,380,438,486])bar(x,411,.27,4,127,.12,stone)
    bar(413,340,.29,164,21,.25,stone)
    patch(331,332,495,348,.42,333,333,489,347)
  })

  // Keep the bank sign continuous across the two collinear panels. The
  // projecting logo on the stone return faces along the street.
  const steel=0xb4b6ba
  build('06-r13378414-17',(patch,bar)=>{
    bar(262.5,261,.23,525,72,.19,0x123e98)
    patch(0,227,525,294,.33,0,227,525,294)
    for(const x of [113,407]){
      bar(x,383,.13,7,182,.14,steel)
      bar(x,393,.21,2,25,.055,0xdcdeda)
    }
  })
  build('09-r13378414-17',(patch,bar)=>{
    bar(133,261,.23,266,72,.19,0x123e98)
    patch(0,227,266,294,.33)
    patch(98,347,222,475,.24,243,348,211,469)
    bar(265,297,.145,7,355,.18,steel)
    bar(313,289,.125,35,372,.22,0xd7d2c8)
  })
  build('09-r13378414-18',(patch,bar)=>{
    bar(480,239,.23,90,76,.19,0x123e98)
    patch(435,202,525,276,.33)
    bar(302,218,.32,53,53,.61,steel)
    patch(275,191,329,245,.635,295,190,346,245)
    for(const y of [98,193,280])bar(78,y,.136,152,3,.1,steel)
  })

  // Retain the separate door on the right. The tree is already present
  // in 3D. Estimate the hidden upper lights from the exposed glazing bars.
  const opposite=wall('44-444769366-1'),neighbour=wall('45-474390621-1')
  if(opposite&&neighbour)build('44-546433834-0',(patch,bar)=>{
    const dark=0x343737,white=0xe2dfd6
    bar(262.5,230,.09,525,460,.30,0x958678)
    patch(0,0,525,475,.245)
    bar(199,131,.25,398,262,.035,dark)
    // The adjacent brick bay continues above the burgundy door. Repeat
    // the sash pattern from the same brick frontage on the NatWest side.
    for(const y of [0,125])patch(398,y,525,y+125,.26,39,215,144,356,neighbour)
    patch(398,250,525,295,.26,469,253,524,293)
    // Use a subdued reflection of the opposite upper floors, continuous
    // across the individual panes. No second tree painted onto the glass.
    const reflection=y=>{
      const strength=.09+.14*y/260
      return [strength*.74,strength*.95,strength*1.14]
    }
    for(const top of [18,147]){
      for(let i=0;i<6;i++){
        const x=10+i*64
        const u=519-i*85
        patch(x,top,x+64,top+104,.275,u,top*.91,u-84,(top+104)*.91,opposite,reflection)
        bar(x,top+52,.275,3,107,.11,white)
      }
      bar(394,top+52,.275,3,107,.11,white)
      for(const y of [top,top+104])bar(202,y,.275,387,4,.13,white)
    }
    bar(200,290,.245,397,60,.24,dark)
    patch(2,262,398,310,.37,4,266,336,303)
    bar(200,310,.374,396,16,.01,dark)
    patch(337,318,400,475,.27,329,318,268,471)
    for(const x of [6,99,166,218,270,333,397])bar(x,395,.256,4,154,.14,dark)
    for(const y of [122,247])bar(465,y,.243,89,4,.16,0xbeb3a1)
    bar(406,237,.19,10,474,.22,0x8f7561)
  })
  return today
}
