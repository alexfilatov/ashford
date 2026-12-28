import {storeName} from '../../store-name.js'
import {owner,ready} from '../../admin.js'
import {getStore} from '@netlify/blobs'
import {createHash,randomUUID} from 'node:crypto'

const respond=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
const fail=(error,status=400)=>respond({error},status)
const number=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max
const point=p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v))&&Math.hypot(p[0]+85.25,p[1]+17.96)<=1001
const day=864e5,WAITING=200,DAILY=10

// Width and height from the JPEG frame header, or nothing if it is not a sound JPEG.
export function size(b){
  if(b[0]!==0xff||b[1]!==0xd8)return
  for(let i=2;i+9<b.length&&b[i]===0xff;){
    const kind=b[i+1]
    if(kind>=0xc0&&kind<=0xc3)return [b.readUInt16BE(i+7),b.readUInt16BE(i+5)]
    i+=2+b.readUInt16BE(i+2)
  }
}
// The newest approved photo wins wherever two cover the same stretch of wall.
function current(rows){
  const kept=[]
  for(const row of rows.filter(r=>r.approved).sort((a,b)=>b.approved-a.approved)){
    const [x,z]=row.a,dx=row.b[0]-x,dz=row.b[1]-z,length=Math.hypot(dx,dz)
    const covered=kept.some(k=>{
      const [s,t]=[k.a,k.b].map(p=>((p[0]-x)*dx+(p[1]-z)*dz)/length)
      const off=[k.a,k.b].map(p=>Math.abs((p[0]-x)*dz-(p[1]-z)*dx)/length)
      return s<t&&Math.max(...off)<.4&&Math.min(t,length)-Math.max(s,0)>.3
    })
    if(!covered)kept.push(row)
  }
  return kept
}
const view=({id,a,b,top,out,credit})=>({id,a,b,top,out,credit})

export async function handle(req,store){
  const url=new URL(req.url),image=url.searchParams.get('image')
  const rows=async()=>(await store.get('skins',{type:'json'}))||[]
  if(req.method==='GET'){
    const admin=await owner(req)
    if(image){
      const row=(await rows()).find(r=>r.id===image)
      if(!row||!(row.approved||admin))return fail('No such photo',404)
      const data=await store.get('skin/'+row.id,{type:'arrayBuffer'})
      if(!data)return fail('No such photo',404)
      return new Response(data,{headers:{'Content-Type':'image/jpeg','X-Content-Type-Options':'nosniff','Cache-Control':row.approved?'public, max-age=3600':'private, no-store'}})
    }
    if(!url.searchParams.has('all'))return respond(current(await rows()).map(view))
    if(!ready())return fail('Set ADMIN_PASSWORD (12 characters or more) in the Netlify settings, then redeploy.',503)
    if(!admin)return fail('That password is not right.',401)
    return respond((await rows()).map(r=>({...view(r),created:r.created,approved:r.approved})))
  }
  if(req.method!=='POST')return fail('Method unavailable',405)
  if(!req.headers.get('content-type')?.startsWith('application/json'))return fail('JSON required')
  const raw=await req.text()
  if(raw.length>1400000)return fail('That picture is too large.',413)
  let input
  try{input=JSON.parse(raw)}catch{return fail('Invalid JSON')}
  if(input?.type==='add')return add(req,store,input)
  if(!['approve','remove'].includes(input?.type))return fail('Unknown action')
  if(!await owner(req))return fail('That password is not right.',401)
  const done=await change(store,list=>{
    const row=list.find(r=>r.id===input.id)
    if(!row)return
    if(input.type==='approve')row.approved=Date.now()
    else list.splice(list.indexOf(row),1)
    return list
  })
  if(done&&input.type==='remove')await store.delete('skin/'+input.id)
  return done?respond({ok:true}):fail('This photo is no longer here.',404)
}
async function change(store,edit){
  for(let i=0;i<6;i++){
    const old=await store.getWithMetadata('skins',{type:'json'})
    const next=edit(old?.data||[])
    if(!next)return false
    if((await store.setJSON('skins',next,old?{onlyIfMatch:old.etag}:{onlyIfNew:true})).modified)return true
  }
  throw Error('Busy')
}
async function add(req,store,{a,b,top,out,credit,agreed,image}){
  if(!ready())return fail('Photos are not open yet. Please try again another day.',503)
  const client=req.headers.get('x-visitor')
  if(!/^[\da-f-]{36}$/i.test(client||''))return fail('Missing browser identity')
  if(agreed!==true)return fail('Please confirm that you took the photo.')
  if(!point(a)||!point(b)||!number(Math.hypot(a[0]-b[0],a[1]-b[1]),1,80)||!number(top,-32,120)||!number(out,0,.4))return fail('Choose a wall on the map first.')
  const bytes=Buffer.from(typeof image==='string'?image:'','base64'),dims=size(bytes)
  if(!dims||dims.some(v=>v<16||v>2048))return fail('That picture could not be read. Please try another.')
  const user=createHash('sha256').update(client).digest('hex'),id=randomUUID(),created=Date.now()
  const name=typeof credit==='string'?credit.trim().slice(0,36):''
  let full
  const row={id,a,b,top,out,credit:name,user,created}
  await store.set('skin/'+id,new Uint8Array(bytes).buffer)
  const saved=await change(store,list=>{
    full=list.filter(r=>!r.approved).length>=WAITING?'Many photos are waiting to be checked. Please try again later.':
      list.filter(r=>r.user===user&&created-r.created<day).length>=DAILY?'That is ten photos today. Thank you! Please come back tomorrow.':''
    return full?null:[...list,row]
  }).catch(async e=>{await store.delete('skin/'+id);throw e})
  if(!saved){await store.delete('skin/'+id);return fail(full,429)}
  return respond({ok:true})
}
export default async function handler(req){
  try{
    return await handle(req,getStore({name:storeName,consistency:'strong'}))
  }catch(e){
    console.error('Photo storage failed',e.name)
    return fail('Photos are temporarily unavailable. Please try again.',503)
  }
}
