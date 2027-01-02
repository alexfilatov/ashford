import {mobilePhotos,mobileImage} from './mobile.js'
import * as T from 'three'

// Netlify normally sends a gzip file. Some proxies already decode it.
export async function modelBytes(buffer){
  let bytes=new Uint8Array(buffer)
  if(bytes[0]===31&&bytes[1]===139){
    try{
      const stream=new Response(bytes).body.pipeThrough(new DecompressionStream('gzip'))
      buffer=await new Response(stream).arrayBuffer()
    }catch(error){
      // Older browsers and embedded web views may lack streaming gzip.
      const {gunzipSync}=await import('./vendor/examples/jsm/libs/fflate.module.js')
      bytes=gunzipSync(bytes)
      buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
    }
  }
  const header=new DataView(buffer)
  if(buffer.byteLength<12||header.getUint32(0,true)!==0x46546c67||
     header.getUint32(4,true)!==2||header.getUint32(8,true)!==buffer.byteLength)
    throw Error('Incomplete or invalid High Street model')
  return buffer
}

export async function download(url,decode,retryUrl=url){
  for(let attempt=0;attempt<2;attempt++){
    const controller=new AbortController()
    const timer=setTimeout(()=>controller.abort(),attempt?60000:30000)
    try{
      const response=await fetch(attempt?retryUrl:url,{signal:controller.signal,cache:attempt?'reload':'default'})
      if(!response.ok)throw Error((attempt?retryUrl:url)+' returned '+response.status)
      return await decode(response)
    }catch(error){
      if(attempt)throw error
      console.warn('Retrying '+url,error)
    }finally{
      clearTimeout(timer)
    }
  }
}

// GLTFLoader normally waits for every JPEG before returning any geometry.
// Share a neutral pixel until each wall is ready. Material clones keep the
// same texture, so later image updates reach the trim and the main wall.
export function streamFronts(manager,redraw){
  const blank=document.createElement('canvas')
  blank.width=blank.height=1
  const ctx=blank.getContext('2d')
  ctx.fillStyle='#aba29a'
  ctx.fillRect(0,0,1,1)
  const images=new T.ImageLoader(manager)
  manager.addHandler(/^(street|photos)\//,{
    load(url,ready){
      const texture=new T.Texture(blank)
      texture.needsUpdate=true
      ready(texture)
      function update(image){
        // WebGL allocates immutable storage for the first upload.
        texture.dispose()
        texture.image=image
        texture.needsUpdate=true
        redraw()
      }
      function start(done){
        const show=image=>{done();update(image)}
        images.load(mobilePhotos?mobileImage(url):url,show,undefined,()=>{
          images.load(url,show,undefined,()=>{done();console.warn('Missing frontage',url)})
        })
      }
      if(mobilePhotos)mobilePhotos.defer(texture,start)
      else start(()=>{})
    }
  })
}
