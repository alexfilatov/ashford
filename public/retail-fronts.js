import * as T from 'three'
import {frontageTools} from './landmarks.js'

// Use the clear portion of Bank Street 4 below the Boots oval. The two
// photos have different crops even though they face the same OSM edge.
export function retailFronts(town,render){
  const {today,wall,build}=frontageTools(town,'High Street retail fronts')
  const cream=0xd0cec3,slate=0x34383e,blue=0x17284c,steel=0xb7baba
  const loader=new T.TextureLoader()
  function overlay(group,url,x,y,w,h,z,top=0,bottom=1){
    const map=loader.load(url,render)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=8
    map.repeat.y=bottom-top
    map.offset.y=1-bottom
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
    mesh.position.set(x,y,z)
    group.add(mesh)
  }
  // Illustrative replacement lettering only where the original sign is
  // obscured by a trunk or a lighting column.
  function lettering(g,sx,sy,y,h,z,background,content){
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="128">'+
      '<rect width="100%" height="100%" fill="'+background+'"/>'+content+'</svg>'
    overlay(g,'data:image/svg+xml,'+encodeURIComponent(svg),262.5*sx,(475-y)*sy,524*sx,h*sy,z)
  }

  build('16-380936907-6',(patch,bar,sx,sy,g)=>{
    // The sign spans the entire shop. Keep both sets of doors below it.
    bar(262.5,327,.24,525,39,.28,blue)
    let rays=''
    for(let i=0;i<22;i++){
      const point=a=>[768+1200*Math.cos(a),64+370*Math.sin(a)].join(',')
      const a=i*Math.PI/11
      rays+='<path d="M768 64 L'+point(a)+' '+point(a+.142)+'Z" fill="#e76b25"/>'
    }
    lettering(g,sx,sy,327,35,.39,'#1f3182',rays+
      '<text x="768" y="103" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="116" font-style="italic" stroke="#172668" stroke-width="14" paint-order="stroke" fill="white">b&amp;m</text>')
    for(const x of [9,203,335,513])bar(x,407,.156,12,127,.235,cream)
    for(const x of [52,100,146,190,220,266,313,355,413,473])bar(x,433,.146,2,82,.092,blue)
    patch(50,397,98,475,.126,101,395,122,463)
    patch(99,397,192,475,.13,215,395,324,466)
    patch(214,397,326,475,.13,214,394,253,467)
    patch(266,397,326,475,.14,272,394,325,467)
    patch(430,390,501,475,.15,355,390,424,464)
    patch(247,345,303,397,.21,214,347,247,393)
    patch(24,345,47,475,.16,51,346,66,464)
    bar(262,345,.22,524,4,.31,steel)
  })

  build('17-857781600-1',(patch,bar)=>{
    // Rectify the rising head of the upper light pane by pane.
    const divisions=[107,164,234,305,379]
    const stops=[106,166,239,310,382]
    bar(244,190,.11,286,135,.195,slate)
    for(let i=0;i<4;i++){
      const x=stops[i],end=stops[i+1]
      patch(x,131,end,248,.218,divisions[i],138-i*5,divisions[i+1],251-i*3)
    }
    for(const x of stops)bar(x,190,.205,6,123,.11,steel)
    bar(244,171,.22,280,5,.08,steel)
    for(const y of [127,250])bar(244,y,.17,295,7,.21,cream)
    bar(276,292,.23,492,58,.19,steel)
    // The two ends of the original sign differ by about 15 pixels.
    patch(34,265,522,318,.337,34,272,521,314,undefined,1,-15)
    for(const x of [31,124,268,387])bar(x,400,.14,7,146,.15,slate)
    bar(445,427,.155,89,70,.19,steel)
    patch(404,397,485,456,.26,403,402,468,457)
  })

  // 64 and 66 share the office elevation, with a distinct recessed
  // supermarket entrance to the right of the bank's machine and lobby.
  build('29-857781602-1',(patch,bar)=>{
    for(const x of [99,212,323,434]){
      for(const y of [101,141,181,221,261])bar(x,y,.106,63,3,.08,slate)
      for(const side of [-32,32])bar(x+side,172,.126,3,212,.11,slate)
      bar(x,279,.136,68,4,.16,steel)
    }
    bar(262,280,.11,525,4,.22,slate)
    bar(144,328,.23,288,26,.23,steel)
    patch(1,316,287,339,.352,0,317,285,337)
    for(const x of [37,134,243,285])bar(x,405,.147,6,129,.182,steel)
    bar(164,411,.163,50,45,.175,blue)
    patch(142,394,186,428,.26,143,395,186,427)
    bar(375,370,.22,116,22,.23,0xb62824)
    patch(320,360,430,380,.341,319,361,429,379)
    for(const x of [290,321,356,392])bar(x,412,.093,3,59,.115,0x7b2320)
    patch(393,447,522,475,.135,291,450,381,462)
    patch(0,453,83,475,.136,88,453,131,469)
  })

  const main=wall('34-380786336-4')
  function bootsFront(patch,bar,short){
    // Repeated projecting fins and a continuous canopy on the two
    // collinear sections. Sample a clear section past the lamp posts.
    const count=short?2:5
    for(let i=0;i<count;i++){
      const x=i*525/count,r=(i+1)*525/count
      const left=[196,297,403,196,297][i]
      patch(x,102,r,278,.24,left,110,left+80,276,main)
      bar((x+r)/2,100,.22,r-x,7,.15,slate)
      bar(x+4,190,.239,short?15:8,183,.44,cream)
      bar((x+r)/2,264,.24,r-x,6,.22,slate)
    }
    bar(262.5,299,.28,525,52,.53,slate)
    patch(0,280,525,321,.55,3,298,158,325,main,1.18)
    bar(262.5,326,.287,525,5,.57,steel)
    bar(262.5,356,.218,525,44,.22,blue)
  }
  if(main){
    const datum=build('34-380786336-4',(patch,bar)=>{
      bootsFront(patch,bar,false)
      patch(103,0,263,102,.236,247,0,407,102)
      patch(0,335,524,377,.338,5,345,498,374)
      patch(165,335,201,377,.345,206,345,233,374)
      patch(161,378,196,475,.198,208,380,242,467)
      patch(490,378,525,475,.199,443,380,488,469)
      for(const x of [122,250,340,391])bar(x,423,.16,6,95,.14,steel)
    })
    build('33-380786336-4',(patch,bar)=>{
      bootsFront(patch,bar,true)
      patch(404,0,525,102,.22,140,0,263,102)
      patch(0,335,525,377,.336,2,348,475,382)
      patch(479,378,525,475,.20,443,387,397,470)
      for(const x of [88,220,348,473])bar(x,425,.134,6,98,.135,steel)
    },datum)
  }
  build('34-380786336-3',(patch,bar,sx,sy,g)=>{
    for(const x of [14,85,154,223,293,363,433,512]){
      bar(x,123,.21,9,221,.28,cream)
    }
    // The sign sits forward of the fins. Keep it whole above the canopy.
    patch(143,91,399,201,.365,143,91,399,201)
    bar(262,278,.305,525,38,.61,blue)
    patch(0,262,525,292,.62,1,263,519,290)
    overlay(g,'/side-streets/4.jpg',262.5*sx,89*sy,525*sx,178*sy,.26,.454,.94)
    for(const x of [32,116,207,312,418,464])bar(x,414,.24,5,118,.135,slate)
    bar(262,321,.22,468,42,.075,blue)
    for(const x of [15,496])bar(x,386,.205,28,178,.29,cream)
  })

  build('42-546433832-0',(patch,bar,sx,sy,g)=>{
    // The trees hide most of the lateral bays. Reuse the visible sash,
    // retain the side passage and keep the balcony over the GAME shutter.
    bar(262,147,.092,524,294,.275,0x827063)
    for(let i=0;i<5;i++){
      const x=55+i*94
      patch(x,75,x+94,286,.244,151,81,244,286)
      // The left edge of the sample contains branches. Fill the brick
      // spandrels and crop each reveal independently of its neighbours.
      patch(x,76,x+23,285,.249,202,82,224,283)
      patch(x+21,161,x+60,210,.251,186,164,223,202)
      patch(x+23,204,x+55,228,.254,176,230,206,254)
      patch(x+20,112,x+28,161,.252,182,114,190,158)
      patch(x+57,90,x+71,281,.25,209,95,223,282)
      patch(x+22,86,x+56,113,.25,176,103,209,128)
      bar(x+39,88,.25,37,5,.145,cream)
      bar(x+79,179,.22,16,212,.13,0xbab3a8)
      bar(x+36,84,.252,72,8,.09,cream)
      bar(x,178,.24,6,213,.21,cream)
      for(const y of [159,285])bar(x+39,y,.246,37,4,.15,cream)
    }
    patch(0,0,55,293,.247,211,94,235,283)
    bar(262.5,39,.217,525,78,.14,cream)
    for(let i=0;i<15;i++)patch(i*35,0,(i+1)*35,35,.29,188,169,223,200)
    for(const y of [39,65])bar(262.5,y,.285,525,4,.128,0xbfb7a9)
    patch(0,291,525,345,.25,71,308,177,332)
    bar(290,296,.23,468,9,.12,cream)
    patch(0,295,52,342,.28,1,352,52,377)
    for(const y of [32,78,289])bar(262.5,y,.22,525,6,.31,cream)
    for(const x of [260,296])patch(x,204,x+36,286,.262,176,218,206,284)
    for(const x of [258,334])bar(x,237,.283,4,96,.19,cream)
    bar(296,192,.29,87,8,.24,cream)
    bar(296,284,.34,77,5,.64,slate)
    for(let i=0;i<=16;i++)bar(260+i*4.5,271,.62,1,24,.034,slate)
    bar(296,258,.621,74,2,.05,slate)
    bar(289,319,.226,471,36,.25,cream)
    lettering(g,sx,sy,319,31,.365,'#dedbd3','<text x="855" y="96" text-anchor="middle" font-family="sans-serif" font-size="99" font-weight="900" font-style="italic" fill="#19327d">SPORTS<tspan fill="#ca3826"> DIRECT</tspan></text>')
    for(const x of [61,248,345,465])bar(x,414,.19,6,120,.23,steel)
    patch(250,341,469,359,.256,85,343,180,359)
    patch(0,384,49,475,.18,5,348,45,382)
    patch(251,395,343,475,.16,253,385,342,424)
    patch(345,353,462,475,.18,95,360,179,463)
  })
  return today
}
