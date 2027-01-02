import {voiceChat} from './voice.js'
import * as T from 'three'
import {avatar} from './avatar.js'
// The live server. If this address is ever empty, the site simply shows no other people.
const LIVE=['localhost','127.0.0.1'].includes(location.hostname)?'ws://127.0.0.1:8787':'wss://ashford-live.ashford-ideas.workers.dev'
const JACKETS=[0x9c3d2e,0x2f5f8f,0x6b4a86,0xb0791f,0x3f6b3a,0x8a3f63,0x37474f,0xa65a3a]
// Picked from the name, so that everyone sees a person in the same jacket, the wearer included.
const colour=name=>JACKETS[[...name].reduce((h,c)=>(h*33+c.codePointAt())%9973,7)%JACKETS.length]
const BODIES=16
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const icons={
  wave:'<path d="M7 12V6.5a1.5 1.5 0 0 1 3 0V11m0-5.5a1.5 1.5 0 0 1 3 0V11m0-4a1.5 1.5 0 0 1 3 0v6.5a6 6 0 0 1-6 6c-2.5 0-4-1.2-5.2-3.2L3 13.2c-.8-1.5 1-2.6 2-1.5L7 14"/><path d="M18.5 3.5c1.3.8 2.2 2 2.5 3.5"/>',
  point:'<path d="M9 13V4.5a1.5 1.5 0 0 1 3 0V10m0 0a1.5 1.5 0 0 1 3 0v1m0-.5a1.5 1.5 0 0 1 3 0v4a6 6 0 0 1-6 6c-2.5 0-4-1.2-5.2-3.2L5 14c-.8-1.5 1-2.6 2-1.5L9 14.5"/>',
  cheer:'<circle cx="12" cy="8" r="2.5"/><path d="m4 3 4.5 8.5V21m11.5-18-4.5 8.5V21M8.5 15h7"/>'
}

export function people({scene,ground,inside,node,section,showPanel,visit,changed,jacket}){
  const $=s=>document.querySelector(s)
  const others=new Map(),muted=new Set(),bodies=[]
  let ws,you,count=0,wait=1000,timer,sent='',sentAt=0,name='',shown='',refused=()=>{},dirty=false
  let hidden=false
  try{
    name=localStorage.playerName||''
    hidden=localStorage.playerHidden==='1'
  }catch{hidden=true} // Storage may be blocked in embedded browsers.
  const mine={kind:'',at:0}

  function connect(){
    clearTimeout(timer)
    if(!LIVE||ws||document.hidden)return
    const socket=ws=new WebSocket(LIVE)
    let full=false
    socket.onmessage=({data})=>{
      if(ws!==socket||data==='pong')return
      const m=JSON.parse(data)
      if(m.you){
        you=m.you
        voice.ready(!!m.voiceAvailable)
        wait=1000
        sent=''
        sentAt=0
        others.clear()
        // Keep the same name, and so the same jacket, after a lost connection or a hidden tab.
        if(name||shown)say({name:name||shown})
        shown||=name||m.name
      }else if(m.name)shown=m.name
      if(m.from||m.links)return voice.receive(m,you)
      jacket.color.set(colour(shown))
      if(m.refused)refused()
      for(const [id,label,place] of m.set||[])if(id!==you)update(id,label,place)
      for(const id of m.gone||[])drop(id)
      for(const [id,kind] of m.do||[]){
        const p=others.get(id)
        if(p)Object.assign(p,{act:kind,actAt:performance.now()})
      }
      count=m.count??count
      news()
    }
    socket.onclose=e=>{
      if(ws!==socket)return
      ws=null
      full=e.code===4001
      gone()
      // Spread retries out, so that a restart does not bring everyone back in one instant.
      timer=setTimeout(connect,(full?60000:wait)*(.7+Math.random()*.6))
      wait=Math.min(60000,wait*2)
    }
  }
  function gone(){
    voice.ready(false)
    you=undefined
    count=0
    for(const id of [...others.keys()])drop(id)
    news()
  }
  function leave(){
    clearTimeout(timer)
    const old=ws
    ws=null
    old?.close()
    gone()
  }
  const say=m=>{if(ws?.readyState===1)ws.send(JSON.stringify(m))}
  const voice=voiceChat(say,others,muted)
  setInterval(()=>{if(ws?.readyState===1)ws.send('ping')},25000)
  document.addEventListener('visibilitychange',()=>document.hidden?leave():connect())
  addEventListener('online',()=>{wait=1000;if(!ws)connect()})

  function update(id,label,[x,z,facing,pace,air]){
    let p=others.get(id)
    const now=performance.now(),next={x,z,facing,pace,air}
    if(!p){
      p={id,now:{...next},stride:0,actAt:-1e9}
      p.tag=node('button','',$('#people'),'tag')
      p.tag.onclick=()=>card(id)
      others.set(id,p)
    }
    if(p.name!==label){
      p.tag.textContent=p.name=label
      p.colour=colour(label)
    }
    p.from=Math.hypot(x-p.now.x,z-p.now.z)>12?next:{...p.now}
    // Glide for as long as updates have been taking, so that walking stays even.
    const gap=now-(p.at??0)
    p.span=gap>450?260:T.MathUtils.lerp(p.span??260,T.MathUtils.clamp(gap*1.2,200,450),.3)
    p.to=next
    p.at=now
  }
  function drop(id){
    voice.drop(id)
    others.get(id)?.tag.remove()
    others.delete(id)
  }
  function news(){
    const button=$('#here')
    button.hidden=!you
    button.querySelector('b').textContent=count
    button.setAttribute('aria-label',count===1?'People: only you are here now':'People: '+count+' here now')
    if($('.here-list'))list()
    dirty=true
    changed()
  }
  const visible=()=>[...others.values()].filter(p=>!muted.has(p.id))

  // Move everyone along. Returns true while anything is still changing.
  function step(now,dt){
    let busy=dirty
    dirty=false
    for(const p of others.values()){
      const t=T.MathUtils.clamp((now-p.at)/p.span,0,1),{from,to}=p
      for(const k of ['x','z','pace','air'])p.now[k]=from[k]+(to[k]-from[k])*t
      p.now.facing=from.facing+turn(from.facing,to.facing)*t
      // Stand still if the news stops while walking.
      if(now-p.at>700)p.now.pace*=Math.exp(-dt*9)
      const speed=T.MathUtils.clamp((p.now.pace-3.1)/4.3,0,1)
      p.stride+=p.now.pace*dt*Math.PI*2/(1.55+1.5*speed)
      if(t<1||p.now.pace>.02||now-p.actAt<2400)busy=true
    }
    return busy||now-mine.at<2400
  }
  // Tags and bodies for the current view.
  function place(camera,canvas,walking){
    const now=performance.now(),rows=[]
    camera.updateMatrixWorld()
    for(const p of others.values()){
      const at=new T.Vector3(p.now.x,ground(p.now.x,p.now.z)+p.now.air,p.now.z),head=at.clone()
      head.y+=2.05
      const away=head.distanceTo(camera.position),s=head.clone().project(camera)
      p.tag.hidden=muted.has(p.id)||s.z>1||s.z< -1||Math.abs(s.x)>1||Math.abs(s.y)>1||(walking&&away>70)
      if(!p.tag.hidden&&walking){
        // Look for a building in between, a metre at a time.
        const c=camera.position
        for(let d=1;d<away&&!p.tag.hidden;d++)p.tag.hidden=inside(c.x+(head.x-c.x)*d/away,c.z+(head.z-c.z)*d/away)
      }
      p.tag.style.left=(s.x+1)*50+'%'
      p.tag.style.top=(1-s.y)*50+'%'
      p.tag.style.zIndex=1e4-Math.round(away)
      if(!muted.has(p.id)&&away<220)rows.push([away,p,at])
    }
    // shortcut: only the nearest 16 people get a body, use instancing if crowds grow past that.
    rows.sort((a,b)=>a[0]-b[0]).splice(BODIES)
    while(bodies.length<rows.length){
      const b=avatar()
      bodies.push(b)
      scene.add(b.root)
    }
    bodies.forEach((b,i)=>{
      b.root.visible=!!rows[i]
      if(!rows[i])return
      const [,p,at]=rows[i],speed=T.MathUtils.clamp((p.now.pace-3.1)/4.3,0,1)
      b.jacket.color.set(p.colour)
      b.root.position.copy(at)
      b.root.rotation.y=p.now.facing
      b.pose(p.stride,speed,Math.min(1,p.now.pace/1.6),p.now.air,p.act,(now-p.actAt)/1000)
    })
  }
  // Tell the others where I am, at most five times a second and only when it changes.
  function report(me){
    const now=performance.now()
    if(!you)return
    voice.move(hidden?null:me)
    if(me&&!hidden&&now-sentAt<200)return
    const text=JSON.stringify({place:me&&!hidden?[me.x,me.z,turn(0,me.facing),me.pace,me.air].map(v=>+v.toFixed(2)):null})
    if(text===sent||(!sent&&!me))return
    sent=text
    sentAt=me&&!hidden?now:0
    ws?.readyState===1&&ws.send(text)
  }
  function act(kind){
    if(performance.now()-mine.at<1000)return
    mine.kind=kind
    mine.at=performance.now()
    say({do:kind})
  }
  for(const [kind,label] of [['wave','Wave'],['point','Point'],['cheer','Cheer']]){
    const b=node('button','',$('#gestures'))
    b.innerHTML='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[kind]+'</svg>'
    b.title=label
    b.setAttribute('aria-label',label)
    b.onclick=()=>act(kind)
  }

  function list(){
    const root=$('.here-list')
    root.replaceChildren()
    const rows=visible(),rest=count-1-others.size
    node('h3',rows.length?'Out walking':'Nobody else is walking right now',root)
    for(const p of rows)node('button',p.name,root,'card').onclick=()=>card(p.id)
    if(rest>0)node('p',rest===1?'1 more person is looking at the map.':rest+' more people are looking at the map.',root)
    if(!rows.length&&rest<1)node('p','Share the link with a friend and meet by the bandstand.',root)
  }
  function open(){
    showPanel('people')
    $('#back').style.visibility='hidden'
    node('h1','People here')
    const form=node('form',''),label=node('label','Your name while walking',form),input=node('input','',label)
    input.maxLength=20
    input.value=name||shown
    const note=node('p','',form)
    note.setAttribute('role','status')
    const save=node('button','Save name',form)
    refused=()=>{
      name=''
      try{localStorage.removeItem('playerName')}catch{}
      note.className='problem'
      note.textContent='That name cannot be used. Please choose another.'
    }
    form.onsubmit=e=>{
      e.preventDefault()
      name=input.value.trim()
      if(!name)return refused()
      try{localStorage.playerName=name}catch{}
      note.className=''
      note.textContent='Saved. Others see it above your character.'
      say({name})
      save.blur()
    }
    const agree=node('label','',section,'agree'),box=node('input','',agree)
    box.type='checkbox'
    box.checked=!hidden
    node('span','Let others see my character when I walk',agree)
    box.onchange=()=>{
      hidden=!box.checked
      if(hidden)report(null)
      try{localStorage.playerHidden=hidden?'1':''}catch{}
      sentAt=0
    }
    node('small','Others see where your character is in this model, never where you really are. Use a nickname, not your full name.')
    node('div','',section,'here-list')
    list()
  }
  function card(id){
    const p=others.get(id)
    if(!p)return
    showPanel('person')
    $('#back').style.visibility='hidden'
    node('h1',p.name)
    node('button','Go to them',section,'cta').onclick=()=>others.has(id)?visit(others.get(id).now):open()
    node('button','Hide this person',section,'card photo-start').onclick=()=>{
      muted.add(id)
      voice.drop(id)
      say({block:id})
      open()
      news()
    }
    node('small','Hiding ends voice with them and removes their character and name for you, until they or you leave.')
  }
  $('#here').onclick=open
  addEventListener('pagehide',leave)
  connect()
  return {step,place,report,act,dots:()=>visible().map(p=>[p.now.x,p.now.z,p.id]),
    mine:()=>[mine.kind,(performance.now()-mine.at)/1000],go:id=>visit(others.get(id).now),label:id=>others.get(id)?.name}
}
