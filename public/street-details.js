import * as T from 'three'
import {frontageTools} from './landmarks.js'
import {surveyPanels} from './survey-panels.js'

// The recorded spans follow the photographs, including returns. Positions
// within a picture use the same 525 × 475 drawing scale as landmarks.js.
export function streetDetails(town,render){
  const {today,build,wall}=frontageTools(town,'High Street shop details')
  const stone=0xd2ccbe,white=0xe6e4dc,steel=0xa6a7a2,lead=0x454548,iron=0x232526,wood=0x46362e
  // Reconstructed pixels are documented in docs/high-street/REPAIRS.md.
  const repairs=surveyPanels('/repairs/',{kamsons:[1,1],kaspa:[1,1],cex:[1,1],barber:[1,1],truck:[1,1],mann:[1904,826]},render)
  const pictures=surveyPanels('/photos/',{
    highst51:[1,1],highst53:[1,1],highst55:[1,1],cakebox:[1,1]
  },render)
  // Use the unobstructed sign text where the surveyed image is stale
  // or blocked. Colours and typography are illustrative.
  function sign(g,sx,sy,l,t,r,b,z,text,paint,ink='white',size=84){
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="140">'+
      '<rect width="100%" height="100%" fill="'+paint+'"/>'+
      '<text x="500" y="102" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="'+size+'" fill="'+ink+'">'+text+'</text></svg>'
    const map=new T.TextureLoader().load('data:image/svg+xml,'+encodeURIComponent(svg),render)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=8
    const mesh=new T.Mesh(new T.PlaneGeometry((r-l)*sx,(b-t)*sy),new T.MeshBasicMaterial({map}))
    mesh.position.set((l+r)*sx/2,(475-(t+b)/2)*sy,z)
    g.add(mesh)
  }

  // Western end. Join the painted fascia round all four facets of the
  // curve, leaving the separate Poppins door beyond the last facet.
  let corner
  for(const id of ['01-1278881115-11','01-1278881115-10','02-1278881115-9','03-1278881115-8']){
    corner=build(id,(p,bar)=>{
      const first=id.startsWith('01')
      const top=first?212:288
      p(0,243,525,304,.254,11,top,first?493:321,first?269:309)
      if(first)p(0,198,525,238,.245,40,105,494,149)
      bar(262.5,239,.144,525,5,.28,lead)
      bar(262.5,307,.159,525,6,.34,iron)
      bar(5,391,.13,10,159,.16,lead)
      if(!first)bar(175,149,.135,349,4,.21,stone)
    },corner)
  }
  build('03-1278881115-7',(p,bar)=>{
    for(const x of [49,303,408,515])bar(x,140,.113,4,204,.133,0x794b39)
    bar(262,313,.32,524,8,.65,0x6a2529)
    p(0,315,525,333,.65,0,316,525,333)
    for(const x of [78,435])bar(x,402,.19,25,144,.235,stone)
    p(103,395,215,475,.167,227,356,326,434)
    p(444,386,525,475,.17,488,340,524,399)
  })
  // Matching canted bays flank the Park Mall arch.
  for(const [id,l,r] of [['10-1496409904-0',166,397],['12-1496409904-4',134,365]]){
    build(id,(p,bar,sx,sy,g)=>{
      if(id==='12-1496409904-4'){
        // Stop before the generated health posters. Use the survey below.
        repairs(g,'kamsons',0,525*sx,138*sy,475*sy,[0,0,.7,1,0,.7],.095)
        p(410,337,525,475,.18,46,343,127,470)
        bar(262,336,.16,524,4,.24,lead)
        return
      }
      bar((l+r)/2,154,.29,r-l,6,.39,stone)
      bar((l+r)/2,202,.29,r-l,7,.44,lead)
      for(const x of [l+32,r-71])bar(x,77,.38,6,151,.12,white)
      bar(262,234,.185,520,5,.31,lead)
      p(331,404,520,475,.174,319,321,415,390)
      for(const x of [62,166,251,383,472])bar(x,388,.139,7,170,.158,iron)
    })
  }
  build('14-857781599-0',(p,bar,sx,sy,g)=>{
    repairs(g,'cex',0,sx*525,0,sy*475,[0,0,1,1,0,1],.08)
    bar(148,246,.23,123,4,.29,white)
  })

  // Lloyds. The chamfered entrance, two street elevations and the ATM
  // next to Connells have different orientations.
  build('18-849785172-5',(p,bar,sx,sy,g)=>{
    p(0,413,365,475,.181,363,433,519,474)
    p(104,0,174,253,.202,242,0,312,253)
    p(105,303,174,410,.169,244,303,313,410)
    sign(g,sx,sy,1,262,184,298,.29,'LLOYDS BANK','#dad7ca','#135740',97)
    for(const x of [44,145,276,382,485])bar(x,239,.151,52,5,.196,stone)
    bar(262,269,.171,525,7,.21,stone)
    bar(262,304,.168,525,5,.225,stone)
  })
  build('19-849785172-6',(p,bar)=>{
    for(const x of [119,401]){
      bar(x,406,.213,55,127,.365,stone)
      for(const y of [345,463])bar(x,y,.247,75,12,.45,stone)
    }
    bar(262,331,.252,459,13,.47,stone)
    bar(262,279,.221,348,6,.37,stone)
    for(let i=0;i<13;i++)bar(106+i*26,296,.22,5,32,.15,lead)
  })
  build('21-849785172-0',(p,bar)=>{
    p(371,412,418,475,.17,368,408,389,443)
    for(const x of [81,247,406])bar(x,409,.156,76,7,.25,stone)
    for(const x of [187,299])bar(x,171,.163,7,121,.22,stone)
    bar(243,105,.211,130,10,.31,stone)
    bar(262,293,.184,525,6,.32,stone)
  })
  // The October 2026 food inspection identifies the fishmonger at 78.
  // Keep the original door, recess and cash-desk glazing. Cover shoe ads.
  build('20-857781600-1',(p,bar,sx,sy,g)=>{
    for(const x of [95,387]){
      bar(x,93,.19,157,9,.32,stone)
      bar(x,213,.185,147,6,.29,stone)
    }
    bar(262,283,.226,525,87,.29,0x17334c)
    sign(g,sx,sy,1,245,524,322,.375,'ASHFORD FRESH AND FROZEN QUALITY FISH','#163953','white',42)
    for(const x of [92,428]){
      p(x-60,357,x+60,475,.15,186,357,234,468)
      bar(x,417,.151,120,23,.036,0x325268)
    }
    for(const x of [33,155,209,311,369,491])bar(x,405,.156,5,137,.156,lead)
  })
  build('22-857781600-1',(p,bar,sx,sy,g)=>{
    bar(262,332,.219,524,58,.285,0x19412d)
    sign(g,sx,sy,1,306,524,357,.369,'Caffè M','#164535','#eee6d6',101)
    for(const x of [103,418]){
      bar(x,373,.389,206,11,.77,stone)
      bar(x,383,.749,206,14,.058,0x314535)
      for(let i=0;i<10;i++)bar(x-94+i*21,382,.782,9,14,.02,white)
    }
    for(const x of [206,314])bar(x,417,.184,9,113,.24,wood)
  })
  build('25-857781601-1',(p,bar)=>{
    for(const x of [82,151,219,331,397,465])bar(x,158,.145,52,6,.21,stone)
    bar(262,277,.225,525,8,.32,stone)
    for(const x of [44,141,179,221,278,336,416,505])bar(x,391,.146,6,159,.14,white)
    p(335,329,373,475,.159,320,327,296,462)
    p(354,337,419,461,.168,68,327,122,444)
    p(337,449,379,475,.18,301,445,324,472)
    bar(354,394,.12,6,134,.16,stone)
  })
  build('32-1342063787-3',(p,bar)=>{
    for(const x of [115,203,291,377,455]){
      for(const y of [154,292])bar(x,y,.128,59,5,.172,stone)
      bar(x,113,.122,3,47,.095,white)
    }
    for(let i=0;i<12;i++)bar(228+i*8,271,.226,2,32,.047,iron)
    bar(272,254,.236,94,3,.061,iron)
    bar(346,392,.16,9,164,.19,stone)
    p(0,386,55,475,.171,60,388,125,469)
  })
  build('32-857781603-1',(p,bar)=>{
    bar(244,171,.31,8,99,.21,white)
    for(const x of [95,411])bar(x,241,.131,101,5,.18,stone)
    for(const x of [29,184,271,348,485])bar(x,402,.167,7,143,.185,lead)
    bar(262,337,.184,525,6,.23,lead)
  })

  // The timber-framed shops use the original project photos rather than
  // the small painted copies. Keep each shop below its existing eaves.
  for(const [id,rail] of [['highst55',194],['highst53',213],['highst51',202]])build(id,(p,bar,sx,sy,g)=>{
    const crop=id==='highst53'?[.061,0,1,1,0,1,0,.969]:
      id==='highst55'?[0,0,1,.969,0,1,.003,1]:[0,0,.961,1,.038,1]
    const front=pictures(g,id,0,sx*525,0,sy*475,crop,.246,8)
    delete front.userData.surveyPanel
    const pos=front.geometry.attributes.position
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i)/sx,y=475-pos.getY(i)/sy
      if(id==='highst55'&&y<rail)pos.setZ(i,.25+Math.max(0,Math.min(.36,(x-79)*sx,(205-x)*sx)))
      if(id==='highst51'&&y>rail&&x>230&&x<316)pos.setZ(i,.10)
    }
    front.geometry.computeVertexNormals()
    for(const x of [5,519])bar(x,rail/2,.219,6,rail,.124,iron)
    bar(262,rail,.26,525,9,.24,iron)
    if(id==='highst55'){
      bar(143,rail,.37,130,9,.62,iron)
      for(const x of [89,432])bar(x,350,.196,6,248,.183,wood)
    }
    else for(const x of id==='highst53'?[61,453]:[15,219,316,512])
      bar(x,350,.227,11,249,.191,id==='highst53'?white:iron)
  })

  // Redundant street furniture on the survey should not hide the bank
  // entry. Keep the HSBC columns separate from Mann's window displays.
  build('37-1496414461-0',(p,bar,sx,sy,g)=>{
    // Rounded end lights and fluted centre from Iain Crump's architectural
    // reference (Geograph 1194393). Do not import historic signage.
    bar(147,115,.132,293,230,.24,0xe1dfd6)
    for(const y of [70,182]){
      for(const x of [47,107,177,244]){
        const bay=x===47||x===244
        const w=bay?42:19
        const d=bay?.45:.28
        bar(x,y,.205,w+6,83,2*d-.39,white)
        bar(x,y,d,w,72,.048,0x435668)
        for(const k of [-22,0,22])bar(x,y+k,d+.04,w,2,.044,stone)
        for(const k of bay?[-13,0,13]:[0])bar(x+k,y,d+.04,1,72,.036,stone)
        bar(x,y+38,d-.01,w+4,5,.19,white)
      }
    }
    for(let i=0;i<7;i++)bar(129+i*4,114,.25,1.8,214,.058,stone)
    // Keep the architectural survey above the bank. The inferred windows
    // in the repair do not match the fluted centre or rounded bays.
    repairs(g,'mann',0,sx*293,0,sy*246,[29,367,814,1042,367,814],.16)
    repairs(g,'mann',sx*293,sx*525,0,sy*475,[1045,0,812,1902,0,812],.14)
  })
  // May 2026 includes the narrow white shop next to McDonald's. Finish
  // at its right pier so the market row's roof stays on its own parcel.
  build('38-399511377-0',(p,bar,sx,sy,g)=>{
    const panel=surveyPanels('/row46/',{46:[900,600]},render)
    const l=362.25*sx,r=525*sx
    for(const [y,h,box] of [[0,3.5,[709,397,542,836,414,541]],[3.5,8.31,[709,208,397,836,208,414]]]){
      const strip=panel(g,46,l,r,y,h,box,.24)
      delete strip.userData.surveyPanel
    }
    bar(444,475-3.5/sy,.21,162,6,.20,lead)
    for(const x of [367,479,520])bar(x,385,.195,4,175,.19,white)
    bar(443,12,.16,164,8,.29,stone)
  })
  build('39-546433833-0',(p,bar,sx,sy,g)=>{
    // Retain the original Soundcraft lettering beyond the van.
    repairs(g,'barber',0,525*sx,237.5*sy,475*sy,[0,0,.5,1,0,.5],.086)
    repairs(g,'barber',0,225*sx,0,237.5*sy,[0,.5,1,225/525,.5,1],.086)
    bar(225,354,.19,6,240,.25,iron)
  })
  build('40-546433833-0',(p,bar)=>{
    // 36 has a dedicated entrance under the right side of the jeweller's
    // fascia. The ground-floor shop and the stair are separate targets.
    bar(182,393,.183,6,130,.164,wood)
    bar(219,393,.191,6,130,.178,wood)
    bar(201,328,.176,40,6,.235,wood)
    bar(127,313,.226,254,6,.266,stone)
    bar(257,375,.163,6,195,.228,lead)
    for(const x of [313,398,458])bar(x,400,.121,4,145,.112,iron)
    p(376,399,449,475,.163,290,390,351,462)
    for(const x of [163,384])bar(x,257,.151,88,5,.17,white)
  })
  build('42-444769364-0',(p,bar)=>{
    for(const x of [145,217,295,365])bar(x,129,.153,6,78,.148,white)
    bar(262,172,.179,358,6,.258,stone)
    bar(262,271,.284,521,7,.553,wood)
    bar(262,284,.33,519,19,.654,0x8b7c65)
    for(const x of [79,197,329,461])bar(x,382,.168,6,180,.17,lead)
  })

  // Lower High Street. Preserve the adjoining passageways, shared upper
  // walls and shop shutters, even where the current occupant is uncertain.
  build('45-1342069048-0',(p,bar)=>{
    for(const x of [71,194,315,432]){
      for(const y of [65,241])bar(x,y,.135,72,5,.187,stone)
      bar(x,185,.105,58,3,.103,white)
    }
    bar(262,258,.226,524,7,.318,0x275271)
    for(const x of [40,116,197,273,352,431,496])bar(x,394,.121,6,156,.17,0x245672)
  })
  build('46-1342069047-0',(p,bar)=>{
    for(let i=0;i<6;i++){
      const x=32+92*i
      bar(x,155,.136,55,5,.191,stone)
      bar(x,89,.09,47,3,.096,white)
    }
    bar(224,346,.169,6,256,.217,wood)
    for(const x of [267,389,479])bar(x,393,.137,5,160,.168,white)
  })
  build('46-1342069046-4',(p,bar)=>{
    for(const x of [131,307,479]){
      bar(x,157,.136,102,6,.203,stone)
      bar(x,102,.109,86,4,.079,white)
    }
    bar(218,314,.17,423,7,.248,0xa03827)
    for(const x of [111,239,312,418])bar(x,388,.139,9,166,.149,0x812421)
  })
  build('47-1342069045-0',(p,bar,sx,sy,g)=>{
    // Show the open shop from the existing Cake Box reference. Retain
    // the narrow red strip of the next shop and the dormer above.
    const glass=pictures(g,'cakebox',sx*19,sx*461,0,sy*210,[.055,.56,.96,.95,.56,.96],.245)
    delete glass.userData.surveyPanel
    for(const x of [21,290,440,460])bar(x,388,.223,6,165,.142,0x782859)
    bar(240,287,.256,451,6,.309,0x822969)
    for(const x of [77,237,419])bar(x,184,.123,61,5,.19,white)
  })
  build('47-1342069044-0',(p,bar)=>{
    // The full Momo logo is already visible on the neighbouring wall.
    p(0,190,100,281,.27,79,140,92,200)
    bar(218,193,.276,350,7,.538,lead)
    for(const x of [110,213,316])bar(x,96,.363,7,106,.102,lead)
    for(const x of [48,212,331,454])bar(x,391,.129,8,161,.16,iron)
    p(50,414,186,475,.168,204,407,313,465)
  })
  build('48-1342069043-0',(p,bar)=>{
    for(const x of [166,369])bar(x,112,.136,x===166?184:79,6,.202,stone)
    bar(410,363,.148,5,221,.232,lead)
    for(const x of [42,131,215,269,339,473])bar(x,397,.133,4,150,.111,iron)
    bar(192,260,.176,359,7,.266,iron)
  })
  build('53-354283637-0',(p,bar,sx,sy,g)=>{
    repairs(g,'truck',0,sx*525,0,sy*475,[0,0,1,1,0,1],.09)
    bar(262,352,.11,524,2,.13,lead)
  })
  build('48-474390622-2',(p,bar)=>{
    // The first 29 percent are already surveyed separately.
    for(const x of [207,306,381,469])bar(x,225,.135,30,5,.166,stone)
    for(const x of [159,253,323,395,468,517])bar(x,397,.139,4,152,.186,iron)
    bar(326,359,.148,6,231,.217,stone)
    bar(425,308,.252,195,7,.397,iron)
  })

  // Northdown House. All three panels run along the same slab edge.
  // Continue the two horizontal window ribbons to the blank end bay.
  const start=build('49-380788641-1',(p,bar)=>{
    bar(273,235,.165,12,469,.274,steel)
    for(const y of [46,115,179,247,306])bar(262.5,y,.15,525,4,.189,steel)
    for(const x of [57,109,163,215,329,381,432,485]){
      for(const y of [82,212])bar(x,y,.087,3,61,.096,steel)
    }
    bar(398,346,.189,251,47,.194,steel)
    p(276,325,522,367,.297,282,326,524,363)
  })
  build('50-380788641-1',(p,bar)=>{
    for(const y of [46,115,179,247,306])bar(262.5,y,.15,525,4,.189,steel)
    for(const x of [57,109,163,215,329,381,432,485]){
      for(const y of [82,212])bar(x,y,.087,3,61,.096,steel)
    }
    bar(262,187,.168,14,242,.269,steel)
    for(const x of [106,210,265,322,413])bar(x,422,.162,5,106,.152,iron)
    bar(262,368,.18,525,6,.272,iron)
  },start)
  build('51-380788641-1',(p,bar)=>{
    for(const y of [277,306,369])bar(262.5,y,.155,525,5,.222,lead)
    for(const x of [4,139,266,395,518])bar(x,417,.133,5,108,.121,iron)
    bar(519,163,.176,12,310,.256,steel)
  },start)
  build('52-380788641-2',(p,bar,sx,sy,g)=>{
    // Exclude the invented wayfinding board. Continue the striped fascia
    // and seating from the unobstructed right-hand display.
    const patch=(l,r,b,t,u,v,U,V)=>repairs(g,'kaspa',l*sx,r*sx,b*sy,t*sy,[u,v,V,U,v,V],.092)
    patch(0,525,159,475,0,0,1,.666)
    patch(0,157,0,159,0,.666,.3,1)
    patch(157,344,131,159,.387,.666,.652,.714)
    patch(157,344,0,131,.663,.714,.99,1)
    patch(344,525,0,159,.655,.666,1,1)
    for(const x of [157,344,518])bar(x,395,.169,7,159,.196,iron)
  })
  const charity=wall('51-380788640-0')
  build('51-380788640-0',(p,bar,sx,sy,g)=>{
    p(39,0,115,171,.243,138,0,214,171)
    p(42,170,116,295,.184,163,170,237,295)
    p(36,361,85,475,.174,12,357,47,469)
    sign(g,sx,sy,1,294,524,353,.285,'DEBRA   •   Furniture &amp; Electrical','#583b81','white',53)
    p(461,355,510,475,.172,362,356,405,468)
    for(const x of [74,171,267,364,455])bar(x,100,.149,47,5,.195,white)
    for(const x of [88,164,287,393,486])bar(x,409,.149,5,130,.212,white)
    bar(88,413,.156,6,122,.24,stone)
    bar(262,354,.188,525,6,.286,white)
  })
  if(charity)build('53-380788640-3',(p,bar,sx,sy,g)=>{
    // Plain brick return and separate collection windows. Retain the
    // plaque. No shop door is added to the delivery side.
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)
      p(87+i*112,j*93,199+i*112,(j+1)*93,.232,164,195,277,268,charity)
    p(422,117,525,282,.232,164,195,267,269,charity)
    p(88,296,525,475,.247,178,279,486,463,charity)
    bar(301,316,.226,445,77,.14,0x513a76)
    sign(g,sx,sy,89,280,522,352,.302,'COLLECTION SERVICE','#53377d','#f7f4fc',70)
    bar(262,279,.171,525,8,.246,lead)
    for(const x of [90,238,373,512])bar(x,403,.22,6,141,.157,white)
    bar(300,436,.24,430,6,.139,white)
  })
  return today
}
