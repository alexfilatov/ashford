import {edits} from './netlify/functions/map-edits.mjs'
import {handle as improve} from './netlify/functions/improve.mjs'
import {broadcast} from './netlify/functions/broadcast.mjs'
import {discussion} from './netlify/functions/discussion.mjs'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {memory} from './tests/store.js'
import {handle} from './netlify/functions/ideas.mjs'
import {handle as skins} from './netlify/functions/skins.mjs'
// For the local preview only. The live password is set in Netlify.
process.env.ADMIN_PASSWORD||='local-preview-only'
const store=memory()
createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost:8123')
    const run=url.pathname.startsWith('/discussion/')?discussion:{'/.netlify/functions/map-edits':edits,'/.netlify/functions/improve':improve,'/.netlify/functions/broadcast':broadcast,'/.netlify/functions/ideas':handle,'/.netlify/functions/skins':skins}[url.pathname]
    if(run){
      const body=[]
      for await(const chunk of req)body.push(chunk)
      const response=await run(new Request(url,{headers:req.headers,method:req.method,body:body.length?Buffer.concat(body):undefined}),store)
      res.writeHead(response.status,Object.fromEntries(response.headers))
      return res.end(Buffer.from(await response.arrayBuffer()))
    }
    const file=url.pathname==='/'?'/index.html':url.pathname
    const type={webp:'image/webp',png:'image/png',jpg:'image/jpeg',json:'application/json',js:'text/javascript',css:'text/css',html:'text/html',glb:'model/gltf-binary',glbz:'application/octet-stream'}[file.split('.').pop()]
    if(!type)throw Error()
    res.setHeader('Content-Type',type)
    res.end(await readFile('public'+file))
  }catch{res.writeHead(404);res.end()}
}).listen(Number(process.env.PORT||8123),'127.0.0.1',()=>console.log('Local preview http://127.0.0.1:8123 • in-memory ideas'))
