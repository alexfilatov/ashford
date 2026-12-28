import * as T from 'three'
import {shopReview} from './shop-review.js'
import {fascia} from './side-streets.js'

// Existing sign bands, measured as fractions down the photograph. Limit each
// treatment to its own shop, even where one photograph shows several units.
// Pixel bounds on the 200 × 140 reference sheet.
const bands={
  "The Bakehouse": [55, 85, 12, 194],
  "Homeplus Furniture": [78, 95, 0, 200],
  "Chocolate Box": [73, 94, 0, 165],
  "Poppins": [74, 100, 0, 200],
  "Via Roma": [78, 96, 34, 200],
  "La Piazza": [82, 97, 49, 134],
  "Santander": [85, 106, 126, 200],
  "Limoncello": [56, 77, 0, 179],
  "Café Madeleine": [86, 107, 39, 183],
  "Camis": [73, 94, 86, 200],
  "Pistachio": [82, 99, 0, 200],
  "Gelato Mio": [62, 84, 17, 200],
  "The Gorge": [84, 100, 31, 188],
  "Kings Parade": [81, 97, 0, 172],
  "Global Mart": [75, 90, 0, 81],
  "The Reading Room • Book Café": [74, 96, 90, 190],
  "Soundcraft Hi-Fi": [67, 85, 80, 200],
  "The Deli": [80, 104, 0, 100],
  "Lloyds Bank": [76, 85, 59, 127],
  "Kamsons Pharmacy": [72, 99, 1, 184],
  "The Tailor": [81, 102, 82, 181],
  "The Wine Cellar": [79, 95, 12, 95],
  "The Garden": [76, 94, 0, 82],
  "The Studio": [46, 77, 0, 110],
  "The Glass House": [73, 95, 0, 155],
}

// Existing display windows only. Fractions from the left and top of each
// photograph keep the stone piers, timber frames and doorways exposed.
const displays={
  'The Cake Parlour':[[.022,.15,.74,.956],[.17,.29,.74,.956],[.31,.43,.74,.956]],
  'La Piazza':[[.43,.633,.709,.89],[.722,.875,.71,.88]],
  'Via Roma':[[.215,.54,.675,.9],[.617,.78,.68,.9],[.842,1,.676,.9]],
  'The Reading Room • Book Café':[[.568,.65,.695,.856],[.76,.883,.696,.85]],
  'Gelato Mio':[[.109,.513,.61,.89]],
  'The Bakehouse':[[.045,.35,.62,.99],[.793,.949,.622,.93]],
  'The Deli':[[.06,.42,.74,.95]],
  'The Wine Cellar':[[.05,.38,.69,.945]],
  'The Tailor':[[.46,.83,.72,.963]],
  'Pistachio':[[.075,.406,.71,.927],[.53,.9,.71,.93]],
  'Limoncello':[[.094,.47,.635,.94],[.59,.91,.635,.94]],
  'The Gorge':[[.16,.374,.755,.963],[.67,.82,.75,.963]]
}

export function conservation(root,shops,render,windows){
  const loader=new T.TextureLoader()
  function sheet(group,material,left,right,bottom,top,depth=.04){
    const mesh=new T.Mesh(new T.PlaneGeometry(right-left,top-bottom),material)
    mesh.position.set((left+right)/2,(top+bottom)/2,depth)
    mesh.userData.action='shopfront-guide'
    group.add(mesh);shops.push(mesh)
    return mesh
  }
  function light(group,x,w,base,h,arch=false){
    const mat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{radius:{value:arch?w/h*.5:0}},
      vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 v; uniform float radius;
        void main(){
          float x=abs(v.x-.5)*2.;
          float cap=1.-radius*(1.-sqrt(max(0.,1.-x*x)));
          float glow=smoothstep(0.,.08,cap-v.y)*(1.-smoothstep(.83,1.,x))*smoothstep(0.,.14,v.y);
          gl_FragColor=vec4(1.,.58,.22,glow*(.16+.33*v.y));
        }`
    })
    sheet(group,mat,x-w/2,x+w/2,base,base+h,.03)
  }
  return function treat(name,title,kind,frame,width,height){
    const [mode,...args]=shopReview[name]||['retain']
    if(mode==='renew')return false
    const g=new T.Group()
    g.applyMatrix4(frame)
    root.add(g)
    const at=f=>(f-.5)*width,y=t=>height*(1-t)
    const sign=(label,t,b,l,r,col=kind%5)=>fascia(g,width,[label,l,r,y(b),y(t),col])
    const panes=displays[title]||[]
    panes.forEach(([l,r,t,b],index)=>{
      const tile=kind%4
      const mesh=sheet(g,windows[Math.floor(kind/4)],at(l),at(r),y(b),y(t),.055)
      const uv=mesh.geometry.attributes.uv
      for(let j=0;j<4;j++){
        const u=(index+uv.getX(j))/panes.length
        uv.setXY(j,(tile%2+.02+u*.96)/2,(1-Math.floor(tile/2)+.03+uv.getY(j)*.94)/2)
      }
    })
    if(mode==='study'){
      // Map only the four corners of the proposed shop, leaving the upper
      // floors in place. Holland & Barrett spans two adjoining photo panels.
      const [file,l,r,top,corners]=args
      const map=loader.load('/comparisons/'+file+'-proposal.jpg',render)
      map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
      const mesh=sheet(g,new T.MeshBasicMaterial({map}),at(l),at(r),0,y(top),.09)
      if(file==='barber')sign('The Best Connection',.52,.635,.475,.89,4)
      const uv=mesh.geometry.attributes.uv
      for(const [i,k] of [0,1,3,2].entries())uv.setXY(i,corners[2*k],1-corners[2*k+1])
    }else if(mode==='arches'){
      // Small lettering on the entrance glass leaves the masonry untouched.
      const canvas=document.createElement('canvas')
      canvas.width=320;canvas.height=88
      const c=canvas.getContext('2d')
      c.font='italic 59px Georgia';c.fillStyle='#ffe2a9';c.textAlign='center'
      c.fillText('Valerie’s',160,65)
      const map=new T.CanvasTexture(canvas)
      map.colorSpace=T.SRGBColorSpace
      sheet(g,new T.MeshBasicMaterial({map,transparent:true}),at(.021),at(.132),1.81,2.14,.06)
      // The listed 25–27 pair. Keep the passage, round heads and fanlights.
      for(const [x,w,t,b] of [[.078,.103,.57,.95],[.248,.092,.49,.87],[.433,.089,.49,.87],[.75,.069,.52,.82]]){
        light(g,at(x),width*w,y(b),height*(b-t),true)
      }
    }else if(mode==='return'){
      light(g,at(.287),width*.38,y(.93),height*.45,true)
    }else if(mode==='split'){
      // Two businesses beside the white arches, separated by a masonry pier.
      sign('The Cake Parlour',.63,.73,0,.606,4)
      sign('The Fountain',.63,.721,.663,1,1)
      light(g,at(.23),width*.41,.34,1.65)
      light(g,at(.773),width*.18,.42,1.5)
    }else if(mode==='bay'){
      // The small projecting shop appears in both overlapping panoramas.
      const first=name.includes('14-849785171')
      const [l,r,t,b]=first?[.45,.74,.411,.52]:[.03,.23,.653,.712]
      sign(first?'Brit Vape':'',t,b,l,r,2)
      const stone=new T.MeshStandardMaterial({color:0xf0e5ca})

      for(const [a,c] of first?[[.389,l],[r,.801]]:[[0,l],[r,.256]])sheet(g,stone,at(a),at(c),y(first?.81:.87),y(t),.067)
      const widthOfPane=(r-l)/4
      for(let k=0;k<4;k++){
        const x=at(l+k*widthOfPane)
        const pane=sheet(g,windows[2],x+.024,x+widthOfPane*width-.024,y(first?.846:.89),y(b),.053)
        const uv=pane.geometry.attributes.uv
        for(let i=0;i<4;i++)uv.setXY(i,.768+.055*(k+uv.getX(i)),.528+.19*uv.getY(i))
        sheet(g,stone,x,x+widthOfPane*width,y(b)-.44,y(b)-.39,.065)
      }
    }else if(mode==='coffee'){
      const main=name.endsWith('-9'),corner=name.endsWith('-8')
      sign(main?'Wonder Coffee':'',corner?.54:main?.55:.41,corner?.68:main?.76:.62,0,1,2)
    }else if(mode==='sign'&&bands[title]){
      const [t,b,l,r]=bands[title]
      sign(title,t/140,b/140,l/200,r/200)
      if(title==='Santander')sign('Ladbrokes',.607,.757,0,.63,1)
    }else if(title){
      // A low wash of light for historic inns and timber frames.
      light(g,0,width*.88,.15,Math.min(2.7,height*.38))
    }
    return true
  }
}
