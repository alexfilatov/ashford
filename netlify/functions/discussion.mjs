import {readFile} from 'node:fs/promises'
import {getStore} from '@netlify/blobs'
import {storeName} from '../../store-name.js'
import {discussions} from './ideas.mjs'

export const config={path:'/discussion/:id'}
const escape=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export async function discussion(req,store){
  const url=new URL(req.url)
  const id=url.pathname.split('/').pop()
  const rows=discussions(await store.get('bng1',{type:'json'})||[],true)
  const row=rows.find(r=>r.id===id)
  const page=await readFile('public/community.html','utf8')
  const title=escape(row?.title||'Discussion unavailable')+' | Ashford Together'
  const meta=`<title>${title}</title>
<meta property="og:title" content="${title}">
<meta property="og:type" content="article">
<meta property="og:url" content="${escape(url.origin+url.pathname)}">
<meta property="og:description" content="${escape(row?.text.slice(0,190)||'Browse other ideas for Ashford.')}">
<meta property="og:image" content="${escape(url.origin)}${row?.image||'/discussions/music.jpg'}">
<meta name="twitter:card" content="summary_large_image">`
  return new Response(page.replace(/<title>.*?<\/title>/,()=>meta),{
    status:row?200:404,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}
  })
}
export default async function handler(req){
  return discussion(req,getStore({name:storeName,consistency:'strong'}))
}
