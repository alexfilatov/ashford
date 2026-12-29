import {meetingState,londonTime,walkStops} from './town-hall.js'
import {describe} from './layout.js'
import {stage,activity,unread,following,markRead} from './participation.js'
import {topics} from './topics.js'

const $=id=>document.getElementById(id)
const visitor=localStorage.visitor ||= crypto.randomUUID()
const id=location.pathname.startsWith('/discussion/')?location.pathname.split('/').pop():null
const url=row=>'/discussion/'+encodeURIComponent(row.id)
const saved=row=>localStorage.getItem('saved:'+row.id)==='1'
const count=(n,word)=>n+' '+word+(n===1?'':'s')
const byline=row=>row.project?'Ashford Together · Discussion starter':
  row.name+' · '+new Date(row.created).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'})
const params=new URLSearchParams(location.search)
const shopId=params.get('shop')
const shops=new Map()
if(params.get('filter')==='polls')$('filter').value='Polls'
if(params.get('filter')==='unread')$('filter').value='Unread updates'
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
  $('walks').hidden=!!shopId
  const upcoming=rows.filter(r=>r.meeting&&['Upcoming','Live'].includes(meetingState(r.meeting))).sort((a,b)=>a.meeting.start-b.meeting.start)[0]
  $('nextMeeting').replaceChildren()
  if(upcoming)add($('nextMeeting'),'a',meetingState(upcoming.meeting)+' town hall · '+londonTime(upcoming.meeting.start)).href=url(upcoming)
  const query=$('query').value.toLowerCase().trim()
  const updates=rows.filter(unread).length
  $('updates').hidden=!updates||!!shopId||$('filter').value==='Unread updates'
  $('showUpdates').textContent='See '+count(updates,'followed discussion')+' with updates →'
  const choices=[()=>true,r=>!r.project&&!r.meeting,r=>!r.replies.length,saved,r=>r.poll,following,unread,r=>r.updates?.length,r=>r.layout,r=>r.meeting]
  const rank=[activity,r=>r.created||0,r=>r.score,r=>r.replies.length][$('sort').selectedIndex]
  const list=rows.filter(r=>!shopId||r.shop===shopId).filter(choices[$('filter').selectedIndex]).filter(r=>
    [r.title,r.text,r.name,place(r),r.category].join(' ').toLowerCase().includes(query))
  list.sort((a,b)=>rank(b)-rank(a))
  const root=$('results')
  root.replaceChildren()
  if(!list.length){
    const hints={
      Saved:'Open a discussion and choose Save to keep it on this device.',
      Following:'Choose Follow on a discussion to hear about new comments and project updates here.',
      'Unread updates':'You’re up to date on this browser.'
    }
    add(root,'p',query?'No matches. Try a different search.':hints[$('filter').value]||
      (shopId?'No matching discussions here yet. Propose an idea for this business.':'No matches. Try another filter or propose an idea.'))
  }
  for(const row of list){
    const entry=add(root,'a',null,'entry')
    entry.href=url(row)
    if(row.image)preview(entry,row)
    const body=add(entry,'div')
    const link=body
    if(unread(row))add(body,'strong','New activity','newActivity')
    add(link,'small',place(row)+(row.project?' · Ashford Together':' · '+row.name),'place')
    add(link,'h2',row.title)
    add(link,'p',row.text)
    if(row.meeting)add(body,'strong',meetingState(row.meeting)+' town hall · '+londonTime(row.meeting.start),'pollCount')
    if(row.layout)add(body,'strong','3D layout · '+describe(row.layout),'pollCount')
    if(row.poll)add(body,'strong','Poll · '+count(row.poll.counts.reduce((sum,n)=>sum+n,0),'response'),'pollCount')
    if(row.updates?.length)add(body,'strong','Progress · '+stage(row),'pollCount')
    add(body,'small',count(row.score,'vote')+' · '+count(row.replies.length,'comment')+
      (row.project?' · Discussion starter':' · '+new Date(row.created).toLocaleDateString('en-GB'))+(saved(row)?' · Saved':''))
  }
}
function renderPoll(row){
  const root=$('poll')
  root.hidden=!row.poll
  if(!row.poll)return
  const {labels,counts,choice}=row.poll
  const total=counts.reduce((sum,n)=>sum+n,0)
  const focus=root.contains(document.activeElement)?document.activeElement.dataset.choice:null
  root.replaceChildren()
  add(root,'h2','Community poll')
  add(root,'p','Choose one answer. You can change it or withdraw it on this browser.')
  async function ballot(value){
    const buttons=root.querySelectorAll('button')
    buttons.forEach(b=>b.disabled=true)
    await sync({type:'ballot',id,choice:value})
    buttons.forEach(b=>b.disabled=false)
  }
  labels.forEach((label,i)=>{
    const percent=total?Math.round(counts[i]/total*100):0
    const b=add(root,'button',null,'answer')
    b.dataset.choice=i
    b.setAttribute('aria-pressed',String(choice===i))
    add(b,'span',(choice===i?'✓ ':'')+label)
    add(b,'span',counts[i]+' · '+percent+'%')
    const bar=add(b,'span',null,'barFill')
    bar.style.width=percent+'%'
    b.onclick=()=>ballot(choice===i?null:i)
    if(focus===String(i))b.focus({preventScroll:true})
  })
  add(root,'small',count(total,'response')+' · One answer per browser. Separate from votes supporting the idea.')
  if(choice!==null)add(root,'button','Withdraw answer','withdraw').onclick=()=>ballot(null)
}
function historyFor(row){
  const root=$('history')
  root.hidden=!row.updates?.length
  root.replaceChildren()
  if(root.hidden)return
  add(root,'h2','Progress')
  add(root,'small','Updates from Ashford Together')
  for(const entry of [...row.updates].reverse()){
    const item=add(root,'article')
    add(item,'strong',entry.stage)
    add(item,'small',new Date(entry.created).toLocaleDateString('en-GB',{dateStyle:'long'}))
    add(item,'p',entry.text)
  }
}
import {player} from './broadcast.js'
let removePlayer
function audioPanel(row){
  const box=$('broadcast')
  box.hidden=!row?.meeting||meetingState(row.meeting)!=='Live'
  if(box.hidden){
    removePlayer?.()
    removePlayer=null
    box.replaceChildren()
  }else if(!removePlayer){
    const host=new URLSearchParams(location.search).get('host')==='1'&&!!sessionStorage.owner
    add(box,'h2',host?'Host audio':'Town hall audio')
    add(box,'p',host?'Your microphone will be public. Keep this page visible while broadcasting.':'Listen without a microphone. Ask questions in the comments below.')
    removePlayer=player(box,row.id,host)
  }
}
function thread(){
  current=rows.find(r=>r.id===id)
  audioPanel(current)
  $('discussion').hidden=!current
  if(!current){
    $('message').textContent='This discussion is unavailable. '
    add($('message'),'a','Browse other ideas').href='/community.html'
    return
  }
  const row=current
  const post=$('post')
  if(!post.childElementCount){
    if(row.shop)add(post,'a',place(row)+' · All discussions','place').href='/community.html?shop='+encodeURIComponent(row.shop)
    else add(post,'small',place(row),'place')
    add(post,'h1',row.title)
    add(post,'small',byline(row))
    if(!row.project&&!row.meeting&&!row.updates?.length)add(post,'small','Progress · Proposed','initialStage')
    if(row.image){
      const figure=add(post,'figure')
      preview(figure,row)
      add(figure,'figcaption','Possible future · An illustration from the 3D model')
    }
    add(post,'p',row.text)
    if(row.layout)add(post,'strong','3D layout · '+describe(row.layout),'place')
    $('visit').href='/?idea='+encodeURIComponent(id)+(row.project?'&vision=future':'')
  }
  if(following(row)&&!document.hidden)markRead(row)
  $('follow').textContent=following(row)?'Following':'Follow'
  $('follow').setAttribute('aria-pressed',String(following(row)))
  if(row.updates?.length)post.querySelector('.initialStage')?.remove()
  if(row.meeting){
    const box=$('meeting'),m=row.meeting
    box.hidden=false
    box.replaceChildren()
    add(box,'h2',meetingState(m)+' · Virtual town hall')
    add(box,'p',londonTime(m.start)+' · '+m.minutes+' minutes')
    const list=add(box,'ol')
    for(const [i,stop] of walkStops.entries()){
      const time=new Date(m.start+i*m.minutes*60000/walkStops.length)
      add(list,'li',time.toLocaleTimeString('en-GB',{timeZone:'Europe/London',hour:'2-digit',minute:'2-digit'})+' · '+stop.place)
    }
    if(!m.cancelled)add(box,'p','Meet in the 3D model. Choose Join group to catch up at each stop. Comments are public. Voice is optional and connects up to four nearby walkers at a time.')
    $('visit').hidden=!!m.cancelled
    $('visit').textContent=meetingState(m)==='Live'?'Join walk ↗':meetingState(m)==='Ended'?'Revisit route ↗':'Preview route ↗'
    $('visit').href='/?tour='+encodeURIComponent(row.id)
  }
  renderPoll(row)
  historyFor(row)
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
  if(pending&&!action)return false
  const next=Promise.resolve(pending).then(()=>request(action))
  pending=next
  try{return await next}finally{if(pending===next)pending=null}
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
    if(!rows.length||JSON.stringify(data)!==JSON.stringify(rows)||current?.meeting||(!id&&rows.some(r=>r.meeting))){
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
$('follow').onclick=()=>{
  if(following(current))localStorage.removeItem('following:'+id)
  else markRead(current)
  thread()
  $('feedback').textContent=following(current)?'New comments and progress will appear in Community on this browser.':'No longer following this discussion.'
}
$('showUpdates').onclick=()=>{
  $('query').value=''
  $('filter').value='Unread updates'
  feed()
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
async function places(){
  const select=$('proposal').elements.place
  if(!shopId)for(const topic of topics)select.add(new Option(topic.place,topic.id))
  try{
    const response=await fetch('/businesses.json')
    const {businesses}=await response.json()
    const group=add(select,'optgroup')
    group.label='Businesses'
    for(const shop of businesses.sort((a,b)=>a.name.localeCompare(b.name))){
      if(shopId&&shop.id!==shopId)continue
      shops.set(shop.id,shop)
      group.append(new Option([shop.name,shop.address].filter(Boolean).join(' · '),shop.id))
    }
    if(shopId)select.value=shopId
  }catch{
    if(!shopId)add($('proposal'),'p','Business directory unavailable. Choose a landmark or pin a spot on the map.')
  }
  if(shopId){
    $('businessScope').hidden=false
    $('businessScope').querySelector('strong').textContent=shops.get(shopId)?.name||'Business unavailable'
    $('propose').disabled=!shops.has(shopId)
  }
}
if(!id)places()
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
    const proposal=form===$('proposal')
    const action={name:input.name,text:input.text,type:proposal?'idea':'reply',id}
    if(proposal){
      action.title=input.title
      if(shops.has(input.place))action.shop=input.place
      else action.point=topics.find(t=>t.id===input.place)?.point
      if(input.choices.trim()){
        action.options=input.choices.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
      }
    }
    e.submitter.disabled=true
    if(await sync(action)){
      localStorage.nickname=input.name
      if(!proposal){form.elements.text.value='';status.textContent='Comment posted.'}
    }
    e.submitter.disabled=false
  }
}
sync()
window.addEventListener('storage',()=>{if(!id&&rows.length)feed()})
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden){
    if(current&&following(current))markRead(current)
    sync()
  }
})
setInterval(()=>{if(!document.hidden)sync()},30000)
