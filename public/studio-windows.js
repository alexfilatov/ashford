import * as T from 'three'
import {paints,lettering} from './frontage-style.js'

// The same lit interiors serve both the existing High Street and side streets.
let materials
export function interiors(render){
  if(!materials)materials=['interiors','retail','services'].map(name=>{
    const map=new T.TextureLoader().load('/'+name+'.png',render)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=8
    return new T.MeshBasicMaterial({map})
  })
  return materials
}

// A display of framed ink drawings screens the private tattoo rooms.
function gallery(){
  const canvas=document.createElement('canvas')
  canvas.width=1050;canvas.height=420
  const c=canvas.getContext('2d')
  const light=c.createLinearGradient(0,0,0,420)
  light.addColorStop(0,'#352b26');light.addColorStop(.38,'#c48754');light.addColorStop(1,'#463026')
  c.fillStyle=light;c.fillRect(0,0,1050,420)
  for(let i=0;i<4;i++){
    c.save()
    c.translate(140+i*255,207)
    c.fillStyle='#241c16';c.fillRect(-107,-143,214,286)
    c.fillStyle=lettering;c.fillRect(-98,-134,196,268)
    c.strokeStyle='#29372e';c.lineWidth=2.4
    for(let k=0;k<8+i*2;k++){
      c.rotate(Math.PI/(4+i))
      c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-35,20,-14,65,0,86)
      c.bezierCurveTo(14,65,35,20,0,0);c.stroke()
      c.beginPath();c.arc(0,48,7+i,0,2*Math.PI);c.stroke()
      c.beginPath();c.moveTo(0,58);c.lineTo(0,83);c.stroke()
    }
    c.restore()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return new T.MeshBasicMaterial({map})
}

// Each rectangle follows its own window in the source panorama. The
// shuttered unit's new entrance is illustrative, subject to a site survey.
const bays={
  2:[1,0,.03,.91,.50,.96,.36,.5],
  66:[12,2,.218,1,.581,.999,.56,.74],
  94:[20,2,.01,.632,.539,.801],
  95:[22,1,.082,.89,.647,.895,.69,.754],
  103:[null,0,.016,.902,.53,.924,.23,.36],
  143:[1,2,.108,.845,.547,.938,.51,.61]
}
export function studioWindows(group,id,w,h,render){
  if(!bays[id])return
  const [kind,colour,left,right,top,bottom,door,end]=bays[id]
  const mat=kind===null?gallery():interiors(render)[Math.min(2,kind>>2)]
  const grid=kind===null?1:kind>=8?4:2,tile=kind===null?0:kind>=8?kind-8:kind%4
  const frame=new T.MeshStandardMaterial({color:Object.values(paints)[colour]})
  const x=t=>w*(t-.5),high=h*(1-top),low=h*(1-bottom)
  function bar(a,b,y,Y,material=frame){
    const mesh=new T.Mesh(new T.BoxGeometry(b-a,Y-y,.095),material)
    mesh.position.set((a+b)/2,(Y+y)/2,.11)
    group.add(mesh)
    return mesh
  }
  const panes=door?[[left,door],[end,right]]:[[left,right]]
  for(const [a,b] of panes){
    const geo=new T.PlaneGeometry((b-a)*w,high-low)
    const uv=geo.attributes.uv
    for(let i=0;i<4;i++){
      const t=(a-left+uv.getX(i)*(b-a))/(right-left)
      uv.setXY(i,(tile%grid+.025+.95*t)/grid,(grid-1-Math.floor(tile/grid)+.025+.95*uv.getY(i))/grid)
    }
    const pane=new T.Mesh(geo,mat)
    pane.position.set(x((a+b)/2),(high+low)/2,.065)
    group.add(pane)
    bar(x(a),x(b),low-.11,low)
    if(id==='103'||id==='66')bar(x(a),x(b),0,low)
    const count=Math.ceil((b-a)*w/2.4)
    for(let j=0;j<=count;j++){
      const mid=x(a+(b-a)*j/count)
      bar(mid-.045,mid+.045,low,high)
    }
  }
  if(door){
    bar(x(door),x(end),0,high)
    const glass=bar(x(door)+.09,x(end)-.09,.32,high-.13,new T.MeshStandardMaterial({color:0x493428,emissive:0x483025}))
    const pull=x(end)-.16
    const handle=bar(pull-.024,pull+.024,.9,1.36,new T.MeshBasicMaterial({color:0xe0bd74}))
    handle.position.z+=.08
    glass.position.z+=.015
  }
}
