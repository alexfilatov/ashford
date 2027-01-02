import {getStore} from '@netlify/blobs'
import {storeName} from '../../store-name.js'
import {owner} from '../../admin.js'
import {enabled,runCloud} from '../lib/cloud.mjs'

export default async function handler(req){
  if(req.method!=='POST'||!enabled()||!await owner(req))return
  const {id}=await req.json()
  if(typeof id==='string')await runCloud(getStore({name:storeName,consistency:'strong'}),id)
}
