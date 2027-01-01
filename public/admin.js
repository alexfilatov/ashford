import {queue} from './improve.js'
import {londonTime,meetingState} from './town-hall.js'
import {stages,stage} from './participation.js'
const $=s=>document.querySelector(s)
const PHOTOS='/.netlify/functions/skins',IDEAS='/.netlify/functions/ideas'
const visitor=localStorage.visitor ||= crypto.randomUUID()
const headers=()=>({'Content-Type':'application/json','X-Visitor':visitor,Authorization:'Bearer '+sessionStorage.owner})
const pictures=[]
function node(tag,text,root,cls=''){
  const n=document.createElement(tag)
  n.textContent=text
  n.className=cls
  root?.append(n)
  return n
}
async function ask(url,body){
  const res=await fetch(url,{method:body?'POST':'GET',headers:headers(),body:body&&JSON.stringify(body),signal:AbortSignal.timeout(15000)})
  const data=await res.json().catch(()=>({}))
  if(!res.ok)throw Object.assign(Error(data.error||'Something went wrong. Please try again.'),{status:res.status})
  return data
}
const when=t=>new Date(t).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'})
function action(root,label,run,sure){
  const b=node('button',label,root)
  b.onclick=async()=>{
    // Removing cannot be undone, so ask for a second tap.
    if(sure&&b.textContent!==sure){
      b.textContent=sure
      b.classList.add('sure')
      setTimeout(()=>{b.textContent=label;b.classList.remove('sure')},4000)
      return
    }
    b.disabled=true
    try{await run();await show()}catch(e){b.disabled=false;b.textContent=label;$('#note').textContent=e.message}
  }
  return b
}
async function picture(img,id){
  const res=await fetch(PHOTOS+'?image='+id,{headers:headers()})
  if(!res.ok){img.alt='Photo could not be loaded';return}
  const url=URL.createObjectURL(await res.blob())
  pictures.push(url)
  img.src=url
}
async function show(){
  const [photos,ideas,early]=await Promise.all([ask(PHOTOS+'?all'),ask(IDEAS+'?model=bng1'),ask(IDEAS)])
  const root=$('#content')
  pictures.splice(0).forEach(URL.revokeObjectURL)
  root.replaceChildren()
  const note=node('p','',root,'problem')
  note.id='note'
  note.setAttribute('role','alert')
  const requests=node('div','',root)
  queue(requests,node).catch(error=>node('p',error.message,requests,'problem'))
  const waiting=photos.filter(p=>!p.approved).sort((a,b)=>a.created-b.created),live=photos.filter(p=>p.approved).sort((a,b)=>b.approved-a.approved)
  function list(title,rows,empty){
    node('h1',title+' ('+rows.length+')',root)
    if(!rows.length)node('p',empty,root)
    for(const p of rows){
      const item=node('article','',root,'photo'),img=node('img','',item)
      img.alt='Photo sent by '+(p.credit||'a visitor')
      picture(img,p.id)
      const side=node('div','',item)
      node('strong',p.credit||'No name given',side)
      node('small',when(p.created)+' · '+Math.hypot(p.a[0]-p.b[0],p.a[1]-p.b[1]).toFixed(1)+' m wide',side)
      const row=node('div','',side,'actions')
      if(!p.approved)action(row,'Approve',()=>ask(PHOTOS,{type:'approve',id:p.id})).classList.add('on')
      const link=node('a','See on the building',row,'link')
      link.href='/?review='+p.id
      action(row,p.approved?'Remove':'Reject',()=>ask(PHOTOS,{type:'remove',id:p.id}),'Tap again to delete')
    }
  }
  list('Photos to check',waiting,'Nothing is waiting.')
  list('Photos on the map',live,'No approved photos yet.')
  const schedule=node('details','',root)
  node('summary','Schedule a virtual town hall',schedule)
  const title=node('input','',node('label','Meeting title',schedule))
  title.maxLength=90
  const agenda=node('textarea','',node('label','Public invitation and agenda',schedule))
  agenda.maxLength=1200
  const start=node('input','',node('label','Start in your device’s time zone',schedule))
  start.type='datetime-local'
  const uk=node('p','',schedule)
  start.onchange=()=>{uk.textContent=start.value?'Ashford time · '+londonTime(Date.parse(start.value)):''}
  const length=node('select','',node('label','Duration ',schedule))
  for(const m of [20,30,45,60])length.add(new Option(m+' minutes',m))
  node('p','Five equal stops from the bandstand to Valerie’s. Publish only when a host is available.',schedule)
  action(schedule,'Publish meeting',()=>ask(IDEAS+'?model=bng1',{type:'meeting',title:title.value,text:agenda.value,start:Date.parse(start.value),minutes:Number(length.value)}),'Confirm public invitation')
  const posts=[...ideas.map(i=>[i,'?model=bng1']),...early.map(i=>[i,''])]
  node('h1','Ideas ('+posts.length+')',root)
  if(!posts.length)node('p','No ideas yet.',root)
  for(const [idea,model] of posts){
    const item=node('article','',root)
    node('strong',idea.title,item)
    node('p',idea.text,item)
    node('small',idea.project?'Ashford Together · Discussion starter':idea.name+' · '+when(idea.created),item)
    if(idea.meeting){
      const state=meetingState(idea.meeting)
      node('p',state+' · '+londonTime(idea.meeting.start),item)
      node('a','Open meeting page',item).href='/discussion/'+idea.id
      if(['Upcoming','Live'].includes(state))node('a','Host audio on meeting page',item).href='/discussion/'+idea.id+'?host=1'
      if(['Upcoming','Live'].includes(state))action(item,'Cancel meeting',()=>ask(IDEAS+model,{type:'cancel',id:idea.id}),'Confirm cancellation')
    }else if(model){
      const update=node('details','',item)
      node('summary','Progress · '+stage(idea),update)
      for(const entry of idea.updates||[])node('p',when(entry.created)+' · '+entry.stage+' — '+entry.text,update)
      const label=node('label','Stage ',update)
      const select=node('select','',label)
      for(const s of stages)select.add(new Option(s,s))
      select.value=stage(idea)
      const note=node('textarea','',node('label','Public update',update))
      note.maxLength=500
      note.placeholder='Describe what happened. Cite the decision for any formal approval.'
      action(update,'Publish update',()=>ask(IDEAS+model,{type:'progress',id:idea.id,stage:select.value,text:note.value}),'Confirm public update')
    }
    action(node('div','',item,'actions'),'Remove idea',()=>ask(IDEAS+model,{type:'remove',id:idea.id}),'Tap again to delete')
    for(const reply of idea.replies){
      const r=node('div','',item,'reply')
      node('p',reply.text,r)
      node('small',reply.name+' · '+when(reply.created),r)
      action(node('div','',r,'actions'),'Remove comment',()=>ask(IDEAS+model,{type:'remove',id:idea.id,reply:reply.id}),'Tap again to delete')
    }
  }
  $('#enter').hidden=true
  root.hidden=$('#out').hidden=false
}
function leave(message=''){
  sessionStorage.removeItem('owner')
  $('#enter').hidden=false
  $('#content').hidden=$('#out').hidden=true
  $('#content').replaceChildren()
  $('#enter .problem').textContent=message
}
$('#out').onclick=()=>leave()
$('#enter').onsubmit=async e=>{
  e.preventDefault()
  const button=$('#enter button')
  button.disabled=true
  sessionStorage.owner=e.target.password.value
  try{await show();e.target.reset()}catch(error){leave(error.message)}
  button.disabled=false
}
if(sessionStorage.owner)show().catch(e=>leave(e.message))
