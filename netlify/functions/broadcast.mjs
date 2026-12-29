import {getStore} from '@netlify/blobs'
import {storeName} from '../../store-name.js'
import {owner} from '../../admin.js'

const uuid=/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/
const reply=(status,end)=>Response.json({end},{status,headers:{'Cache-Control':'no-store'}})

// Approve only the random challenge held by this particular host socket.
// The admin password stays on the site. Cloudflare rechecks the grant while live.
export async function broadcast(req,store){
  if(req.method!=='POST')return reply(405)
  const {type,id,challenge}=await req.json().catch(()=>null)||{}
  if(!['grant','check'].includes(type)||!uuid.test(id)||!uuid.test(challenge))return reply(400)
  if(type==='grant'&&!await owner(req))return reply(401)
  const key='broadcast-'+id
  if(type==='check'&&await store.get(key)!==challenge)return reply(403)
  const rows=await store.get('bng1',{type:'json'})
  const meeting=rows?.find(row=>row.id===id)?.meeting
  const end=meeting?.start+meeting?.minutes*60000
  if(!meeting||meeting.cancelled||!(meeting.start<=Date.now()&&Date.now()<end))return reply(403)
  if(type==='grant')await store.set(key,challenge)
  return reply(200,end)
}
export default req=>broadcast(req,getStore({name:storeName,consistency:'strong'}))
