import {getStore} from '@netlify/blobs'
import {storeName} from '../../store-name.js'
import {key} from '../lib/cloud.mjs'

export async function edits(req,store){
  if(req.method!=='GET')return new Response(null,{status:405})
  const state=await store.get(key,{type:'json'})
  return Response.json((state?.jobs||[]).filter(j=>j.status==='published').map(j=>({
    point:j.point,today:j.draft.today,future:j.draft.future
  })),{headers:{'Cache-Control':'public, max-age=30'}})
}
export default req=>edits(req,getStore({name:storeName,consistency:'strong'}))
