import {compact,mobilePhotos,mobileImage,modelPath} from './mobile.js'
import {loadEdits} from './map-edits.js'
import {startImproving} from './improve.js'
import {buildFrontages} from './survey-panels.js'
import {download,modelBytes,streamFronts} from './model-loader.js'
import {streetDetails} from './street-details.js'
import {retailFronts} from './retail-fronts.js'
import {landmarks} from './landmarks.js'
import {upperDetails} from './upper-details.js'
import {cornerFronts} from './corner-fronts.js'
import {elevationDepth} from './elevation-depth.js'
import {highStreet89} from './row89.js'
import {churchRow} from './church-row.js'
import {marketRow} from './row46.js'
import {northFronts} from './row98.js'
import {surveyedRow} from './row83.js'
import {lowerStreet} from './row21.js'
import {layoutEditor} from './layout-editor.js'
import {layoutModels} from './layout-models.js'
import {furniture,describe} from './layout.js'
import {startWalk} from './town-hall.js'
import {unread} from './participation.js'
import {restorationExample} from './restoration.js'
import {alignShopPhotos} from './high-street-bays.js'
import {destinations} from './destinations.js'
import {sideStreets} from './side-streets.js'
import {district,cx,cz,radius,roofTiles,brickwork} from './district.js'
import * as T from 'three'
import {streetPaving} from './paving.js'
import {plantTrees} from './trees.js'
import {avatar} from './avatar.js'
import {oilAll,oilSky} from './oil.js'
import {paint} from './minimap.js'
import {skins} from './skins.js'
import {people} from './people.js'
import {actions as futureActions} from './vision.js'
import {futureStreet} from './future.js'
import {at as shopAt,near as shopsNear,show as showShop} from './businesses.js'
import {shopMarks} from './marks.js'
import { GLTFLoader } from './vendor/examples/jsm/loaders/GLTFLoader.js'
const $=s=>document.querySelector(s)
const canvas=$('canvas'), hint=$('#hint'), panel=$('aside'), section=$('section')
const legacy=new URLSearchParams(location.search).has('legacy')
$("#versions").hidden=legacy
let updateStreets,area,focusPoint,photos,crowd,marks
const limits=legacy?[100,56]:[212,108]
// Neither directory should block the 3D scene.
const dataset={places:[]}
const trade={businesses:[]}
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
if(compact)T.DefaultLoadingManager.setURLModifier(mobileImage)
renderer.setPixelRatio(Math.min(devicePixelRatio,compact?1.5:2))
canvas.addEventListener('webglcontextlost',()=>{
  hint.textContent='Restoring the 3D view…'
})
canvas.addEventListener('webglcontextrestored',()=>{
  renderer.shadowMap.needsUpdate=true
  if(town){tips();redraw()}
  else hint.textContent='Loading High Street…'
})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.08,1200)
const sun=new T.DirectionalLight(0xffefd5,2.2)
sun.position.set(-135,280,165)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-245,right:245,top:215,bottom:-215,near:1,far:720})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.mapSize.setScalar(compact?1024:3072)
sun.shadow.normalBias=.085
sun.shadow.bias=-.00025
const ambient=new T.HemisphereLight(0xfffaf4,0xc6d5e6,1.85)
scene.add(sun,ambient)
const sky=legacy?null:oilSky(()=>render())
const target=new T.Vector3(),eye=new T.Vector3(),ray=new T.Raycaster()
const currentFronts=[]
let showDepth
let town,walking=false,yaw,pitch,distance,ideas=[],draft=null,selected=null,future=false,setPaving=()=>{},evening
const showLayout=layoutModels(scene,floor)
let editor=null,proposal,reviewing=false,layoutVisible=true
const keys=new Set(),fingers=new Map()
// Third-person walker. boom is the chosen camera distance and reach the one that fits between walls.
const person=avatar(),stick={x:0,y:0},touch=matchMedia('(pointer:coarse)')
person.root.visible=false
scene.add(person.root)
let boom=legacy?0:4.2,reach=boom,facing=0,stride=0,pace=0,air=0,rise=0,easing=false
function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  renderer.setSize(w,h,false)
  camera.aspect=w/h
  // Keep a shifted view in proportion when a phone's address bar slides away.
  const v=camera.view
  if(v?.enabled)camera.setViewOffset(w,h,v.offsetX*w/v.fullWidth,v.offsetY*h/v.fullHeight,w,h)
  camera.updateProjectionMatrix()
}
function tips(){
  const tap=touch.matches?'Tap':'Click'
  const idea=future?tap+' a surface to add an idea':tap+' anywhere to add an idea, or ⓘ for a shop'
  hint.textContent=!walking?touch.matches?'Pinch to zoom · Tap to add an idea':'Drag to rotate · '+(future?'Scroll to zoom · '+idea:'Zoom in to see the ⓘ on each shop · '+tap+' anywhere else to add an idea'):
    touch.matches?'Drag to look · Tap to add an idea':'WASD to move · Shift to run · Space to jump · M for map · '+idea
}
// On a phone the hint leaves once there has been time to read it, and returns when it changes.
let hintTimer
new MutationObserver(()=>{
  hint.classList.remove('read')
  clearTimeout(hintTimer)
  hintTimer=setTimeout(()=>{if(town)hint.classList.add('read')},5500)
}).observe(hint,{childList:true})
// On a phone, search and the gestures each open from one button.
function unfold(button,open){
  button.setAttribute('aria-expanded',open)
  if(button.id==='find')document.body.classList.toggle('searching',open)
  else $('#gestures').classList.toggle('open',open)
}
for(const button of [$('#find'),$('#social')])button.onclick=()=>{
  unfold(button,button.getAttribute('aria-expanded')!=='true')
  if(document.body.classList.contains('searching'))$('#search').focus()
}
function reset(walk=false){
  unfold($('#find'),false)
  focusPoint=null
  walking=walk
  keys.clear()
  stick.x=stick.y=pace=air=rise=0
  $('#stick').hidden=$('#jump').hidden=!walk||!touch.matches
  $('#minimap').hidden=!walk||!area
  $('#gestures').hidden=!walk||!crowd
  $('#map').classList.toggle('on',!walk)
  $('#walk').classList.toggle('on',walk)
  yaw=walk?-Math.PI/2:2.91
  pitch=walk?.04:.88
  eye.set(-51,1.75,-21)
  target.set(0,4,0)
  distance=Math.max(180,254/camera.aspect)+28
  if(!legacy){
    yaw=walk?-1.86:2.94
    pitch=walk?-.055:.93
    eye.set(-101,0,-23)
    eye.y=floor(eye.x,eye.z)+1.68
    target.set(-21,4,-4)
    distance=Math.max(216,352/camera.aspect)
    camera.fov=walk?68:48
  }
  camera.far=legacy?Math.max(1200,distance*2):12000
  camera.updateProjectionMatrix()
  tips()
  scene.background=legacy?walk?new T.Color(0xc8e4ee):null:future?evening.sky:sky
  scene.fog=walk?new T.FogExp2(legacy?0xc8e4ee:future?0x84768b:0xd5ded8,.006):null
  if(!town)hint.textContent='Loading High Street…'
  facing=yaw
  reach=boom
  if(walk)canvas.focus({preventScroll:true})
  render()
}
function setVersion(value,explain=true){
  if(legacy)return
  future=!!value
  showDepth?.(!future)
  for(const row of currentFronts)row.visible=!future
  $('#today').classList.toggle('on',!future)
  $('#future').classList.toggle('on',future)
  $('#today').setAttribute('aria-pressed',String(!future))
  $('#future').setAttribute('aria-pressed',String(future))
  $('#concept').hidden=!future
  $('#plan-open').hidden=!future
  setPaving(future)
  if(future&&town&&!evening)evening=futureStreet(scene,town,originalFloor,render)
  if(evening)evening.root.visible=future
  if(!future&&mode==='future-plan')closePanel()
  sun.intensity=future?.55:2.2
  sun.color.set(future?0xffac78:0xffefd5)
  ambient.color.set(future?0xa5b8f8:0xfffaf4)
  ambient.intensity=future?1.05:1.85
  if(!legacy){scene.background=future?evening?.sky:sky;if(scene.fog)scene.fog.color.set(future?0x84768b:0xd5ded8)}
  document.body.classList.toggle('future-view',future)
  tips()
  const url=new URL(location.href)
  future?url.searchParams.set('vision','future'):url.searchParams.delete('vision')
  history.replaceState(null,'',url)
  if(updateEdits)updateEdits()
  else render()
  if(future&&explain){
    try{
      if(sessionStorage.futureIntro)return
      sessionStorage.futureIntro='1'
    }catch{}
    $('#vision-intro').showModal()
  }
}
// Stand at x,z and look towards X,Z.
function arrive(x,z,X,Z,tilt=.1){
  reset(true)
  eye.set(x,floor(x,z)+1.68,z)
  yaw=facing=Math.atan2(x-X,z-Z)
  pitch=tilt
  reach=fit()
  render()
}
// Look straight at a wall, clear of the open panel. Returns a way back to the earlier view.
function faceWall(centre,nx,nz,width,height){
  const before={walking,yaw,pitch,distance,target:target.clone(),eye:eye.clone()}
  const w=canvas.clientWidth,h=canvas.clientHeight,small=innerWidth<=850&&innerHeight>500
  // The part of the screen the panel leaves free.
  const freeW=small||panel.hidden?w:w-400,freeH=small&&!panel.hidden?Math.max(120,h-innerHeight*.6):h
  reset()
  target.copy(centre)
  yaw=Math.atan2(nx,nz)
  const tan=Math.tan(camera.fov*Math.PI/360)
  distance=Math.max(9,1.35*Math.max(width*h/freeW,height*h/freeH)/2/tan+2)
  // Rise until no building across the street is in the way.
  for(pitch=.12;pitch<1.1;pitch+=.12){
    const v=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
    // The foot of the wall must be in sight as well as its middle.
    const side=new T.Vector3(nz,0,-nx).setLength(width*.45),at=centre.clone().addScaledVector(v,distance)
    const clear=[[0,0],[-1,-.42],[1,-.42]].every(([s,up])=>{
      const from=centre.clone().addScaledVector(side,s),to=at.clone()
      from.y+=height*up
      to.sub(from).normalize()
      ray.set(from.addScaledVector(to,1),to)
      return !ray.intersectObject(town,true).some(hit=>hit.distance<at.distanceTo(from))
    })
    if(clear)break
  }
  camera.setViewOffset(w,h,(w-freeW)/2,(h-freeH)/2,w,h)
  render()
  return ()=>{
    camera.clearViewOffset()
    if(before.walking)reset(true)
    ;({yaw,pitch,distance}=before)
    facing=yaw
    target.copy(before.target)
    eye.copy(before.eye)
    render()
  }
}
// Longest camera distance with no building between the walker and the camera.
function fit(){
  const flat=Math.cos(pitch),blocked=(x,z)=>(area?area.inside(x,z):!free(x,z))
  for(let d=.25;d<=boom+.25;d+=.25){
    if(blocked(eye.x+Math.sin(yaw)*flat*d,eye.z+Math.cos(yaw)*flat*d))return Math.max(0,d-.5)
  }
  return boom
}
function render(){
  if(!town)return
  const v=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
  if(walking){
    const fits=fit()
    if(fits<reach)reach=fits
    easing=fits-reach>.01
    const third=reach>.9,focus=eye.clone()
    if(third)focus.y+=.12
    camera.position.copy(focus)
    if(third)camera.position.addScaledVector(v,reach)
    camera.position.y=Math.max(camera.position.y,floor(camera.position.x,camera.position.z)+.35)
    camera.lookAt(third?focus:focus.sub(v))
    person.root.visible=third
    person.root.position.set(eye.x,eye.y-1.68,eye.z)
    person.root.rotation.y=facing
  }else{
    person.root.visible=false
    camera.position.copy(target).addScaledVector(v,distance)
    camera.lookAt(target)
  }
  const centre=walking?eye:target
  mobilePhotos?.update(centre.x,centre.z,walking?0:distance)
  updateStreets?.(centre.x,centre.z,walking?0:distance,future)
  area?.update(centre.x,centre.z,walking?0:distance)
  const near=walking?.08:Math.max(.08,distance/1000)
  if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
  crowd?.place(camera,canvas,walking)
  marks?.place(camera,canvas.clientHeight,!adminMap&&!editor&&!reviewing&&!future&&mode!=='photo')
  renderer.render(scene,camera)
  const labels=$('#districtLabels')
  labels.hidden=walking||distance<1250||!area||!panel.hidden
  if(!labels.hidden){
    const placed=[]
    for(const el of labels.children){
      const p=el.anchor.clone().project(camera)
      const x=(1+p.x)*canvas.clientWidth/2,y=(1-p.y)*canvas.clientHeight/2
      el.hidden=x<55||x>canvas.clientWidth-55||y<75||y>canvas.clientHeight-65||
        placed.some(([a,b])=>Math.abs(a-x)<125&&Math.abs(b-y)<30)
      if(el.hidden)continue
      placed.push([x,y])
      el.style.left=x+'px'
      el.style.top=y+'px'
    }
  }
  const marker=$('#location')
  marker.hidden=true
  if(focusPoint&&!walking){
    const screen=focusPoint.clone().project(camera)
    marker.hidden=Math.abs(screen.z)>1
    marker.style.left=(screen.x+1)*50+'%'
    marker.style.top=(1-screen.y)*50+'%'
  }
  for(const el of $('#pins').children){
    const p=el.anchor.clone().project(camera)
    el.hidden=p.z>1||p.z< -1||Math.abs(p.x)>1||Math.abs(p.y)>1
    if(!el.hidden && walking){
      const delta=el.anchor.clone().sub(camera.position),away=delta.length()
      // Checking for walls in between is slow, so keep each answer for a moment.
      if(away<=45&&!(performance.now()-el.checked<300)){
        ray.set(camera.position,delta.normalize())
        el.behind=(ray.intersectObject(town,true)[0]?.distance??Infinity)<away-.35
        el.checked=performance.now()
      }
      el.hidden=away>45||el.behind
    }
    el.style.left=(p.x+1)*50+'%'
    el.style.top=(1-p.y)*50+'%'
  }
  overlay()
}
function pins(){
  $('#pins').replaceChildren()
  for(const row of [...ideas,...(draft?[{point:draft}]:[])]){
    if(editor||reviewing||row.project&&row.id!==selected)continue
    const el=document.createElement('button')
    el.className='pin'
    el.textContent=row.id?'▲ '+row.score:'+'
    el.title=row.title||'New idea'
    el.anchor=new T.Vector3(...row.point)
    if(row.id)el.onclick=()=>detail(row.id)
    $('#pins').append(el)
  }
  render()
}
let improvePick,updateEdits
const draftId=new URLSearchParams(location.search).get('draft')
const adminMap=!legacy&&new URLSearchParams(location.search).has('improve')
if(adminMap){
  startImproving({canvas,camera,node,openPanel,section,render,locationText}).then(pick=>{improvePick=pick})
    .catch(()=>location.replace('/admin.html'))
}
function pick(e){
  if(draftId||!town||mode==='photo')return
  if(adminMap&&!editor){
    if(!improvePick)return
    const bounds=canvas.getBoundingClientRect()
    ray.setFromCamera({x:2*(e.clientX-bounds.left)/bounds.width-1,y:1-2*(e.clientY-bounds.top)/bounds.height},camera)
    const targets=[town]
    if(future&&evening)targets.push(evening.root)
    const surface=ray.intersectObjects(targets,true).find(h=>{
      const mat=h.object.material
      if(!h.object.isMesh||!(Array.isArray(mat)?mat[h.face?.materialIndex]:mat)?.visible)return false
      for(let m=h.object;m;m=m.parent)if(!m.visible)return false
      return true
    })
    if(surface&&radius(surface.point.x,surface.point.z)<=1000)improvePick(e,surface,future)
    return
  }
  const shop=!editor&&marks?.at(e,camera,canvas,town)
  if(shop)return business(shop)
  const r=canvas.getBoundingClientRect()
  ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera)
  const hit=ray.intersectObject(town,true)[0]
  if(editor){
    if(mode==='layout')editor.place(hit?.object.name==='Ground'?hit.point:null)
    return
  }
  if(future&&evening){
    const shop=ray.intersectObjects(evening.shops,false)[0]
    if(shop&&shop.distance<(hit?.distance??Infinity)){
      const {upperAt,action}=shop.object.userData
      const id=upperAt!==undefined&&shop.uv.y>upperAt?'whole-front':action
      return showFuturePlan(futureActions.find(a=>a.id===id))
    }
  }
  if(hit&&(legacy||radius(hit.point.x,hit.point.z)<=1000))compose(hit.point.toArray().map(n=>+n.toFixed(3)),hit)
}
function zoom(f){
  if(walking){
    if(legacy)return
    // Zooming all the way in gives a first-person view.
    boom=T.MathUtils.clamp((boom||1.2)*f,0,9)
    if(boom<1.2)boom=0
    reach=Math.min(reach,boom)
    return render()
  }
  distance=T.MathUtils.clamp(distance*f,7,area?Math.max(3000,2900/camera.aspect):Math.max(560,495/camera.aspect))
  render()
}
function pan(dx,dy){
  const scale=distance*.9/canvas.clientHeight
  target.x-=scale*(Math.cos(yaw)*dx+Math.sin(yaw)*dy)
  target.z+=scale*(Math.sin(yaw)*dx-Math.cos(yaw)*dy)
  if(area){
    const r=radius(target.x,target.z)
    if(r>998){
      target.x=cx+(target.x-cx)*998/r
      target.z=cz+(target.z-cz)*998/r
    }
    target.y=floor(target.x,target.z)+3
    return
  }
  target.clamp(new T.Vector3(-limits[0],-15,-limits[1]),new T.Vector3(limits[0],50,limits[1]))
}
let moved=false,origin
const gap=()=>{const [a,b]=fingers.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)||1}
canvas.onpointerdown=e=>{
  unfold($('#find'),false)
  canvas.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,e)
  origin=e
  moved=fingers.size>1
}
canvas.onpointermove=e=>{
  const old=fingers.get(e.pointerId)
  if(!old){
    const shop=e.pointerType==='mouse'&&marks?.at(e,camera,canvas,town)
    canvas.style.cursor=shop?'pointer':''
    canvas.title=shop?'About '+shop.name:''
    return
  }
  if(Math.hypot(e.clientX-origin.clientX,e.clientY-origin.clientY)>4)moved=true
  if(!moved)return
  const multi=fingers.size===2, before=multi?gap():1
  fingers.set(e.pointerId,e)
  const dx=e.clientX-old.clientX,dy=e.clientY-old.clientY
  if(walking&&multi)zoom(before/gap())
  else if(!walking&&(multi||e.shiftKey||e.buttons===2)){
    pan(dx/(multi?2:1),dy/(multi?2:1))
    if(multi)zoom(before/gap())
  }else{
    yaw-=dx*.006
    pitch=T.MathUtils.clamp(pitch+dy*(walking?-.005:.005),walking?-1.25:.1,walking?1.25:1.54)
  }
  render()
}
canvas.onpointerup=e=>{
  fingers.delete(e.pointerId)
  if(!moved&&e.button===0)pick(e)
}
canvas.onpointercancel=e=>fingers.delete(e.pointerId)
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0012))}
$('#plus').onclick=()=>zoom(.75)
$('#minus').onclick=()=>zoom(1.33)
$('#map').onclick=()=>{
  if(!walking||!area)return reset()
  const point=eye.clone(),angle=yaw
  reset()
  target.copy(point)
  yaw=angle
  distance=100
  render()
}
$('#home').onclick=()=>reset(walking)
$('#walk').onclick=()=>{
  closePanel()
  if(walking)return
  if(!area||(!focusPoint&&target.x===-21&&target.z===-4))return reset(true)
  walkTo(target.x,target.z)
}
// Stand a few steps away from someone, facing them.
function meet({x,z}){
  leap(()=>{
    for(let r=2.4;r<8;r+=.8)for(let j=0;j<12;j++){
      const a=x+r*Math.sin(j*Math.PI/6),b=z+r*Math.cos(j*Math.PI/6)
      if(free(a,b))return arrive(a,b,x,z)
    }
    walkTo(x,z)
  })
}
function walkTo(x,z){
  const path=area.pathNear(x,z,free)
  if(path){
    const [a,b]=path
    return arrive(a,b,x,z)
  }
  // Find open ground outside the selected footprint, facing the destination.
  for(let r=10;r<150;r+=2)for(let j=0;j<32;j++){
    const angle=yaw+j*Math.PI/16
    const a=x+r*Math.sin(angle),b=z+r*Math.cos(angle)
    if(!free(a,b))continue
    return arrive(a,b,x,z)
  }
  hint.textContent='Choose a location closer to open ground'
}
window.onresize=()=>{resize();render()}
const keyName=e=>({ArrowUp:'w',ArrowLeft:'a',ArrowRight:'d',ArrowDown:'s'}[e.key]||e.key.toLowerCase())
window.onkeydown=e=>{
  if($('#voice-dialog').open||$('#vision-intro').open||$('#welcome').open)return
  if(e.key==='Escape'){
    closePanel()
    $('#matches').hidden=true
    if(document.body.classList.contains('searching')){unfold($('#find'),false);$('#find').focus()}
  }
  if(e.target.matches('input,textarea,select'))return
  if(!walking||!panel.hidden||$('#atlas').open||e.ctrlKey||e.metaKey||e.altKey)return
  const k=keyName(e)
  if(k===' '&&e.target.matches('button,a'))return
  if(['a','s','d','w','shift',' '].includes(k)){
    e.preventDefault()
    if(k===' '&&!e.repeat)jump()
    else keys.add(k)
  }
  if(k==='m'&&!e.repeat)atlas()
  if(crowd&&!e.repeat&&'123'.includes(k))crowd.act(['wave','point','cheer'][k-1])
  if(k==='e'&&!e.repeat&&!$('#nearby').hidden){e.preventDefault();$('#nearby').click()}
}
window.onkeyup=e=>keys.delete(keyName(e))
window.onblur=()=>keys.clear()
const thumb=$('#stick')
thumb.onpointerdown=e=>{thumb.setPointerCapture(e.pointerId);thumb.onpointermove(e)}
thumb.onpointermove=e=>{
  if(!thumb.hasPointerCapture(e.pointerId))return
  const r=thumb.getBoundingClientRect(),half=r.width/2
  const x=(e.clientX-r.left)/half-1,y=(e.clientY-r.top)/half-1,push=Math.max(1,Math.hypot(x,y))
  stick.x=x/push
  stick.y=y/push
  thumb.firstElementChild.style.transform='translate('+stick.x*32+'px,'+stick.y*32+'px)'
}
thumb.onlostpointercapture=()=>{stick.x=stick.y=0;thumb.firstElementChild.style.transform=''}
function jump(){if(walking&&!air)rise=4.9}
$('#jump').onpointerdown=e=>{e.preventDefault();jump()}
$('#jump').onclick=e=>{if(!e.detail)jump()}
// Sample vertical surfaces at waist height once to avoid raycasting every frame.
const walls=new Set()
const elevation=new Float32Array(213*109)
function floor(x,z){return area?area.floor(x,z):originalFloor(x,z)}
// Floor height including the bandstand's platform.
function ground(x,z){
  const y=floor(x,z)
  if(Math.hypot(x+85.25,z+17.96)<3.45)return y+.5
  if(!town?.userData.fountain)return y
  const [cx,cz,level]=town.userData.fountain
  const r=Math.hypot(x-cx,z-cz)
  if(r<.82)return level+.04
  if(r<2.78)return level-.19+.027*r
  if(r<4.8)return Math.max(y,level+.05-.155*Math.max(0,r-3.19))
  return y
}
function originalFloor(x,z){
  if(legacy)return 0
  const u=T.MathUtils.clamp((x+212)/2,0,211.999)
  const v=T.MathUtils.clamp((z+108)/2,0,107.999)
  const i=Math.floor(u)+213*Math.floor(v),a=u%1,b=v%1
  return (1-b)*((1-a)*elevation[i]+a*elevation[i+1])+b*((1-a)*elevation[i+213]+a*elevation[i+214])
}
const key=(x,z)=>Math.round(x*4)*2000+Math.round(z*4)
function collisions(mesh){
  const g=mesh.geometry,p=g.attributes.position
  for(let i=0;i<(g.index?.count??p.count);i+=3){
    const pts=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,g.index?g.index.getX(i+k):i+k).applyMatrix4(mesh.matrixWorld))
    if(!legacy)for(const v of pts)v.y-=floor(v.x,v.z)
    const cut=[]
    pts.forEach((a,k)=>{
      const b=pts[(k+1)%3]
      if((a.y<1)!==(b.y<1))cut.push(a.clone().lerp(b,(1-a.y)/(b.y-a.y)))
    })
    if(cut.length===2){
      const steps=Math.ceil(cut[0].distanceTo(cut[1])*8)||1
      for(let j=0;j<=steps;j++){
        const v=cut[0].clone().lerp(cut[1],j/steps)
        walls.add(key(v.x,v.z))
      }
    }
  }
}
function free(x,z){
  if(future&&evening?.blocked(x,z))return false
  if(area?(radius(x,z)>999||area.inside(x,z)):Math.abs(x)>limits[0]-1||Math.abs(z)>limits[1]-1)return false
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(walls.has(key(x+i*.25,z+j*.25)))return false
  return true
}
// From high above only the name tags move, so there is no need to redraw the town.
function refresh(){
  if(walking||distance<220)render()
  else crowd.place(camera,canvas,false)
}
let last=0
function tick(now){
  requestAnimationFrame(tick)
  const dt=Math.min(.04,(now-last)/1000)
  last=now
  if(!town)return
  const lively=crowd?.step(now,dt)
  crowd?.report(walking?{x:eye.x,z:eye.z,facing,pace,air}:null)
  if(lively&&$('#atlas').open)chart()
  if(!walking)return lively&&refresh()
  const d=new T.Vector3(keys.has('d')-keys.has('a')+stick.x,0,keys.has('s')-keys.has('w')+stick.y)
  const push=Math.min(1,d.length()),moving=push>.12
  if(!moving&&pace<.02&&!air&&!rise&&!easing&&!lively)return
  const run=keys.has('shift')||Math.hypot(stick.x,stick.y)>.88
  pace+=((moving?(run?7.4:3.1*push):0)-pace)*(1-Math.exp(-dt*9))
  if(!moving&&pace<.02)pace=0
  if(moving){
    // Swing the view behind the walker while they turn.
    if(boom)yaw-=d.x*dt*.9
    const want=Math.atan2(-d.x,-d.z)+yaw
    facing+=Math.atan2(Math.sin(want-facing),Math.cos(want-facing))*(1-Math.exp(-dt*11))
    d.normalize().applyAxisAngle(new T.Vector3(0,1,0),yaw)
    // Short steps, so that running cannot skip through a wall.
    const steps=Math.ceil(pace*dt/.12)
    for(let i=0;i<steps;i++){
      const x=eye.x+d.x*pace*dt/steps,z=eye.z+d.z*pace*dt/steps
      if(free(x,eye.z))eye.x=x
      if(free(eye.x,z))eye.z=z
    }
  }
  if(rise||air){
    air+=rise*dt-7*dt*dt
    rise-=14*dt
    if(air<=0)air=rise=0
  }
  const speed=T.MathUtils.clamp((pace-3.1)/4.3,0,1)
  stride+=pace*dt*Math.PI*2/(1.55+1.5*speed)
  person.pose(stride,speed,Math.min(1,pace/1.6),air,...(crowd?.mine()||[]))
  if(easing)reach+=(fit()-reach)*(1-Math.exp(-dt*5))
  eye.y=legacy?(Math.hypot(eye.x+33,eye.z+21)<5?2.5:1.75):
    ground(eye.x,eye.z)+1.68
  eye.y+=air
  render()
}
resize()
// The High Street is stored compressed, which halves the download.
let pendingRender=false
function redraw(){
  if(pendingRender)return
  pendingRender=true
  requestAnimationFrame(()=>{
    pendingRender=false
    render()
  })
}
let loadingStep='download'
const load=async()=>{
  const file=await download(legacy?'/legacy.glb':modelPath,async r=>modelBytes(await r.arrayBuffer()),
    legacy?'/legacy.glb':compact?'/ashford.glbz':'/vendor/ashford.glb')
  loadingStep='decode'
  const manager=new T.LoadingManager()
  if(!legacy){
    manager.setURLModifier(url=>url.replace('/photos/','/oil/'))
    streamFronts(manager,redraw)
  }
  return new GLTFLoader(manager).parseAsync(file,'/')
}
load().then(model=>{
  loadingStep='render'
  town=model.scene
  town.updateMatrixWorld(true)
  if(!legacy){
    alignShopPhotos(town)
    const mesh=town.getObjectByName('Ground')
    // The exporter omits normals on flat meshes. Shadow lookup still
    // needs vertex normals even when lighting uses face derivatives.
    mesh.geometry.computeVertexNormals()
    town.getObjectByName('Detail').geometry.computeVertexNormals()
    mesh.material.flatShading=false
    const p=mesh.geometry.attributes.position
    for(let i=0;i<p.count;i++)elevation[(p.getX(i)+212)/2+213*(p.getZ(i)+108)/2]=p.getY(i)
    mesh.material.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
    town.getObjectByName('Facades').material.map.anisotropy=4
    streetPaving(mesh.material,render)
    setPaving=mesh.material.userData.setFuture||(()=>{})
    setVersion(new URLSearchParams(location.search).get('vision')==='future',false)
    plantTrees(town,originalFloor)
    // Slats and bollards are below the mesh collision slice. Rasterise their
    // footprints on the same quarter-metre grid as building walls.
    for(const [x,z,a] of town.userData.benches){
      for(let i=-5;i<=5;i++)for(let j=-1;j<=1;j++){
        walls.add(key(x+i*.18*Math.cos(a)-j*.21*Math.sin(a),z+i*.18*Math.sin(a)+j*.21*Math.cos(a)))
      }
    }
    // The raised grass bed between the four Park Mall seats.
    const [lx,lz,angle]=town.userData.lawn
    for(let i=-26;i<=26;i++)for(let j=-7;j<=7;j++){
      walls.add(key(lx+.2*(i*Math.cos(angle)-j*Math.sin(angle)),lz+.2*(i*Math.sin(angle)+j*Math.cos(angle))))
    }
    for(const [x,z] of town.userData.bollards)walls.add(key(x,z))
    for(const [x,z] of town.userData.trees){
      for(const s of [-.15,.15])for(const t of [-.15,.15])walls.add(key(x+s,z+t))
    }
  }
  if(!legacy)for(const [name,pattern] of [['Roofs',roofTiles],['Walls',brickwork]]){
    const {material}=town.getObjectByName(name)
    material.defines={...material.defines,USE_UV:''}
    // The two shaders differ only here, so each needs its own key.
    material.customProgramCacheKey=()=>name
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+pattern)
    }
  }
  town.traverse(m=>{
    if(m.name.startsWith('Photo') && m.material?.map)m.material.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
    if(m.isMesh){m.receiveShadow=true;m.castShadow=m.name!=='Ground';if(legacy||m.name.startsWith('Photo')||['Detail','Facades','Walls'].includes(m.name))collisions(m)}
  })
  if(!legacy){
    oilAll(town)
    const builders=[surveyedRow,highStreet89,northFronts,lowerStreet,marketRow,
      churchRow,cornerFronts,upperDetails,landmarks,retailFronts,streetDetails]
    currentFronts.push(...buildFrontages(town,redraw,builders))
    // Hidden Today geometry must not intercept clicks on future shops.
    for(const row of currentFronts)row.raycast=()=>row.visible
    showDepth=elevationDepth(town,currentFronts)
    showDepth(!future)
    for(const row of currentFronts)row.visible=!future
  }
  mobilePhotos?.index(town)
  scene.add(town)
  reset(walking)
  renderer.shadowMap.autoUpdate=false
  requestAnimationFrame(tick)
  openSharedIdea()
  if(!legacy)district(town,originalFloor,render).then(result=>{
    area=result
    mobilePhotos?.index(town)
    sideStreets(town,floor,render).then(update=>{updateStreets=update;render()}).catch(console.error)
    oilAll(scene)
    $('#minimap').hidden=!walking
    photos=skins({town,area,floor,render,node,visitor,section,closePanel,showPanel:openPanel,face:faceWall,anisotropy:Math.min(8,renderer.capabilities.getMaxAnisotropy())})
    crowd=people({scene,ground,inside:area.inside,node,section,showPanel:openPanel,visit:meet,jacket:person.jacket,changed:()=>{if($('#atlas').open)chart()}})
    $('#gestures').hidden=!walking
    setupSearch()
    loadEdits({scene,node,canvas,render,id:draftId,isFuture:()=>future,focus:data=>{
      reset()
      target.fromArray(data.point)
      const v=new T.Vector3().fromArray(data.camera).sub(target)
      distance=T.MathUtils.clamp(v.length(),5,22)
      yaw=Math.atan2(v.x,v.z)
      pitch=Math.atan2(v.y,Math.hypot(v.x,v.z))
    }}).then(update=>{updateEdits=update}).catch(error=>{
      if(draftId)node('a','Draft unavailable · Back to requests',canvas.parentElement,'map-admin').href='/admin.html'
      console.warn(error)
    })
    if(pendingLandmark){
      arrive(...views[pendingLandmark])
      pendingLandmark=null
    }
    checkWalk()
    if(!sharedIdea&&new URLSearchParams(location.search).has('design')&&!selected)design()
    if(trade.businesses.length)marks=shopMarks(scene,trade.businesses,floor,free,town)
    if(new URLSearchParams(location.search).has('propose'))hint.textContent='Tap a building or the street to place your idea'
    const review=new URLSearchParams(location.search).get('review')
    if(review&&sessionStorage.owner)photos.review(review)
    render()
  }).catch(error=>{
    console.error(error)
    $('#search').placeholder='Wider map unavailable'
    hint.textContent='High Street only · Reload to retry the wider map'
  })
}).catch(error=>{
  console.error('High Street failed to start',error)
  const failure=$('#load-error')
  failure.querySelector('p').textContent={
    download:'The model download failed twice. Check your connection and retry.',
    decode:'The browser couldn’t read the 3D model. Please reload the page.',
    render:'The model downloaded, but the 3D scene couldn’t start. Try another browser.'
  }[loadingStep]
  failure.querySelector('samp').textContent=loadingStep+' · '+error.name+' · '+error.message
  failure.showModal()
})
if(!legacy)download('/places.json',r=>r.json()).then(data=>{
  Object.assign(dataset,data)
  $('#street').hidden=false
  refreshSearch?.()
}).catch(error=>console.warn('Place names did not load',error))
if(!legacy)download('/businesses.json',r=>r.json()).then(data=>{
  Object.assign(trade,data)
  if(area){
    refreshSearch?.()
    marks=shopMarks(scene,trade.businesses,floor,free,town)
    redraw()
  }
}).catch(error=>console.warn('Business details did not load',error))

function locationText([x,_,z]){
  const shop=shopAt(trade.businesses,x,z)
  if(shop)return 'At '+shop.name
  const near=dataset.places.map(p=>[Math.hypot(x-p.point[0],z-p.point[1]),p]).sort((a,b)=>a[0]-b[0])[0]
  return near?.[0]<15?'Near '+near[1].name:'Grid E '+Math.round(601030+x)+' N '+Math.round(142805-z)
}
const views={
  'New Rents':[-235,-65,-222,-64,-.12],
  'Gilbert Road':[-234,-71,-222,-98,-.08],
  'Drum Lane':[-238,-61,-245,-38,-.08],
  'New Street':[-215,-121,-225,-111,-.12],
  'Castle Street':[-168,-99,-179,-93,innerWidth<750?-.04:-.11],
  'County Square':[-134,-35,-136,-27,-.16],
  'Tank Memorial':[-183.4,-110.3,-176.2,innerWidth<750?-113.3:-115.22,-.09],
  'Jay’s Soul Food':[-183,-105.5,innerWidth<750?-187.24:-185,-114,-.115],
  'Bandstand':[-101,-23,-85.25,-17.96],
  'Kings Parade':[-73,-21,-52,-12],
  'County Hotel':[157,25,159,13],
  'Hollywood Nails':[75,11,73,22],
  'Tops Pizza':[28,4,30,-7],
  'McDonald’s':[42,6,44,-6],
  'The Glass House':[104,10,107,3,-.17],
  'Brit Vape':[-111,-25,-114,-18],
  'Starbucks':[-120,-26,-122,-21.4,-.09],
  'The George':[-55,-15,-53,-26],
  'Middle Row':[-25,2,-8,6],
  'St Mary’s':[-26,39,-9,60],
  'Boots':[-6,-10.4,-6,-15.5,-.15],
  'Fountain':[83.5,13.55,87.8,9.7],
  'Former Odeon':[59.5,9,57.6,19.37,-.15],
  'Valerie’s':[93,16.4,90.9,25.54,-.13],
  'Lower High Street':[176,22,130,24]
}
const landmarkLinks=new Map([['new-rents','New Rents'],['gilbert','Gilbert Road'],['drum','Drum Lane'],['new-street','New Street'],['castle','Castle Street'],['tank','Tank Memorial'],['jays','Jay’s Soul Food']])
let pendingLandmark=landmarkLinks.get(new URLSearchParams(location.search).get('place'))
if(legacy){
  $('#lookup').hidden=$('#extent').hidden=$('#places').hidden=true
  $('#version').textContent='Return to mapped High Street'
  $('#version').href='/'
}else{
  const select=$('select')
  for(const label of Object.keys(views))select.add(new Option(label,label))
  select.onchange=()=>{
    if(!town||!select.value)return
    pendingLandmark=null
    if(!area&&Array.from(landmarkLinks.values()).includes(select.value)){
      pendingLandmark=select.value
      hint.textContent='Loading the wider map…'
      select.value=''
      return
    }
    const [x,z,X,Z]=views[select.value]
    closePanel()
    arrive(x,z,X,Z,select.value==='St Mary’s'?-.3:select.value==='Fountain'?.26:views[select.value][4]??0)
    select.value=''
  }
  $('#street').hidden=true
  $('#street').onclick=()=>{
    const [a,b,c]=dataset.ref
    const {x,z}=walking?eye:target
    const [lon,lat]=a.map((v,i)=>(v+x*(b[i]-v)/200+z*(c[i]-v)/100).toFixed(7))
    const heading=((360-yaw*180/Math.PI)%360).toFixed(1)
    $('#street').href='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+lat+','+lon+'&heading='+heading+'&pitch='+(walking?-pitch*180/Math.PI:0)
  }
}
let refreshSearch
function setupSearch(){
  const input=$('#search'),matches=$('#matches')
  const names=new Map(Object.entries(area.names))
  const normal=s=>s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'')
  // A mapped place that is one of the businesses would only show up twice.
  const doubles=(place,shop)=>{
    const [p,q]=[normal(place.name),normal(shop.name)]
    return p&&Math.hypot(place.point[0]-shop.point[0],place.point[1]-shop.point[1])<20&&(p.includes(q)||q.includes(p))
  }
  let entries
  refreshSearch=()=>{
    for(const p of dataset.places){
      const label=[p.name,p.address].filter(Boolean).join(' · ')
      if(!names.has(label))names.set(label,p.point)
    }
    entries=Array.from(names,([label,point])=>({label,point,key:normal(label)}))
      .filter(e=>!trade.businesses.some(s=>doubles({name:e.label.split(' · ')[0],point:e.point},s)))
    for(const shop of trade.businesses){
      const label=[shop.name,shop.address].filter(Boolean).join(' · ')
      entries.push({label,point:shop.point,key:normal(label),shop})
    }
    if(document.activeElement===input&&input.value)input.oninput?.()
  }
  refreshSearch()
  function visit({label,point:[x,z],shop}){
    closePanel()
    reset()
    target.set(x,floor(x,z)+3,z)
    distance=115
    pitch=1.15
    yaw=.25
    focusPoint=target.clone()
    $('#location').textContent=label
    input.value=''
    input.blur()
    matches.hidden=true
    hint.textContent='Tap anywhere to add an idea, or ⓘ for a shop'
    render()
    if(shop){
      business(shop)
      // Move the place out from behind the panel.
      innerWidth<=850&&innerHeight>500?pan(0,-canvas.clientHeight*.25):pan(-170,0)
      render()
    }
  }
  area.stops=[]
  for(const [label,name] of [['High Street','Bandstand'],['Station','Ashford International'],['Victoria Park','Victoria Park'],['Stour Centre','The Stour Centre'],['Warren Retail Park','Warren Retail Park'],['Hythe Road','Hythe Road'],['West Street','West Street']]){
    const point=name==='Bandstand'?[cx,cz]:names.get(name)
    if(!point)continue
    area.stops.push([label,point])
    const btn=node('button',label,$('#districtLabels'))
    btn.anchor=new T.Vector3(point[0],floor(...point),point[1])
    btn.onclick=()=>visit({label:name,point})
  }
  input.disabled=$('#extent').disabled=false
  input.placeholder='Search places or addresses'
  input.onfocus=input.oninput=()=>{
    matches.replaceChildren()
    const q=normal(input.value)
    if(!q){matches.hidden=true;return}
    const proposals=future?destinations.filter(d=>normal(d.label+' '+d.area).includes(q)):[]
    for(const d of proposals)node('button',d.label+' · Proposed · '+d.area,matches).onclick=()=>{
      input.value=''
      matches.hidden=true
      input.blur()
      closePanel()
      arrive(...d.view)
    }
    const rows=entries.filter(e=>e.key.includes(q)).sort((a,b)=>
      a.key.indexOf(q)-b.key.indexOf(q)||a.key.length-b.key.length).slice(0,6)
    for(const row of rows)node('button',row.label,matches).onclick=()=>visit(row)
    if(!rows.length&&!proposals.length)node('p','No mapped matches within 1 km',matches)
    matches.hidden=false
  }
  input.onkeydown=e=>{
    if(e.key==='Enter')matches.querySelector('button')?.click()
    if(e.key==='ArrowDown'){e.preventDefault();matches.querySelector('button')?.focus()}
  }
  document.addEventListener('pointerdown',e=>{
    if(!$('#lookup').contains(e.target))matches.hidden=true
  })
  $('#extent').onclick=()=>{
    closePanel()
    reset()
    target.set(cx,0,cz)
    distance=2700/Math.min(1,camera.aspect)
    yaw=0
    pitch=1.42
    hint.textContent='1 km from the bandstand · Shift-drag or use two fingers to pan'
    render()
  }
}
// Walking overlays: mini-map, the idea within reach and the full map.
let atlasScale=1,chart=()=>{}
const spots=()=>ideas.filter(row=>!row.project).map(row=>[row.point[0],row.point[2]])
function overlay(){
  const button=$('#nearby')
  const close=walking&&panel.hidden&&ideas.filter(row=>!row.project).map(row=>[Math.hypot(row.point[0]-eye.x,row.point[2]-eye.z),row]).sort((a,b)=>a[0]-b[0])[0]
  const shop=walking&&panel.hidden&&!future&&shopsNear(trade.businesses,eye.x,eye.z,7,yaw)[0]
  button.hidden=!shop&&(!close||close[0]>7)
  if(shop&&!(close?.[0]<=shop[0])){
    if(button.idea!==shop[1].id){
      button.idea=shop[1].id
      button.replaceChildren()
      if(!touch.matches)node('kbd','E',button)
      node('span','About '+shop[1].name,button)
      button.onclick=()=>business(shop[1])
    }
  }else if(!button.hidden&&button.idea!==close[1].id+close[1].title){
    button.idea=close[1].id+close[1].title
    button.replaceChildren()
    if(!touch.matches)node('kbd','E',button)
    node('span','Read “'+close[1].title+'”',button)
    button.onclick=()=>detail(close[1].id)
  }
  if(walking&&area)paint($('#minimap canvas'),area.plan,{x:eye.x,z:eye.z,scale:.85,turn:yaw,ideas:spots(),people:crowd?.dots(),me:[eye.x,eye.z],facing})
}
function atlas(){
  if(!area)return
  keys.clear()
  if(!$('#atlas').open)$('#atlas').showModal()
  const sheet=$('#atlas canvas'),wide=$('#far').classList.contains('on')
  const [x,z]=wide?[cx,cz]:[12,0]
  atlasScale=wide?Math.min(sheet.clientWidth,sheet.clientHeight)/2010:Math.min(sheet.clientWidth/424,sheet.clientHeight/216)
  chart=()=>paint(sheet,area.plan,{x,z,scale:atlasScale,ideas:spots(),people:crowd?.dots(),me:walking?[eye.x,eye.z]:null,facing})
  chart()
  sheet.onclick=e=>{
    const r=sheet.getBoundingClientRect()
    const a=x+(e.clientX-r.left-r.width/2)/atlasScale,b=z+(e.clientY-r.top-r.height/2)/atlasScale
    const [near]=(crowd?.dots()||[]).map(([p,q,id])=>[Math.hypot(p-a,q-b)*atlasScale,id]).sort((p,q)=>p[0]-q[0])
    if(near?.[0]<18)return crowd.go(near[1])
    if(radius(a,b)>995)return
    leap(()=>walkTo(a,b))
  }
  $('#stops').replaceChildren()
  const stops=wide?area.stops.map(([label,point])=>[label,()=>walkTo(...point)]):
    Object.entries(views).map(([label,[a,b,c,d]])=>[label,()=>arrive(a,b,c,d,label==='St Mary’s'?-.3:views[label][4]??0)])
  if(future)for(const d of destinations)stops.push([d.label+' · Proposed',()=>arrive(...d.view)])
  for(const [label,go] of stops)node('button',label,$('#stops')).onclick=()=>leap(go)
}
function leap(go){
  $('#atlas').close()
  closePanel()
  go()
}
$('#minimap').onclick=atlas
$('#leave').onclick=()=>$('#atlas').close()
$('#near').onclick=$('#far').onclick=e=>{
  for(const b of [$('#near'),$('#far')])b.classList.toggle('on',b===e.currentTarget)
  atlas()
}
window.addEventListener('resize',()=>{if($('#atlas').open)atlas()})
function visitorId(){
  try{return localStorage.visitor ||= crypto.randomUUID()}
  catch{return crypto.randomUUID()}
}
const visitor=visitorId()
let mode='',busy=false,revision=0,online=false
function notify(message){
  $('#status').hidden=!message
  $('#status').textContent=message
}
async function sync(action){
  if(busy)return false
  const seq=++revision
  busy=!!action
  try{
    const res=await fetch('/.netlify/functions/ideas'+(legacy?'':'?model=bng1'),{
      method:action?'POST':'GET',
      headers:{'X-Visitor':visitor,'Content-Type':'application/json'},
      body:action?JSON.stringify(action):undefined,signal:AbortSignal.timeout(12000)
    })
    const rows=await res.json()
    if(seq!==revision)return false
    if(!res.ok)throw Error(rows.error||'Please retry.')
    if(!Array.isArray(rows))throw Error()
    online=true
    const changed=JSON.stringify(rows)!==JSON.stringify(ideas)
    ideas=rows
    $('#total').textContent=ideas.length
    if(!legacy){
      const updates=ideas.filter(unread).length
      const community=$('#site a[href^="/community"]')
      community.textContent=updates?'Community ('+updates+')':'Community'
      community.href=updates?'/community.html?filter=unread':'/community.html'
    }
    openSharedIdea()
    notify('')
    checkWalk()
    if(changed || (mode==='list' && !ideas.length)){
      pins()
      if(mode==='list')list()
      if(mode==='detail')updateThread()
    }
    return true
  }catch(e){
    if(seq===revision)notify(e.name==='Error'&&e.message?e.message:'Cannot reach shared ideas. Check your connection and retry.')
    return false
  }finally{if(seq===revision)busy=false}
}
function node(tag,text,root=section,cls=''){
  const n=document.createElement(tag)
  n.textContent=text
  n.className=cls
  root?.append(n)
  return n
}
function endLayout(){
  if(!editor&&!reviewing)return
  layoutVisible=true
  showLayout()
  camera.clearViewOffset()
  document.body.classList.remove('designing','previewing')
  editor=null
  proposal=null
  reviewing=false
}
function openPanel(next){
  endLayout()
  photos?.stop()
  mode=next
  document.body.classList.toggle('fitting',mode==='photo')
  keys.clear()
  panel.hidden=false
  section.replaceChildren()
  panel.scrollTop=0
  $('#back').style.visibility=mode==='list'||mode==='improve'?'hidden':'visible'
}
function closePanel(){
  endLayout()
  photos?.stop()
  mode=''
  document.body.classList.remove('fitting')
  panel.hidden=true
  draft=null
  selected=null
  pins()
}
$('#close').onclick=closePanel
$('#feed').onclick=$('#back').onclick=list
$('#today').onclick=()=>setVersion(false,false)
$('#future').onclick=()=>setVersion(true)
$('#vision-ok').onclick=()=>$('#vision-intro').close()
// The welcome may already have been answered while this file was loading.
const begin=()=>{if($('#welcome').returnValue==='walk')$('#walk').click()}
$('#welcome').onclose=begin
begin()
$('#plan-open').onclick=()=>showFuturePlan()
function showFuturePlan(selectedAction){
  openPanel('future-plan')
  $('#back').style.visibility='hidden'
  const guide=node('a','High Street style book ↗',section,'guide')
  guide.href='/shopfronts.html'
  guide.target='_blank'
  if(selectedAction)node('button','‹ All actions',section,'card').onclick=()=>showFuturePlan()
  node('h1',selectedAction?.title||'High Street action plan')
  if(!selectedAction)node('p','Select an upper floor in the model to explore shared repair costs. Shop names and changes of use are illustrative. Any move would need willing traders and landlords.')
  if(selectedAction){
    node('p',selectedAction.area,section,'plan-area')
    node('p',selectedAction.status,section,'plan-status')
    node('h2','Next step')
    node('p',selectedAction.next)
    if(selectedAction.id==='whole-front')restorationExample(node,section)
    for(const [title,detail] of selectedAction.details||[]){
      node('h2',title)
      node('p',detail)
    }
    for(const [label,url] of selectedAction.links||[]){
      const link=node('a',label,section,'guide')
      link.href=url
      link.target='_blank'
      link.rel='noopener'
    }
    if(selectedAction.id==='service-groups'){
      for(const d of destinations){
        const visit=node('button','Visit '+d.label.toLowerCase()+' · '+d.area,section,'card')
        visit.onclick=()=>{closePanel();arrive(...d.view)}
        node('p',d.detail)
      }
      for(const [label,url] of [
        ['Ashford town centre support','https://www.ashford.gov.uk/your-council/council-projects/town-centre-improvements/'],
        ['Planning and changes of use','https://www.gov.uk/guidance/when-is-permission-required'],
        ['Tattoo registration in Ashford','https://www.ashford.gov.uk/licensing/other-licensing/skin-piercing']
      ]){
        const link=node('a',label,section,'guide')
        link.href=url
        link.target='_blank'
        link.rel='noopener'
      }
    }
    node('h2','People and checks')
    node('p',selectedAction.tags.join(' · '))
  }
  node('h2',selectedAction?'Other actions along the High Street':'Across the High Street')
  for(const action of futureActions){
    const button=node('button',action.title,section,'card plan-card')
    node('small',action.area+' · '+action.status,button)
    if(action===selectedAction)button.classList.add('selected')
    button.onclick=()=>{
      showFuturePlan(action)
      if(action.where){
        const stop={odeon:views['Former Odeon'],valeries:views['Valerie’s'],'late-opening':[-103,-20,-103,-12],'business-mix':views['County Square'],'pedestrian-street':[103,23,130,26],'one-floor':[124,19,108,16],'dog-friendly':[99,14.5,93,12],'evening-bandstand':[-101,-23,-85,-18],'shopfront-guide':[-39,-16,-39,-12],'evening-offer':[74,13,71,22],'public-realm':[83.5,13.55,87.8,9.7],'delivery-plan':[151,23,172,21]}
        arrive(...stop[action.id])
      }
    }
  }
  node('small','These are proposed investigation steps. No business, funding, vehicle restriction, licence or works approval is implied.')
}
let tourId=legacy?null:new URLSearchParams(location.search).get('tour'),stopWalk
function leaveWalk(){
  stopWalk?.()
  stopWalk=null
  tourId=null
  const url=new URL(location.href)
  url.searchParams.delete('tour')
  history.replaceState(null,'',url)
}
function checkWalk(){
  if(!tourId||!area||!online)return
  const row=ideas.find(r=>r.id===tourId&&r.meeting)
  if(tourId!=='walk'&&(!row||row.meeting.cancelled)){
    leaveWalk()
    notify('This walk is no longer available.')
    return
  }
  if(stopWalk)return
  setVersion(true,false)
  stopWalk=startWalk({row,leave:leaveWalk,discuss:detail,available:id=>ideas.some(i=>i.id===id),
    arrive:(x,z,X,Z)=>{
      closePanel()
      // Give walkers distinct nearby positions while keeping the group in voice range.
      const bearing=parseInt(visitor.slice(0,4),16)*Math.PI/32768
      for(let n=0;n<12;n++){
        const angle=bearing+n*2.4,r=1.1+n*.12
        const a=x+r*Math.cos(angle),b=z+r*Math.sin(angle)
        if(free(a,b)){x=a;z=b;break}
      }
      arrive(x,z,X,Z,-.10)
    }})
}
let sharedIdea=legacy?null:new URLSearchParams(location.search).get('idea')
function openSharedIdea(){
  if(!sharedIdea||!town||!online)return
  const row=ideas.find(i=>i.id===sharedIdea)
  sharedIdea=null
  if(!row)return list()
  if(row.view)arrive(...row.view)
  else{
    reset()
    target.set(...row.point)
    distance=36
    if(innerWidth>850)pan(-170,0)
    else pan(0,-canvas.clientHeight*.32)
  }
  detail(row.id)
}
function list(){
  openPanel('list')
  draft=null
  selected=null
  pins()
  node('h1','Community ideas')
  if(!legacy){
    node('a','Browse and share discussions ↗').href='/community.html'
    if(ideas.some(unread))node('a','See unread updates ↗',section,'card').href='/community.html?filter=unread'
  }
  node('p',!online?'Connecting to the community…':ideas.length?'Choose an idea to see it on the map.':'Be the first to suggest a change to High Street.')
  if(!legacy)node('button','Design a spot in 3D',section,'card').onclick=()=>design()
  node('button','＋ Add an idea',section,'on').onclick=()=>{
    closePanel()
    hint.textContent='Tap a building, object or street to place your idea'
  }
  for(const row of [...ideas].sort((a,b)=>b.score-a.score)){
    const btn=node('button',(row.layout?'3D · ':'')+row.title,section,'card')
    node('small','▲ '+row.score+'  ·  '+row.replies.length+' comments  ·  '+row.name,btn)
    btn.onclick=()=>{
      reset()
      target.set(...row.point)
      distance=legacy?65:54
      if(innerWidth>850)pan(-170,0)
      else pan(0,-canvas.clientHeight*.32)
      detail(row.id)
    }
  }
}
function formFor(type,shop,container=section){
  const form=node('form','',container)
  function field(label,name,max,value=''){
    const wrap=node('label',label,form)
    const el=node(name==='text'?'textarea':'input','',wrap)
    el.name=name
    el.maxLength=max
    el.value=value
    el.required=name!=='name'
    return el
  }
  if(type==='idea')field('Idea title','title',90).placeholder='What would you change?'
  field(type==='idea'?'Describe your idea':'Add a comment','text',1200)
  field('Display name (optional)','name',36,localStorage.nickname||'').placeholder='Neighbour'
  node('small','Your message and display name will be public.',form)
  node('p','',form)
  const button=node('button',type==='idea'?'Post idea':'Post comment',form)
  form.onsubmit=async e=>{
    e.preventDefault()
    const input=Object.fromEntries(new FormData(form))
    const prev=new Set(ideas.map(row=>row.id))
    button.disabled=true
    if(await sync({...input,type,id:selected,point:draft,shop,...(proposal&&type==='idea'?{layout:proposal,future}:{})})){
      localStorage.nickname=input.name
      if(form.isConnected){
        if(type==='idea'){
          const row=ideas.find(i=>!prev.has(i.id)&&i.title===input.title.trim()&&i.text===input.text.trim())
          if(row)detail(row.id)
          else list()
        }else form.elements.text.value=''
      }
    }
    button.disabled=false
  }
}
function focusLayout(items){
  const x=items.reduce((a,i)=>a+i.x,0)/items.length,z=items.reduce((a,i)=>a+i.z,0)/items.length
  const span=Math.max(...items.map(i=>Math.hypot(i.x-x,i.z-z)))
  reset()
  target.set(x,floor(x,z)+.65,z)
  pitch=1.03
  yaw=-.18
  const w=canvas.clientWidth,h=canvas.clientHeight
  const bottom=innerWidth<=850&&innerHeight>500
  const dx=bottom?0:panel.offsetWidth+20,dy=bottom?panel.offsetHeight:0
  camera.setViewOffset(w,h,dx/2,dy/2,w,h)
  distance=Math.max(12,(span+3.2)*2.5*h/Math.max(135,Math.min(w-dx,h-dy)))
  render()
}
function clearSite({x,z,kind}){
  const r=furniture[kind].radius
  if(Math.hypot(x+85.25,z+17.96)<3.6+r||Math.hypot(x-86,z-10)<3.3+r)return false
  for(let i=0;i<=16;i++){
    const a=i*Math.PI/8,d=i?r:0
    if(!free(x+d*Math.cos(a),z+d*Math.sin(a)))return false
  }
  return true
}
function design(point){
  if(stopWalk)leaveWalk()
  openPanel('layout')
  document.body.classList.add('designing')
  draft=selected=null
  if(!point)setVersion(true,false)
  const [x,,z]=point||[60,0,9]
  const controls=node('div','',section,'layoutControls')
  const review=node('div','',section)
  review.hidden=true
  node('h1','Your proposal',review)
  const summary=node('p','',review)
  node('button','← Edit layout',review,'card').onclick=()=>{
    mode='layout'
    proposal=draft=null
    controls.hidden=false
    review.hidden=true
    editor.update()
    panel.scrollTop=0
  }
  formFor('idea',null,review)
  editor=layoutEditor(controls,{
    show(items,index){showLayout(items,index);render()},
    clear:clearSite,center:item=>focusLayout([item]),chooseArea:!point,
    finish(items){
      mode='layout-review'
      proposal=items
      draft=[items[0].x,floor(items[0].x,items[0].z),items[0].z]
      summary.textContent=describe(items)
      controls.hidden=true
      review.hidden=false
      panel.scrollTop=0
      showLayout(items)
      focusLayout(items)
    }
  })
  pins()
  focusLayout([{x,z}])
  if(point)editor.place({x,z})
}
function compose(point,hit,shop){
  openPanel('compose')
  draft=point
  selected=null
  pins()
  node('h1','New idea')
  node('small',legacy?'Original model':locationText(point))
  const wall=hit&&photos?.find(hit)
  if(wall){
    const by=photos.credit(hit)
    if(by)node('small',' · Photo by '+by)
    node('button','Add a photo of this wall',section,'card photo-start').onclick=()=>photos.start(wall)
  }
  if(!legacy&&hit?.object.name==='Ground'){
    node('button','Design this spot in 3D',section,'card').onclick=()=>design(point)
  }
  formFor('idea',shop)
}
// Who trades here now.
function business(shop){
  openPanel('business')
  draft=null
  selected=null
  pins()
  const [x,z]=shop.point
  showShop(section,shop,{shops:trade.businesses,checked:trade.checked,open:s=>business(s),
    suggest:()=>compose([x,+(floor(x,z)+1.5).toFixed(3),z],null,shop.id)})
  node('a','Discussions about '+shop.name+' ↗').href='/community.html?shop='+encodeURIComponent(shop.id)
}
function detail(id){
  openPanel('detail')
  draft=null
  selected=id
  const row=ideas.find(r=>r.id===id)
  if(row?.layout){
    reviewing=true
    document.body.classList.add('previewing')
    setVersion(row.future,false)
    showLayout(row.layout)
    focusLayout(row.layout)
  }
  pins()
  node('div','',section,'thread')
  updateThread()
  formFor('reply')
}
function updateThread(){
  const row=ideas.find(i=>i.id===selected)
  if(!row)return list()
  const root=$('.thread')
  root.replaceChildren()
  const byline=r=>r.name+' · '+new Date(r.created).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'})
  node('h1',row.title,root)
  if(!legacy)node('small',(row.place||locationText(row.point))+' · ',root)
  node('small',row.project?'Ashford Together · Discussion starter':byline(row),root)
  node('p',row.text,root)
  if(row.meeting&&!row.meeting.cancelled&&!stopWalk)node('a','Open guided walk ↗',root,'card').href='/?tour='+row.id
  if(row.layout){
    node('small',describe(row.layout),root)
    const toggle=node('button','Hide proposed objects',root,'card')
    if(!layoutVisible)toggle.textContent='Show proposed objects'
    toggle.onclick=()=>{
      layoutVisible=!layoutVisible
      showLayout(layoutVisible?row.layout:[])
      toggle.textContent=layoutVisible?'Hide proposed objects':'Show proposed objects'
      render()
    }
  }
  if(row.updates?.length){
    const update=row.updates.at(-1)
    node('strong','Project update · '+update.stage,root)
    node('p',update.text,root)
  }
  const actions=node('div','',root,'actions')
  const vote=node('button','▲ '+row.score+(row.voted?' Voted':' Vote'),actions)
  vote.setAttribute('aria-pressed',row.voted)
  vote.onclick=async()=>{
    vote.disabled=true
    await sync({type:'vote',id:row.id,active:!row.voted})
    vote.disabled=false
  }
  if(!legacy)node('button','Take me there',actions).onclick=()=>{
    if(!area)return notify('The map is still loading. Please try again in a moment.')
    const [x,,z]=row.point
    if(row.layout){
      const [first]=row.layout
      walkTo(first.x,first.z)
      return
    }
    leap(()=>walkTo(x,z))
  }
  if(!legacy)node('a',row.poll?'Answer the poll and follow discussion ↗':'Open discussion and share ↗',root).href='/discussion/'+encodeURIComponent(row.id)
  node('h3','Comments ('+row.replies.length+')',root)
  for(const reply of row.replies){
    const article=node('article','',root)
    node('small',byline(reply),article)
    node('p',reply.text,article)
  }
}
sync()
setInterval(()=>{if(!document.hidden)sync()},15000)
window.addEventListener('focus',()=>sync())
