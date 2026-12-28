import {studioWindows} from './studio-windows.js'
import * as T from 'three'
import {paints,lettering} from './frontage-style.js'

// Fractions along the photographed wall from the viewer's left, then the
// bottom and top of the existing fascia in metres. Keep shared entrances.
const signs={
  1:[['J’s Nail Lounge',0.000,0.943,4.34,5.52,1]],
  2:[['Bank Street Kitchen',0.000,0.490,3.38,4.87,3],['The Pantry',0.490,0.995,3.38,4.87,0]],
  6:[['Boots',0.021,0.917,2.78,3.75,2]],
  7:[['The North Street Café',0.000,0.573,2.85,3.85,1]],
  13:[['The Social',0.000,0.807,3.88,4.60,2]],
  16:[['Ashford Cinema',0.000,0.995,3.36,4.39,1]],
  36:[['ZQIKA',0.000,0.510,5.17,6.82,2],['Dastarkhwan',0.510,1.000,5.17,6.82,1]],
  39:[['Global Bullion Vault',0.000,0.547,4.19,5.91,0],['Spice',0.547,1.000,4.19,5.91,3]],
  42:[['Fireaway',0.000,0.620,3.61,5.26,1],['Khaja',0.620,1.000,3.61,5.26,2]],
  61:[['Biter’s',0.219,0.958,3.68,4.50,0]],
  64:[['Romania Restaurant',0.474,0.979,3.53,4.26,1]],
  66:[['Barber Studios',0.062,1.000,3.43,5.21,2]],
  67:[['Gurkha Villa',0.156,0.740,3.58,4.34,1]],
  68:[['The Beacon Centre',0.094,0.844,3.39,4.11,2]],
  69:[['Barber',0.000,0.224,4.13,5.26,0],['Bank Street Market',0.229,0.958,4.13,5.26,3]],
  71:[['Indian Foods',0.000,0.740,2.91,3.84,0]],

  74:[['Dim Sum & Herbs',0.062,0.344,3.21,4.34,0],['Brooks',0.344,0.599,3.21,4.34,2],['Lucky Star',0.599,0.875,3.21,4.34,1]],
  78:[['Pasal',0.000,0.604,3.62,4.52,0],['Zone',0.604,1.000,3.62,4.52,2]],
  79:[['Convenience Store',0.000,0.354,3.23,4.55,0],['Kathmandu',0.547,0.948,3.23,4.55,1]],
  83:[['DAM',0.115,1.000,3.37,4.45,4]],
  85:[['Imli',0.104,0.786,3.44,4.34,3]],
  88:[['Oriental Health Oasis',0.000,0.823,3.16,4.01,0]],
  89:[['Subway',0.068,0.786,3.49,4.48,0]],
  93:[['Opticians',0.089,0.714,3.89,4.75,4]],
  94:[['Estate Agents',0.000,0.734,3.06,4.18,2]],
  96:[['Property Gallery',.39,1,3.02,4.36,2]],
  95:[['Nail Studios',0.047,0.943,3.83,4.77,1]],
  103:[['Tattoo Studios',0.000,0.917,3.40,4.33,0]],
  104:[['Barber',0.229,1.000,3.56,4.52,2]],
  112:[['The Tea Room',0.094,0.641,3.13,4.66,1]],
  116:[['Salata',0.109,1.000,3.71,4.61,4]],
  120:[['Betfred',0.000,0.865,3.21,4.25,2]],
  123:[['Fusion',0.141,0.922,3.20,4.10,1]],
  125:[['Billy’s',0.052,0.839,2.90,4.39,1]],
  126:[['The Regent',0.073,0.474,3.41,4.93,4],['Weddings & Events',0.521,0.917,3.41,4.93,4]],
  138:[['North Street Studio',0.167,0.682,3.27,3.92,2]],
  143:[['PizzaExpress',0.000,0.896,3.04,4.07,2]],
  157:[['North Street Flowers',0.406,0.714,3.03,3.66,0]],
}

const palette=Object.values(paints)
export function fascia(group,width,[name,left,right,bottom,top,colour]){
  const w=width*(right-left),h=top-bottom,x=width*((left+right)/2-.5)
  const board=document.createElement('canvas')
  board.width=Math.round(w*100);board.height=Math.round(h*100)
  const c=board.getContext('2d')
  c.fillStyle=palette[colour];c.fillRect(0,0,board.width,board.height)
  c.fillStyle=lettering;c.textAlign='center';c.textBaseline='middle'
  const face=colour===2?'system-ui':'Georgia,serif'
  c.font='40px '+face
  c.font=Math.floor(Math.min(board.height*.52,board.width*34/c.measureText(name).width))+'px '+face
  c.fillText(name,board.width/2,board.height*.51)
  const map=new T.CanvasTexture(board)
  map.colorSpace=T.SRGBColorSpace
  const sign=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
  sign.position.set(x,(top+bottom)/2,.075)
  group.add(sign)
  const timber=new T.MeshStandardMaterial({color:palette[colour]})
  for(const y of [bottom,top]){
    const trim=new T.Mesh(new T.BoxGeometry(w,.075,y===top?.22:.16),timber)
    trim.position.set(x,y,.065)
    group.add(trim)
  }
  // A narrow pool of amber light below the fascia, fading towards pavement.
  const glow=new T.Mesh(new T.PlaneGeometry(w,bottom),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v; void main(){float f=sin(3.14159*v.x)*v.y;gl_FragColor=vec4(1.,.59,.23,.31*f*f);}'
  }))
  glow.position.set(x,bottom/2,.025)
  group.add(glow)
}

export async function sideStreets(town,floor,render){
  const response=await fetch('/side-streets/walls.json')
  if(!response.ok)throw Error('Side street survey unavailable')
  const loader=new T.TextureLoader()
  const walls=Object.entries(await response.json()).map(([id,[camera,x,z,X,Z,h,low]])=>{
    const w=Math.hypot(X-x,Z-z),a=Math.atan2(z-Z,X-x)
    const cx=(x+X)/2,cz=(z+Z)/2
    const group=new T.Group(),proposals=new T.Group()
    const depth=Math.abs(cx)<212&&Math.abs(cz)<108?.245:.035
    group.position.set(cx+Math.sin(a)*depth,floor(cx,cz),cz+Math.cos(a)*depth)
    group.rotation.y=a
    group.name='Survey-'+camera+'-'+id
    const geometry=new T.PlaneGeometry(w,h-low+.07,Math.ceil(w),1)
    const p=geometry.attributes.position
    for(let i=0;i<p.count;i++){
      const f=p.getX(i)/w+.5
      p.setY(i,p.getY(i)>0?h:floor(x+(X-x)*f,z+(Z-z)*f)-group.position.y+low-.07)
    }
    const material=new T.MeshStandardMaterial({roughness:1})
    const wall=new T.Mesh(geometry,material)
    wall.receiveShadow=true
    group.add(wall,proposals)
    group.visible=false
    town.add(group)
    let loading=false,retry=0,lastMode
    return (px,pz,range,future)=>{
      const near=Math.hypot(cx-px,cz-pz)<range
      if(near&&!loading&&!material.map&&Date.now()>retry){
        loading=true
        loader.load('/side-streets/'+id+'.jpg',map=>{
          map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
          material.map=map;material.needsUpdate=true
          loading=false;render()
        },undefined,()=>{loading=false;retry=Date.now()+30000})
      }
      group.visible=near&&!!material.map
      if(!group.visible||lastMode===future)return
      lastMode=future
      if(future&&signs[id]&&!proposals.children.length){
        for(const spec of signs[id])fascia(proposals,w,spec)
        studioWindows(proposals,id,w,h,render)
      }
      proposals.visible=future
      material.emissiveMap=material.map
      material.emissive.setHex(future?0x866348:0x373737)
    }
  })
  return (x,z,distance,future)=>{
    const range=distance>480?0:Math.max(95,distance*.8)
    for(const update of walls)update(x,z,range,future)
  }
}
