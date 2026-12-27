import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {memory} from './tests/store.js'
import {handle} from './netlify/functions/ideas.mjs'
const store=memory()
createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost:8123')
    if(url.pathname==='/.netlify/functions/ideas'){
      const body=[]
      for await(const chunk of req)body.push(chunk)
      const response=await handle(new Request(url,{headers:req.headers,method:req.method,body:body.length?Buffer.concat(body):undefined}),store)
      res.writeHead(response.status,Object.fromEntries(response.headers))
      return res.end(await response.text())
    }
    const file=url.pathname==='/'?'/index.html':url.pathname
    const type={jpg:'image/jpeg',json:'application/json',js:'text/javascript',css:'text/css',html:'text/html',glb:'model/gltf-binary'}[file.split('.').pop()]
    if(!type)throw Error()
    res.setHeader('Content-Type',type)
    res.end(await readFile('public'+file))
  }catch{res.writeHead(404);res.end()}
}).listen(8123,'127.0.0.1',()=>console.log('Local preview http://127.0.0.1:8123 • in-memory ideas'))
