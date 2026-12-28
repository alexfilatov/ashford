import * as T from 'three'
import {straighten,convex} from './straighten.js'
const API='/.netlify/functions/skins'
const clamp=T.MathUtils.clamp

// The flat piece of wall a photo covers, standing slightly off the building so that
// drawn sills and shop signs stay behind it. a is the viewer's left end.
function panel(skin,floor,material){
  const [ax,az]=skin.a,dx=skin.b[0]-ax,dz=skin.b[1]-az,length=Math.hypot(dx,dz)
  const nx=-dz/length*skin.out,nz=dx/length*skin.out
  const pos=[],uv=[],count=Math.ceil(length)
  const quad=(p,t)=>{for(const k of [0,1,2,2,3,0]){pos.push(...p[k]);uv.push(...t[k])}}
  const at=(s,y,front=1)=>[ax+dx*s+nx*front,y,az+dz*s+nz*front]
  const low=s=>floor(ax+dx*s+nx,az+dz*s+nz)-.05
  for(let i=0;i<count;i++){
    const s=i/count,t=(i+1)/count
    quad([at(s,low(s)),at(t,low(t)),at(t,skin.top),at(s,skin.top)],[[s,0],[t,0],[t,1],[s,1]])
  }
  for(const s of [0,1])quad([at(s,low(s),0),at(s,low(s)),at(s,skin.top),at(s,skin.top,0)],[[s,0],[s,0],[s,1],[s,1]])
  quad([at(0,skin.top),at(1,skin.top),at(1,skin.top,0),at(0,skin.top,0)],[[0,1],[1,1],[1,1],[0,1]])
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,material)
  mesh.receiveShadow=true
  return mesh
}

export function skins({town,area,floor,render,node,face,visitor,anisotropy,showPanel,closePanel,section}){
  const shown=[]
  let work=null
  function paint(skin,source){
    const map=new T.TextureLoader().load(source,render)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=anisotropy
    const mesh=panel(skin,floor,new T.MeshLambertMaterial({map,side:T.DoubleSide}))
    town.add(mesh)
    shown.push({skin,mesh})
    return mesh
  }
  // shortcut: every approved photo loads at once, load by distance once there are over about 100.
  fetch(API).then(r=>r.ok?r.json():[]).then(rows=>{for(const skin of rows)paint(skin,API+'?image='+skin.id)}).catch(()=>{})

  // Height of the wall above the ground line at a few places, read from the model itself.
  function wallTop(a,b){
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),tops=[.1,.3,.5,.7,.9].map(()=>-1e9)
    const p=new T.Vector3()
    town.updateMatrixWorld()
    town.traverse(m=>{
      if(!m.isMesh||m.isInstancedMesh||m.name==='Ground'||m.name==='Roofs'||m===work?.mesh)return
      const {position}=m.geometry.attributes,index=m.geometry.index,n=index?.count??position.count
      for(let i=0;i<n;i+=3){
        const v=[]
        for(let k=0;k<3;k++){
          p.fromBufferAttribute(position,index?index.getX(i+k):i+k)
          const x=p.x-a[0],z=p.z-a[1]
          if(Math.abs(x*dz-z*dx)/length>.12)break
          v.push([(x*dx+z*dz)/length/length,p.y])
        }
        if(v.length<3)continue
        ;[.1,.3,.5,.7,.9].forEach((s,j)=>{
          v.forEach(([s0,y0],k)=>{
            const [s1,y1]=v[(k+1)%3]
            if((s0<=s)!==(s1<=s))tops[j]=Math.max(tops[j],y0+(y1-y0)*(s-s0)/(s1-s0))
          })
        })
      }
    })
    // Gables rise in the middle, so the lower readings give the eaves.
    const found=tops.filter(y=>y>-1e8).sort((x,y)=>x-y)
    return found[found.length>>2]
  }

  function find(hit){
    if(hit.face&&Math.abs(hit.face.normal.y)>.35)return
    const ends=area.edge(hit.point.x,hit.point.z)
    if(!ends)return
    let [a,b]=ends
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz)
    const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2]
    // Order the ends as someone facing the wall sees them. panel() puts the front on that side.
    if(area.inside(mid[0]-dz/length*.4,mid[1]+dx/length*.4))[a,b]=[b,a]
    const along=((hit.point.x-a[0])*(b[0]-a[0])+(hit.point.z-a[1])*(b[1]-a[1]))/length
    return {a,b,length,along,out:area.core(...mid)?.26:.06}
  }
  function stop(){
    if(!work)return
    town.remove(work.mesh)
    work.mesh.geometry.dispose()
    work.back()
    work=null
    render()
  }

  function start(wall){
    showPanel('photo')
    const span=wall.length>16?[clamp(wall.along-5,0,wall.length-10),clamp(wall.along+5,10,wall.length)]:[0,wall.length]
    const place=s=>[0,1].map(k=>+(wall.a[k]+(wall.b[k]-wall.a[k])*s/wall.length).toFixed(3))
    const skin={a:place(span[0]),b:place(span[1]),out:wall.out}
    const ground=()=>floor((skin.a[0]+skin.b[0])/2,(skin.a[1]+skin.b[1])/2)
    skin.top=+(wallTop(skin.a,skin.b)??ground()+6).toFixed(2)
    if(!(skin.top>ground()+2))skin.top=+(ground()+6).toFixed(2)
    const chosen=new T.MeshBasicMaterial({color:0xffbf58,transparent:true,opacity:.6,side:T.DoubleSide})
    const mine=work={mesh:panel(skin,floor,chosen),back:()=>{}}
    town.add(work.mesh)
    const place3=()=>new T.Vector3((skin.a[0]+skin.b[0])/2,(ground()+skin.top)/2,(skin.a[1]+skin.b[1])/2)
    const size=()=>[Math.hypot(skin.b[0]-skin.a[0],skin.b[1]-skin.a[1]),skin.top-ground()]
    work.back=face(place3(),-(wall.b[1]-wall.a[1]),wall.b[0]-wall.a[0],...size())
    function rebuild(){
      const {material}=mine.mesh
      town.remove(mine.mesh)
      mine.mesh.geometry.dispose()
      mine.mesh=panel(skin,floor,material)
      town.add(mine.mesh)
    }

    node('h1','Add a photo')
    const tip=node('p','The highlighted wall is about '+Math.round(size()[0])+' m wide. Stand opposite it and fit the whole front in, from the pavement to the roof.')
    const pickPhoto=node('label','Take or choose a photo',section,'cta')
    const file=node('input','',pickPhoto)
    file.type='file'
    file.accept='image/*'
    const editor=node('div','',section,'editor')
    editor.hidden=true
    const stage=node('div','',editor,'stage')
    const view=node('canvas','',stage),loupe=node('canvas','',stage,'loupe')
    loupe.width=loupe.height=220
    loupe.hidden=true
    const guide=node('small','Drag the four corners onto the corners of this building front. The map shows how it fits.',editor)
    const message=node('p','',null,'problem')
    message.setAttribute('role','alert')

    const fit=node('fieldset','')
    node('legend','Fit on the building',fit)
    function slider(label,min,max,value,change){
      const wrap=node('label',label,fit),shownValue=node('output','',wrap),el=node('input','',wrap)
      Object.assign(el,{type:'range',min,max,step:.1})
      el.value=value
      const read=()=>{shownValue.textContent=(+el.value).toFixed(1)+' m'}
      read()
      el.oninput=()=>{change(+el.value,el);read();rebuild();preview()}
      return el
    }
    if(wall.length>3){
      slider('Left end',0,wall.length,span[0],(v,el)=>{span[0]=Math.min(v,span[1]-1.5);el.value=span[0];skin.a=place(span[0])})
      slider('Right end',0,wall.length,span[1],(v,el)=>{span[1]=Math.max(v,span[0]+1.5);el.value=span[1];skin.b=place(span[1])})
    }
    const height=skin.top-ground()
    slider('Height',2,Math.max(20,Math.ceil(height*1.5)),height,v=>{skin.top=+(ground()+v).toFixed(2)})

    const form=node('form','')
    form.hidden=true
    const nameLabel=node('label','Your name for the credit (optional)',form),credit=node('input','',nameLabel)
    credit.maxLength=36
    credit.value=localStorage.nickname||''
    const agree=node('label','',form,'agree'),box=node('input','',agree)
    box.type='checkbox'
    box.required=true
    node('span','I took this photo, nobody in it can be recognised, and Ashford Together may show it on the map.',agree)
    form.append(message)
    const send=node('button','Send for approval',form,'cta')
    node('small','Only the part inside the corners is sent. It appears on the map once it has been checked.',form)

    let source,corners,scale=1,queued=false,sample,texture
    const handles=['Upper left','Upper right','Lower right','Lower left'].map((label,i)=>{
      const h=node('button','',stage,'corner')
      h.type='button'
      h.setAttribute('aria-label',label+' corner. Use the arrow keys to move it.')
      function move(x,y){
        corners[i]=[clamp(x,0,source.width-1),clamp(y,0,source.height-1)]
        draw()
        preview()
      }
      let grab
      h.onpointerdown=e=>{
        e.preventDefault()
        h.focus({preventScroll:true})
        h.setPointerCapture(e.pointerId)
        grab=[corners[i][0]-e.clientX/scale,corners[i][1]-e.clientY/scale]
        magnify(i)
      }
      h.onpointermove=e=>{
        if(!h.hasPointerCapture(e.pointerId))return
        move(e.clientX/scale+grab[0],e.clientY/scale+grab[1])
        magnify(i)
      }
      h.onlostpointercapture=()=>{loupe.hidden=true}
      h.onkeydown=e=>{
        const step={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
        if(!step)return
        e.preventDefault()
        const by=e.shiftKey?20:4
        move(corners[i][0]+step[0]*by,corners[i][1]+step[1]*by)
      }
      return h
    })
    // A fingertip hides the corner, so show it enlarged on the other side.
    function magnify(i){
      const [x,y]=corners[i],c=loupe.getContext('2d'),r=source.width/14
      loupe.hidden=false
      loupe.classList.toggle('right',x<source.width/2)
      c.fillStyle='#143937'
      c.fillRect(0,0,220,220)
      c.drawImage(source,x-r,y-r,2*r,2*r,0,0,220,220)
      c.strokeStyle='#ffbf58'
      c.lineWidth=3
      c.beginPath()
      c.moveTo(110,80);c.lineTo(110,140);c.moveTo(80,110);c.lineTo(140,110)
      c.stroke()
    }
    function draw(){
      const c=view.getContext('2d')
      scale=view.clientWidth/source.width
      const ratio=view.width/source.width,line=corners.map(p=>p.map(v=>v*ratio))
      c.drawImage(source,0,0,view.width,view.height)
      c.fillStyle='#0d2b2799'
      c.beginPath()
      c.rect(0,0,view.width,view.height)
      line.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p))
      c.closePath()
      c.fill('evenodd')
      c.strokeStyle='#ffbf58'
      c.lineWidth=Math.max(2,view.width/260)
      c.beginPath()
      line.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p))
      c.closePath()
      c.stroke()
      handles.forEach((h,i)=>{h.style.left=corners[i][0]/source.width*100+'%';h.style.top=corners[i][1]/source.height*100+'%'})
    }
    // Wall size in pixels, at most `most` along the longer side.
    function pixels(most){
      const [w,h]=size(),k=Math.min(64,most/Math.max(w,h))
      return [Math.max(16,Math.round(w*k)),Math.max(16,Math.round(h*k))]
    }
    function render2d(most){
      const [w,h]=pixels(most),out=document.createElement('canvas')
      out.width=w;out.height=h
      const c=out.getContext('2d'),image=c.createImageData(w,h)
      straighten(sample,corners,w,h,image.data)
      c.putImageData(image,0,0)
      return out
    }
    function preview(){
      if(!source)return render()
      const sound=convex(corners)
      send.disabled=!sound
      message.textContent=sound?'':'The corners cross over. Drag them back into the shape of the wall.'
      if(queued)return
      queued=true
      requestAnimationFrame(()=>{
        queued=false
        if(work!==mine)return
        if(convex(corners)){
          texture?.dispose()
          texture=new T.CanvasTexture(render2d(512))
          texture.colorSpace=T.SRGBColorSpace
          const old=mine.mesh.material
          mine.mesh.material=new T.MeshLambertMaterial({map:texture,side:T.DoubleSide})
          old.dispose()
        }
        render()
      })
    }
    file.onchange=async()=>{
      const chosenFile=file.files[0]
      if(!chosenFile)return
      const image=new Image(),address=URL.createObjectURL(chosenFile)
      image.src=address
      try{await image.decode()}catch{
        tip.textContent='That file could not be opened as a photo. Please choose a JPEG or PNG.'
        return
      }finally{URL.revokeObjectURL(address)}
      if(work!==mine)return
      const k=Math.min(1,1800/Math.max(image.naturalWidth,image.naturalHeight))
      source=document.createElement('canvas')
      source.width=Math.round(image.naturalWidth*k)
      source.height=Math.round(image.naturalHeight*k)
      const c=source.getContext('2d',{willReadFrequently:true})
      c.drawImage(image,0,0,source.width,source.height)
      sample=c.getImageData(0,0,source.width,source.height)
      corners=[[.12,.12],[.88,.12],[.88,.88],[.12,.88]].map(([x,y])=>[x*source.width,y*source.height])
      editor.hidden=form.hidden=false
      tip.hidden=true
      pickPhoto.className='again'
      pickPhoto.firstChild.textContent='Choose another photo'
      view.width=Math.min(1100,source.width)
      view.height=Math.round(view.width*source.height/source.width)
      stage.style.aspectRatio=source.width+'/'+source.height
      // Tall photos would push the controls off a phone screen.
      stage.style.maxWidth='calc(46dvh*'+source.width/source.height+')'
      draw()
      preview()
    }
    section.append(editor,fit,form,pickPhoto)
    section.insertBefore(pickPhoto,editor)
    const resized=new ResizeObserver(()=>{if(source)draw()})
    resized.observe(stage)
    form.onsubmit=async e=>{
      e.preventDefault()
      if(send.disabled)return
      send.disabled=true
      send.textContent='Sending…'
      message.textContent=''
      try{
        const image=render2d(1280).toDataURL('image/jpeg',.82).split(',')[1]
        const res=await fetch(API,{method:'POST',signal:AbortSignal.timeout(30000),headers:{'Content-Type':'application/json','X-Visitor':visitor},
          body:JSON.stringify({type:'add',...skin,credit:credit.value,agreed:box.checked,image})})
        const answer=await res.json().catch(()=>({}))
        if(!res.ok)throw Error(answer.error||'The photo could not be sent. Please try again.')
        localStorage.nickname=credit.value.trim()
        if(work!==mine)return
        resized.disconnect()
        section.replaceChildren()
        node('h1','Thank you')
        node('p','Your photo is waiting to be checked. Once approved, everyone will see it on this building.')
        node('button','Done',section,'cta on').onclick=closePanel
      }catch(error){
        message.textContent=error instanceof TypeError||error.name==='TimeoutError'?'No connection. Your photo is still here, so please try again.':error.message
        send.disabled=false
        send.textContent='Send for approval'
      }
    }
    render()
  }
  // The owner's link shows a waiting photo on its building.
  async function review(id){
    const headers={Authorization:'Bearer '+sessionStorage.owner}
    const [rows,data]=await Promise.all([fetch(API+'?all',{headers}).then(r=>r.ok?r.json():[]),fetch(API+'?image='+encodeURIComponent(id),{headers}).then(r=>r.ok?r.blob():null)])
    const skin=rows.find(r=>r.id===id)
    if(!skin||!data)return
    const old=shown.findIndex(s=>s.skin.id===id)
    if(old>=0)town.remove(shown.splice(old,1)[0].mesh)
    paint({...skin,out:skin.out+.03},URL.createObjectURL(data))
    const x=(skin.a[0]+skin.b[0])/2,z=(skin.a[1]+skin.b[1])/2,low=floor(x,z)
    face(new T.Vector3(x,(low+skin.top)/2,z),-(skin.b[1]-skin.a[1]),skin.b[0]-skin.a[0],Math.hypot(skin.b[0]-skin.a[0],skin.b[1]-skin.a[1]),skin.top-low)
  }
  const credit=hit=>shown.find(s=>s.mesh===hit.object)?.skin.credit
  return {find,start,stop,review,credit}
}
