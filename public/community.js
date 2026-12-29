import {topics} from './topics.js'

const $=id=>document.getElementById(id)
const visitor=localStorage.visitor ||= crypto.randomUUID()
const id=location.pathname.startsWith('/discussion/')?location.pathname.split('/').pop():null
const url=row=>'/discussion/'+encodeURIComponent(row.id)
const saved=row=>localStorage.getItem('saved:'+row.id)==='1'
const count=(n,word)=>n+' '+word+(n===1?'':'s')
const byline=row=>row.project?'Ashford Together · Discussion starter':
  row.name+' · '+new Date(row.created).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'})
const activity=row=>row.replies.at(-1)?.created||row.created||0
let rows=[],current,pending
function add(parent,tag,text,cls=''){
  const el=document.createElement(tag)
  el.className=cls
  if(text)el.textContent=text
  parent.append(el)
  return el
}
function place(row){
  if(row.place)return row.place
  const [x,,z]=row.point
  const distance=t=>Math.hypot(t.point[0]-x,t.point[2]-z)
  const closest=topics.reduce((a,b)=>distance(a)<distance(b)?a:b)
  return distance(closest)<22?'Near '+closest.place.replace(/^Near /,''):'Ashford'
}
function preview(parent,row){
  const img=add(parent,'img')
  img.src=row.image
  img.alt='Possible future at '+row.place
  img.loading='lazy'
}
function feed(){
  $('feedPage').hidden=false
  const query=$('query').value.toLowerCase().trim()
  const choices=[()=>true,r=>!r.project,r=>!r.replies.length,saved]
  const rank=[activity,r=>r.created||0,r=>r.score,r=>r.replies.length][$('sort').selectedIndex]
  const list=rows.filter(choices[$('filter').selectedIndex]).filter(r=>
    [r.title,r.text,r.name,place(r),r.category].join(' ').toLowerCase().includes(query))
  list.sort((a,b)=>rank(b)-rank(a))
  const root=$('results')
  root.replaceChildren()
  if(!list.length)add(root,'p',$('filter').value==='Saved'?'No matching saved ideas. Open a discussion and choose Save to keep it on this device.':'No matches. Try another search or propose an idea.')
  for(const row of list){
    const entry=add(root,'a',null,'entry')
    entry.href=url(row)
    if(row.image)preview(entry,row)
    const body=add(entry,'div')
    const link=body
    add(link,'small',place(row)+(row.project?' · Ashford Together':' · '+row.name),'place')
    add(link,'h2',row.title)
    add(link,'p',row.text)
    add(body,'small',count(row.score,'vote')+' · '+count(row.replies.length,'comment')+
      (row.project?' · Discussion starter':' · '+new Date(row.created).toLocaleDateString('en-GB'))+(saved(row)?' · Saved':''))
  }
}
function thread(){
  current=rows.find(r=>r.id===id)
  $('discussion').hidden=!current
  if(!current){
    $('message').textContent='This discussion is unavailable. '
    add($('message'),'a','Browse other ideas').href='/community.html'
    return
  }
  const row=current
  const post=$('post')
  if(!post.childElementCount){
    add(post,'small',place(row),'place')
    add(post,'h1',row.title)
    add(post,'small',byline(row))
    if(row.image){
      const figure=add(post,'figure')
      preview(figure,row)
      add(figure,'figcaption','Possible future · An illustration from the 3D model')
    }
    add(post,'p',row.text)
    $('visit').href='/?idea='+encodeURIComponent(id)+(row.project?'&vision=future':'')
  }
  $('vote').textContent=(row.voted?'Voted':'Vote')+' · '+row.score
  $('vote').setAttribute('aria-pressed',String(row.voted))
  $('save').textContent=saved(row)?'Saved':'Save'
  $('save').setAttribute('aria-pressed',String(saved(row)))
  $('commentCount').textContent='Comments ('+row.replies.length+')'
  $('comments').replaceChildren()
  if(!row.replies.length)add($('comments'),'p','Be the first to respond.')
  for(const reply of row.replies){
    const article=add($('comments'),'article')
    add(article,'small',byline(reply))
    add(article,'p',reply.text)
  }
}
async function sync(action){
  if(pending){
    if(!action)return false
    await pending
  }
  pending=request(action)
  try{return await pending}finally{pending=null}
}
async function request(action){
  const message=action?.type==='reply'?$('reply'):action?.type==='idea'?$('proposal'):null
  const status=message?.querySelector('[role=status]')||$('message')
  try{
    const response=await fetch('/.netlify/functions/ideas?model=bng1',{
      method:action?'POST':'GET',headers:{'X-Visitor':visitor,'Content-Type':'application/json'},
      body:action?JSON.stringify(action):undefined,signal:AbortSignal.timeout(12000)
    })
    const data=await response.json()
    if(!response.ok){status.textContent=data.error;return false}
    status.textContent=''
    $('message').textContent=''
    if(action?.type==='idea'){
      location.assign(url(data[0]))
      return true
    }
    if(!rows.length||JSON.stringify(data)!==JSON.stringify(rows)){
      rows=data
      if(id)thread()
      else feed()
    }
    return true
  }catch{
    status.textContent='Could not reach Community. '
    add(status,'button','Retry connection').onclick=()=>sync()
    return false
  }
}
$('vote').onclick=async()=>{
  $('vote').disabled=true
  await sync({type:'vote',id,active:!current.voted})
  $('vote').disabled=false
}
$('save').onclick=()=>{
  localStorage.setItem('saved:'+id,saved(current)?'0':'1')
  thread()
  $('feedback').textContent=saved(current)?'Saved on this device.':'Removed from saved ideas.'
}
$('share').onclick=async()=>{
  try{
    if(navigator.share)await navigator.share({title:current.title,url:location.href})
    else{
      await navigator.clipboard.writeText(location.href)
      $('feedback').textContent='Link copied.'
    }
  }catch(error){if(error.name!=='AbortError')$('feedback').textContent=location.href}
}
for(const key of ['filter','query','sort'])$(key).oninput=feed
for(const topic of topics)$('proposal').elements.place.add(new Option(topic.place,topic.id))
$('propose').onclick=()=>{
  $('proposal').hidden=false
  $('proposal').elements.place.focus()
}
$('cancel').onclick=()=>{$('proposal').hidden=true;$('propose').focus()}
for(const form of [$('proposal'),$('reply')]){
  const status=add(form,'p')
  status.setAttribute('role','status')
  form.elements.name.value=localStorage.nickname||''
  form.onsubmit=async e=>{
    e.preventDefault()
    const input=Object.fromEntries(new FormData(form))
    const topic=topics.find(t=>t.id===input.place)
    const action=topic?{...input,type:'idea',point:topic.point}:{...input,type:'reply',id}
    e.submitter.disabled=true
    if(await sync(action)){
      localStorage.nickname=input.name
      if(!topic){form.elements.text.value='';status.textContent='Comment posted.'}
    }
    e.submitter.disabled=false
  }
}
sync()
setInterval(()=>{if(!document.hidden)sync()},30000)
