import * as T from 'three'
import {frame,surveyPanels,slope} from './survey-panels.js'

// Street elevations photographed by Tilman2007 on 23 May 2026.
// Pixel coordinates use previews with a long edge of 480 px.
export function churchRow(town,render){
  const today=new T.Group()
  today.name='Churchyard and High Street survey'
  town.add(today)
  const sizes={}
  for(const id of [16,18,32,33,57,61,63,69,71,75,76])
    sizes[id]=[69,75,76].includes(id)?[480,320]:[320,480]
  const repairs=surveyPanels('/repairs/',{diner:[1,1],wallis:[320,480],nails:[1024,1536]},render)
  const photo=surveyPanels('/church-row/',sizes,render)
  const plaster=new T.MeshStandardMaterial({color:0xe0dcd1})
  const dark=new T.MeshStandardMaterial({color:0x423934})
  function box(g,mat,x,y,z,w,h,d){
    const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat)
    m.position.set(x,y,z)
    m.castShadow=m.receiveShadow=true
    g.add(m)
    return m
  }
  function bay(mesh,l,r,depth){
    const p=mesh.geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i)
      p.setZ(i,p.getZ(i)+Math.max(0,Math.min(depth,x-l,r-x)))
    }
    mesh.geometry.computeVertexNormals()
  }
  function wall(id,build){
    const f=frame(town,'Photostreet-'+id,today)
    if(f)build(f.group,f.width,f.height)
  }
  // Beyond the end of the panorama the original mesh is generic brick.
  // Anchor to edge 0 of 1496411217, using its stepped ground levels.
  if(town.getObjectByName('Walls')){
    const g=new T.Group()
    g.name='57–65 High Street'
    g.userData.extent=[23.94,9.42]
    g.position.set(1.9,0,22.72)
    g.rotation.y=Math.atan2(5.184,-23.359)
    today.add(g)
    photo(g,57,0,1.35,-.08,2.56,[79,295,446,157,295,445],.17)
    photo(g,57,1.35,5.88,-.08,2.56,[158,294,446,230,317,403],.17)
    photo(g,57,5.88,7.97,-.08,2.56,[230,317,403,253,325,391],.17)
    photo(g,57,0,7.97,2.56,4.79,[129,110,252,253,241,305],.17)
    photo(g,61,7.97,10.75,.03,2.72,[106,279,467,206,294,424],.18)
    photo(g,61,7.97,10.75,2.72,5.06,[106,130,279,206,201,294],.18)
    // Historic England 1362832 groups 61 and 61A. Keep the recessed
    // right door and bow the glazing only, with a shared fascia above.
    const bow=photo(g,61,10.75,15.95,.11,3.11,[207,281,424,273,290,397],.2,12)
    const points=bow.geometry.attributes.position
    for(let i=0;i<points.count;i++){
      const u=(points.getX(i)-10.75)/3.8
      if(u>0&&u<1&&points.getY(i)<2.52)points.setZ(i,.2+.39*Math.sin(Math.PI*u))
    }
    bow.geometry.computeVertexNormals()
    box(g,dark,12.65,2.55,.34,3.86,.105,.66)
    box(g,plaster,14.6,1.35,.18,.12,2.47,.34)
    photo(g,61,10.75,15.95,3.11,8.83,[198,27,281,266,112,290],.2)
    box(g,plaster,13.35,8.88,.08,5.22,.12,.36)
    // Projecting timber upper floor, with the gable cut to its silhouette.
    const l=15.95,r=19.93
    bay(photo(g,63,l,r,.21,3.35,[63,286,443,184,308,400],.17),l+.81,r-.15,.23)
    box(g,dark,(l+r)/2,3.37,.34,r-l,.15,.68)
    photo(g,63,l,r,3.44,5.96,[75,173,252,198,232,287],.67)
    const triangle=new T.BufferGeometry()
    triangle.setAttribute('position',new T.Float32BufferAttribute([l,5.96,.67,r,5.96,.67,(l+r)/2,9.42,.67],3))
    triangle.setAttribute('uv',new T.Float32BufferAttribute([79/320,1-173/480,201/320,1-231/480,166/320,1-16/480],2))
    triangle.computeVertexNormals()
    const timber=photo(g,63,l,r,5.95,7.86,[86,179,222,184,226,262],.16)
    g.add(new T.Mesh(triangle,timber.material))
    for(const x of [l,r]){
      const edge=new T.Group()
      edge.position.set(x,5.96,.69)
      edge.rotation.z=x===l?Math.PI/3:2*Math.PI/3
      box(edge,dark,2,0,-1.66,4.1,.12,3.4)
      g.add(edge)
    }
    photo(g,63,r,23.94,.25,7.99,[198,133,394,242,186,385],.2)
  }
  wall('30-1496411217-15',(g,w,h)=>{
    const mid=w*.47
    photo(g,69,0,mid,-.04,3.45,[6,204,285,139,204,283],.09)
    bay(photo(g,69,0,mid,3.45,h,[6,95,204,139,94,204],.1),1,mid-1,.29)
    photo(g,69,mid,w,-.04,3.45,[145,191,282,321,189,277],.09)
    photo(g,69,mid,w,3.45,h,[144,134,191,319,133,189],.09)
    box(g,dark,(mid+w)/2,h,.07,w-mid,.12,.28)
  })
  wall('28-1496411217-15',(g,w,h)=>{
    const end=w*.48
    photo(g,69,0,end,-.04,3.63,[324,190,277,477,187,276],.1)
    bay(photo(g,69,0,end,3.63,h,[321,53,190,478,51,187],.1),1,end-1,.33)
    photo(g,71,end,w,-.04,3.63,[205,289,417,248,300,404],.1)
    photo(g,71,end,w,3.63,h,[198,100,289,251,167,300],.1)
  })
  wall('26-1496411217-15',(g,w,h)=>{
    const split=w*.48,gate=w*.87
    // The return view supplies the start of the Your Move sign.
    photo(g,71,0,split*.57,-.04,3.55,[250,310,402,265,316,399],.09)
    photo(g,75,split*.57,split,-.04,3.55,[23,152,312,142,172,310],.09)
    photo(g,75,0,split,3.55,h,[1,2,148,142,48,172],.09)
    bay(photo(g,75,split,gate,-.04,3.55,[145,213,309,299,222,296],.1),split+.2,gate-.1,.25)
    photo(g,76,gate,w,-.04,3.55,[160,111,301,310,126,285],.1)
    photo(g,75,split,w,3.55,7.17,[145,112,213,342,164,227],.1)
    photo(g,75,split,w,7.17,h,[145,60,112,342,162,164],.1)
  })
  // At 77 the two first-floor bays and the display below project
  // independently. Use the close view only for the agent's doorway.
  wall('26-1496411217-14',(g,w,h)=>{
    const mid=w/2,head=h*.40,glass=h*.32
    photo(g,75,0,w,head,h,[346,70,200,459,116,211],.12)
    photo(g,76,0,mid,0,glass,[321,108,278,477,118,263],.14)
    photo(g,75,0,mid,glass,head,[351,199,218,411,206,223],.19)
    photo(g,75,mid,w,glass,head,[414,206,224,462,211,229],.19)
    photo(g,75,mid,w,0,glass,[412,223,280,460,229,275],.14)
    box(g,plaster,mid,glass/2,.19,.16,glass,.32)
    for(const f of [.25,.75]){
      box(g,plaster,w*f,head,.31,w*.33,.11,.65)
      box(g,plaster,w*f,h*.68,.31,w*.33,.10,.65)
    }
    box(g,dark,mid,h,.12,w,.13,.32)
  })
  // No. 19/19A, Historic England 1071085. The GLB ends in a flat
  // slab. Use the surveyed rear corners and an estimated ridge height.
  wall('45-1342069048-0',(g,w,h)=>{
    const e=h+.11,r=e+1.84
    const a=[0,e,0],b=[w,e,0],c=[w+.32,e,-7.43],d=[.09,e,-7.74]
    const l=[3.2,r,-3.79],u=[w-3.04,r,-3.79]
    const points=[a,b,u,a,u,l,b,c,u,c,d,l,c,l,u,d,a,l]
    const roof=new T.BufferGeometry()
    roof.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3))
    roof.setAttribute('uv',new T.Float32BufferAttribute(points.flatMap(([x,y,z],i)=>
      (i>=6&&i<9)||i>=15?[z,1000+x]:[x,1000-z]),2))
    roof.setAttribute('color',new T.Float32BufferAttribute(points.flatMap(()=>[.17,.106,.071]),3))
    roof.computeVertexNormals()
    const hip=new T.Mesh(roof,town.getObjectByName('Roofs').material)
    hip.name='19 and 19A hipped roof'
    g.add(hip)
    box(g,plaster,w/2,h,.09,w,.22,.31)
    box(g,dark,w/2,e,.16,w,.08,.19)
  })
  wall('45-474390623-2',(g,w,h)=>{
    photo(g,18,0,w,-.04,3.73,[36,231,459,317,250,459],.09)
    photo(g,18,0,w,3.73,h,[47,82,231,275,105,250],.09)
    box(g,plaster,w/2,h,.02,w,.13,.24)
    slope(town,g,w,h+.06,h+1.54,0,2.35)
    for(const [u,x] of [[.22,108],[.5,167],[.78,225]]){
      const at=w*u,base=h+.27
      box(g,plaster,at,h+.72,-1.1,1.08,1.06,1.63)
      box(g,dark,at,h+1.27,-1.1,1.16,.08,1.8)
      photo(g,18,at-.52,at+.52,base,base+.92,[x,53+u*23,78+u*23,x+33,56+u*23,81+u*23],-.27)
    }
  })
  wall('48-474390622-2',(g,w,h)=>{
    const end=.29*w
    // A shallow projecting display leaves the doorway at the left clear.
    bay(photo(g,16,0,end,-.06,3.82,[51,262,442,245,290,418],.1),end*.29,end-.24,.28)
    // View 16 shows two rows with blind central openings at Imperial
    // China. Continue the photographed recess through the hidden area.
    repairs(g,'diner',0,end*.325,3.82,h,[.003,0,.49,.095,0,.49],.12)
    for(let i=0;i<2;i++){
      const step=(h-3.82)/2
      photo(g,16,end*.325,end*.665,3.82+i*step,3.82+(i+1)*step,[101,190,267,145,200,276],.12)
    }
    repairs(g,'diner',end*.665,end,3.82,h,[.102,0,.49,.188,0,.49],.12)
    repairs(g,'diner',end,w,3.82,h,[.305,0,.49,.99,0,.48],.12)
  })
  wall('42-546433833-0',(g,w,h)=>{
    const start=-.08*w,end=.399*w
    const shop=photo(g,32,start,end,-.05,3.54,[42,277,391,214,278,393],.1)
    bay(shop,start,end,.18)
    repairs(g,'nails',start,end,3.54,h,[298,221,939,655,477,978],.1)
    // The oblique shot of 32 includes the full pink shop next door.
    // Match the reconstructed brickwork to the lintel above the sign.
    photo(g,33,end,w,-.05,3.55,[211,299,404,276,311,386],.16)
    repairs(g,'nails',end,w,3.55,h,[655,290,950,872,495,996],.16)
  })
  // Rectified May 2026 textures already licensed and bundled with the
  // original survey. The panorama had taken precedence on both walls.
  const hotel=surveyPanels('/photos/',{george:[928,442],county:[1075,627]},render)
  wall('27-857781601-1',(g,w,h)=>{
    const front=hotel(g,'george',0,w,-.05,h,[0,0,442,928,0,442],.11)
    for(const [a,b] of [[.14,.4],[.69,.93]])bay(front,a*w,b*w,.39)
    box(g,dark,w/2,h,.09,w,.1,.27)
    slope(town,g,w,h+.07,h+2.64,-.07,1.96)
    slope(town,g,w,h+2.64,h+.85,1.96,4.16)
    const brick=new T.MeshStandardMaterial({color:0x825743})
    for(const fraction of [.19,.67]){
      const x=fraction*w
      box(g,brick,x,h+2.65,-1.95,.66,2,.65)
      box(g,dark,x,h+3.68,-1.95,.77,.1,.75)
      for(const offset of [-.16,.16]){
        const pot=new T.Mesh(new T.CylinderGeometry(.12,.145,.41,12),brick)
        pot.position.set(x+offset,h+3.92,-1.95)
        g.add(pot)
      }
    }
  })
  wall('49-444573122-1',(g,w,h)=>{
    hotel(g,'county',0,w,-.05,h,[0,0,627,1075,0,627],.09)
    box(g,plaster,w/2,.94*h,.1,w,.1,.13)
  })
  const parade=surveyPanels('/parade/',{
    1:[480,320],3:[320,480],16:[480,320],20:[480,320],26:[320,480],4:[480,320],6:[480,320],8:[480,320],
    11:[480,320],19:[306,480],21:[480,320],23:[480,320]
  },render)
  // Match each side separately. Walking around the parade reverses the
  // order of the units, including the barber and phone repair shop.
  for(const [id,p,left,right] of [
    // Retain the existing reverse views where the distant shops
    // occupy fewer than 50 pixels in these reference previews.
    ['30-4533731-11',8,[189,71,300],[316,134,289]],
    ['29-4533731-7',6,[90,141,261],[175,106,273]],
    ['27-4533731-7',6,[175,108,275],[392,14,313]],
    ['25-4533731-7',4,[151,129,293],[359,58,310]],
    ['32-4533731-9',8,[68,111,284],[117,79,295,64,113]]
  ])wall(id,(g,w,h)=>{
    parade(g,p,0,w,-.06,h,[...left,...right],.08)
    box(g,plaster,w/2,h,.04,w,.12,.27)
  })
  wall('35-399511380-1',(g,w,h)=>{
    parade(g,1,0,w,-.05,2.81,[61,225,272,374,228,296],.12)
    const upper=parade(g,1,0,w,2.81,h,[61,154,225,374,112,228],.12)
    for(const [l,r] of [[.16,.34],[.55,.79]])bay(upper,l*w,r*w,.36)
    for(const [u,half,x0,y0,x1,y1,peak,top] of [
      [.247,.092,105,138,166,132,133,88],
      [.664,.14,221,122,309,112,265,56]
    ]){
      const triangle=new T.BufferGeometry()
      triangle.setAttribute('position',new T.Float32BufferAttribute([(u-half)*w,h,.48,(u+half)*w,h,.48,u*w,h+2.36,.48],3))
      triangle.setAttribute('uv',new T.Float32BufferAttribute([x0/480,1-y0/320,x1/480,1-y1/320,peak/480,1-top/320],2))
      triangle.computeVertexNormals()
      g.add(new T.Mesh(triangle,upper.material))
    }
  })
  const passage=surveyPanels('/corners/',{1:[590,393]},render)
  wall('35-399511380-0',(g,w,h)=>{
    // The tile-hung wall above the passage faces the lane. The original
    // pale shop image belonged around the corner on the other side.
    passage(g,1,0,w*.77,.39*h,h,[351,128,282,438,124,285,356,443],.09)
    parade(g,19,w*.77,w,.39*h,h,[159,138,284,216,161,299],.09)
    passage(g,1,0,w,0,.39*h,[331,298,371,425,294,345],.075)
    box(g,dark,w/2,.39*h,.11,w,.12,.22)
  })
  const mobile=frame(town,'Photomiddlerow3side',today)
  if(mobile){
    const {group:g,width:w,height:h}=mobile
    parade(g,23,0,w,-.06,h,[253,64,291,301,98,279],.09)
  }
  wall('34-399511386-2',(g,w,h)=>{
    parade(g,21,0,w,-.05,h,[249,92,307,401,95,305],.1)
    for(const x of [.33,.72]){
      const at=w*x,base=h+.24
      box(g,plaster,at,h+.72,-.8,1.1,1.12,1.96)
      const px=x<.5?294:350
      parade(g,21,at-.51,at+.51,base,base+.93,[px,69,86,px+20,69,86],.2)
    }
  })
  const nails=frame(town,'Photomiddlerow1',today)
  if(nails){
    const {group:g,width:w,height:h}=nails
    parade(g,3,0,w,-.05,h,[82,210,419,292,119,455],.1)
  }
  wall('32-399511385-0',(g,w,h)=>{
    parade(g,16,0,.37*w,-.04,h,[91,93,278,170,81,284],.12)
    parade(g,16,.37*w,w,-.04,h,[170,124,286,304,110,290],.12)
    box(g,dark,w*.685,h*.49,.3,w*.63,.14,.6)
  })
  wall('30-399511383-0',(g,w,h)=>{
    parade(g,26,0,w,-.04,h,[115,87,366,268,148,362],.11)
    // Keep the survey's letting notice and door, clear the tree and bins.
    repairs(g,'wallis',0,w,h*.288,h,[115,87,286,268,148,299],.127)
    repairs(g,'wallis',w*.68,w,-.04,h*.24,[235,313,365,268,314,362],.2)
  })
  wall('34-399511386-3',(g,w,h)=>{
    // View 20 is too oblique to resolve the lane. The two windows
    // face High Street, so continue the visible brick up to the corner.
    const surface=new T.PlaneGeometry(w*.79,h+.04)
    const {position,uv}=surface.attributes
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w*.79,uv.getY(i)*h)
    const color=new T.Color(0x89513d)
    surface.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:position.count},()=>color.toArray()).flat(),3))
    const brick=new T.Mesh(surface,town.getObjectByName('Walls').material)
    brick.position.set(w*.395,h/2-.02,.09)
    g.add(brick)
    parade(g,21,w*.79,w,-.04,h,[244,103,304,265,96,305],.09)
  })
  wall('34-399511390-2',(g,w,h)=>{
    // Photo 20 shows the full green shopfront. Separate its sloping
    // head from the upstairs view so the sign stays level.
    parade(g,20,0,w,-.05,h*.42,[205,215,281,426,179,307],.1)
    parade(g,23,0,w,h*.42,h,[67,119,210,246,46,188,64,243],.1)
  })
  if(town.getObjectByName('Walls')){
    const coffee=new T.Group()
    coffee.name='10–12 Middle Row'
    coffee.userData.extent=[8.22,5.95]
    coffee.position.set(6.4,.04,10.4)
    coffee.rotation.y=Math.atan2(-8.1,-1.4)
    today.add(coffee)
    parade(coffee,11,0,8.22,-.04,2.98,[113,115,320,384,165,251],.2)
    parade(coffee,11,0,8.22,2.98,5.95,[113,0,115,384,102,165],.2)
  }
  return today
}
