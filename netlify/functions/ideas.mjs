import {layoutError} from '../../public/layout.js'
import directory from '../../public/businesses.json' with {type:'json'}
import {polls,stages} from '../../public/participation.js'
import {topics} from '../../public/topics.js'
import { storeName } from '../../store-name.js'
import { owner } from '../../admin.js'
import { getStore } from '@netlify/blobs'
import { createHash, randomUUID } from 'node:crypto'

const respond=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
const fail=(error,status=400)=>respond({error},status)
function clean(s,max){
  return typeof s==='string' && s.trim().length<=max ? s.trim() : ''
}
// Keep editorial wording in source. Store only engagement and moderation state.
// Removed topics stay removed across deployments and never recreate a thread.
export function discussions(rows,mapped){
  if(!mapped)return rows
  const state=new Map(rows.map(row=>[row.id,row]))
  const visible=topics.filter(topic=>!state.get(topic.id)?.removed)
  return [...rows.filter(row=>!row.project),...visible.map(topic=>{
    const saved=state.get(topic.id)
    return {...saved,...topic,votes:saved?.votes||[],replies:saved?.replies||[]}
  })]
}
function view(rows,user){
  return rows.map(({votes,ballots={},options,...rest})=>{
    const row={...rest,score:votes.length,voted:votes.includes(user)}
    const labels=options||polls[row.id]
    if(labels){
      const counts=labels.map(()=>0)
      for(const choice of Object.values(ballots))counts[choice]++
      row.poll={labels,counts,choice:ballots[user]??null}
    }
    return row
  })
}

export async function handle(req,store){
  const mapped=new URL(req.url).searchParams.get('model')==='bng1'
  const key=mapped?'bng1':'town'
  const min=mapped?[-1086,-32,-1018]:[-100,-3,-56]
  const max=mapped?[915,80,983]:[100,32,56]
  const client=req.headers.get('x-visitor')
  if(!/^[\da-f-]{36}$/i.test(client||''))return fail('Missing browser identity')
  const user=createHash('sha256').update(client).digest('hex')
  if(req.method==='GET')return respond(view(discussions(await store.get(key,{type:'json'})||[],mapped),user))
  if(req.method!=='POST')return fail('Method unavailable',405)
  if(!req.headers.get('content-type')?.startsWith('application/json'))return fail('JSON required')
  const raw=await req.text()
  if(raw.length>6000)return fail('Please shorten your post.')
  let input
  try{input=JSON.parse(raw)}catch{return fail('Invalid JSON')}
  if(!input || !['idea','reply','vote','remove','progress','ballot','meeting','cancel'].includes(input.type))return fail('Unknown action')
  const {type,id,active}=input
  if(!mapped&&['progress','ballot','meeting','cancel'].includes(type))return fail('Use the mapped community.')
  const shop=mapped&&type==='idea'&&directory.businesses.find(s=>s.id===input.shop)
  if(type==='idea'&&input.shop&&!shop)return fail('Choose a listed business.')
  const point=shop?[shop.point[0],1,shop.point[1]]:input.point
  if(['remove','progress','meeting','cancel'].includes(type)&&!await owner(req))return fail('That password is not right.',401)
  const name=clean(input.name,36)||'Neighbour'
  const text=clean(input.text,1200)
  const title=clean(input.title,90)
  const created=Date.now()
  const item={id:randomUUID(),name,text,created}
  for(let i=0;i<6;i++){
    const current=await store.getWithMetadata(key,{type:'json'})
    const rows=current?.data||[]
    if(type==='meeting'){
      const {start,minutes}=input
      if(!title||!text||!Number.isSafeInteger(start)||start<=created||start>created+366*86400000||![20,30,45,60].includes(minutes))
        return fail('Give the meeting a title, agenda, duration and future start within one year.')
      if(rows.some(r=>r.meeting&&!r.meeting.cancelled&&start<r.meeting.start+r.meeting.minutes*60000&&r.meeting.start<start+minutes*60000))
        return fail('Another walk is scheduled at that time.')
      rows.unshift({...item,name:'Ashford Together',title,meeting:{start,minutes},place:'Bandstand',point:[-85.25,1,-17.96],
        image:'/discussions/music.jpg',votes:[],replies:[]})
    }else if(type==='idea'){
      if(!title||!text||!Array.isArray(point)||point.length!==3||
        !point.every((v,k)=>Number.isFinite(v)&&v>=min[k]&&v<=max[k])||
        (mapped&&Math.hypot(point[0]+85.25,point[2]+17.96)>1000.001))
        return fail('Choose a place and add a title and description.')
      if(input.layout!==undefined){
        if(!mapped||shop)return fail('Choose a spot on the street for this layout.')
        const issue=layoutError(input.layout)
        if(issue)return fail(issue)
        const first=input.layout[0]
        if(first.x!==point[0]||first.z!==point[2])return fail('Place the pin at the first object.')
        item.layout=input.layout.map(({kind,x,z,angle})=>({kind,x,z,angle}))
        item.future=input.future===true
      }
      if(mapped&&input.options!==undefined){
        if(!Array.isArray(input.options)||input.options.length<2||input.options.length>5)
          return fail('Provide two to five poll choices.')
        const options=input.options.map(label=>clean(label,70))
        if(options.includes('')||new Set(options.map(s=>s.toLowerCase())).size!==options.length)
          return fail('Use distinct choices of up to 70 characters each.')
        item.options=options
      }
      if(shop){item.shop=shop.id;item.place=shop.name}
      rows.unshift({...item,title,point,votes:[],replies:[]})
    }else{
      let idea=rows.find(row=>row.id===id)
      if(idea?.removed)return fail('This idea is no longer available.',404)
      if(!idea&&mapped&&topics.some(topic=>topic.id===id)){
        idea={id,project:true,votes:[],replies:[]}
        rows.push(idea)
      }
      if(!idea)return fail('This idea is no longer available.',404)
      if(type==='remove'){
        if(input.reply)idea.replies=idea.replies.filter(r=>r.id!==input.reply)
        else if(idea.project)rows[rows.indexOf(idea)]={id,project:true,removed:true}
        else rows.splice(rows.indexOf(idea),1)
      }else if(type==='cancel'){
        if(!idea.meeting||idea.meeting.cancelled||created>=idea.meeting.start+idea.meeting.minutes*60000)
          return fail('This meeting cannot be cancelled.')
        idea.meeting.cancelled=true
        idea.updates=[{stage:'Cancelled',text:'The organiser has cancelled this walk.',created}]
      }else if(type==='progress'){
        if(idea.meeting)return fail('Meetings use their scheduled time.')
        if(!stages.includes(input.stage)||!text||text.length>500)return fail('Select a stage and add a public note of up to 500 characters.')
        idea.updates??=[]
        idea.updates.push({stage:input.stage,text,created})
      }else if(type==='ballot'){
        const choices=idea.options||polls[id]
        const choice=input.choice
        if(!choices||!(choice===null||Number.isInteger(choice)&&choice>=0&&choice<choices.length))
          return fail('Choose a valid poll option.')
        idea.ballots??={}
        if(choice===null)delete idea.ballots[user]
        else idea.ballots[user]=choice
      }else if(type==='reply'){
        if(!text)return fail('Write a comment first.')
        idea.replies.push(item)
      }else{
        if(typeof active!=='boolean')return fail('Invalid vote')
        idea.votes=idea.votes.filter(v=>v!==user)
        if(active)idea.votes.push(user)
      }
    }
    const result=await store.setJSON(key,rows,current?{onlyIfMatch:current.etag}:{onlyIfNew:true})
    if(result.modified)return respond(view(discussions(rows,mapped),user))
  }
  return fail('Someone else just posted. Please try again.',409)
}
export default async function handler(req){
  try{
    return await handle(req,getStore({name:storeName,consistency:'strong'}))
  }catch(e){
    console.error('Ideas storage failed',e.name)
    return fail('Ideas are temporarily unavailable.',503)
  }
}
