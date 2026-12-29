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
    return {...topic,votes:saved?.votes||[],replies:saved?.replies||[]}
  })]
}
function view(rows,user){
  return rows.map(({votes,...rest})=>({...rest,score:votes.length,voted:votes.includes(user)}))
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
  if(!input || !['idea','reply','vote','remove'].includes(input.type))return fail('Unknown action')
  const {type,id,point,active}=input
  if(type==='remove'&&!await owner(req))return fail('That password is not right.',401)
  const name=clean(input.name,36)||'Neighbour'
  const text=clean(input.text,1200)
  const title=clean(input.title,90)
  const created=Date.now()
  const item={id:randomUUID(),name,text,created}
  for(let i=0;i<6;i++){
    const current=await store.getWithMetadata(key,{type:'json'})
    const rows=current?.data||[]
    if(type==='idea'){
      if(!title||!text||!Array.isArray(point)||point.length!==3||
        !point.every((v,k)=>Number.isFinite(v)&&v>=min[k]&&v<=max[k])||
        (mapped&&Math.hypot(point[0]+85.25,point[2]+17.96)>1000.001))
        return fail('Choose a place and add a title and description.')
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
