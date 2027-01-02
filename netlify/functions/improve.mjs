import {getStore} from '@netlify/blobs'
import {createHash,randomUUID} from 'node:crypto'
import {owner} from '../../admin.js'
import {storeName} from '../../store-name.js'

const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
const fail=(error,status=400)=>reply({error},status)
const digest=s=>createHash('sha256').update(s).digest('hex')
import {key,enabled} from '../lib/cloud.mjs'
const lease=60*60*1000
const text=(s,max)=>typeof s==='string'&&s.length<=max
const vector=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<20000)
const valid=s=>s&&vector(s.point)&&vector(s.camera)&&Math.hypot(s.point[0]+85.25,s.point[2]+17.96)<=1001&&
  text(s.name,180)&&s.name.trim()&&text(s.note,600)&&text(s.mesh,300)&&['today','future'].includes(s.version)&&
  text(s.preview,140000)&&/^data:image\/jpeg;base64,[a-z0-9+/]+=*$/i.test(s.preview)

export async function handle(req,store){
  const auth=req.headers.get('authorization')||''
  const worker=auth.startsWith('Worker ')
  if(!worker&&!await owner(req))return fail('Sign in as an administrator.',401)
  let input
  if(req.method==='POST'){
    if(!req.headers.get('content-type')?.startsWith('application/json'))return fail('JSON required')
    const body=await req.text()
    if(body.length>150000)return fail('Request too large.',413)
    try{input=JSON.parse(body)}catch{return fail('Invalid JSON')}
  }else if(req.method!=='GET')return fail('Method unavailable.',405)
  for(let attempt=0;attempt<5;attempt++){
    const old=await store.getWithMetadata(key,{type:'json'})
    const state=old?.data||{jobs:[]},now=Date.now()
    if(worker&&(!state.until||state.until<=now||state.hash!==digest(auth.slice(7))))return fail('Pair the worker again.',401)
    const jobs=state.jobs
    for(const job of jobs)if((job.status==='running'&&job.started+lease<now)||(job.status==='cloud'&&job.started+960000<now)){
      job.status='failed'
      job.report='Worker timed out. Check progress before retrying.'
    }
    if(req.method==='GET'){
      if(worker)return fail('Admin only.',403)
      const id=new URL(req.url).searchParams.get('draft')
      if(id){
        const job=jobs.find(j=>j.revisionId===id&&j.status==='draft')
        if(!job)return fail('Draft no longer available.',404)
        return reply({point:job.point,camera:job.camera,...job.draft})
      }
      return reply({cloud:enabled(),paired:state.until>now,jobs:jobs.map(({claim,preview,draft,...job})=>job)})
    }
    const action=input?.type
    if(worker!==['claim','finish'].includes(action))return fail('Not permitted.',403)
    let result={ok:true}
    if(action==='pair'){
      const token=randomUUID()+randomUUID()
      state.hash=digest(token)
      state.until=now+86400000
      result={token}
    }else if(action==='revoke'){
      delete state.hash
      delete state.until
    }else if(action==='add'){
      if(!valid(input))return fail('Choose a map object and give it a short name.')
      if(jobs.length>=25)return fail('Remove a finished request before adding another.',409)
      const {name,note,point,camera,mesh,version,preview}=input
      const id=randomUUID()
      const normal=vector(input.normal)?input.normal:null
      jobs.unshift({id,normal,name:name.trim(),note,point,camera,mesh,version,preview,created:now,status:'queued'})
      result={id}
    }else if(action==='claim'){
      const job=jobs.findLast(j=>j.status==='queued')
      if(!job)return reply({job:null})
      Object.assign(job,{status:'running',started:now,claim:randomUUID()})
      result={job}
    }else{
      const job=jobs.find(j=>j.id===input?.id)
      if(!job)return fail('Request not found.',404)
      if(action==='finish'){
        if(job.status!=='running'||input.claim!==job.claim)return fail('Assignment expired.',409)
        if(!text(input.report,8000)||!['review','failed','evidence'].includes(input.status))return fail('Invalid report.')
        Object.assign(job,{status:input.status,report:input.report,finished:now})
        delete job.claim
      }else if(action==='cloud'&&['queued','failed','evidence','draft'].includes(job.status)){
        if(!enabled())return fail('Cloud processing is disabled.',409)
        if(job.status==='draft'&&input.revisionId!==job.revisionId)return fail('Refresh the draft.',409)
        if(!text(input.revision,600)||(job.status==='draft'&&!input.revision.trim()))return fail('Describe the requested changes in up to 600 characters.')
        Object.assign(job,{status:'pending',revision:input.revision})
        delete job.report
        delete job.sources
        delete job.revisionId
      }else if(action==='publish'&&job.status==='draft'&&job.revisionId===input.revisionId){
        job.status='published'
      }else if(action==='withdraw'&&job.status==='published'&&job.revisionId===input.revisionId){
        job.status='draft'
        job.revisionId=randomUUID()
      }else if(action==='remove'&&!['running','cloud','published'].includes(job.status))jobs.splice(jobs.indexOf(job),1)
      else if(action==='retry'&&['failed','evidence'].includes(job.status)){
        delete job.draft
        delete job.sources
        job.status='queued'
        delete job.report
        delete job.finished
      }else return fail('Request cannot be changed.',409)
    }
    if((await store.setJSON(key,state,old?{onlyIfMatch:old.etag}:{onlyIfNew:true})).modified)return reply(result)
  }
  return fail('Queue busy. Retry shortly.',409)
}
export default async function handler(req){
  try{return await handle(req,getStore({name:storeName,consistency:'strong'}))}
  catch{return fail('Map requests temporarily unavailable.',503)}
}
