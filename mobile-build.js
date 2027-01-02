import sharp from 'sharp'
import {mkdir,readdir,writeFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {folders,mobileImage} from './public/mobile.js'

// Repack only the two embedded JPEGs. Preserve every vertex, index, UV
// and accessor, including data between the two images and after them.
export async function mobileModel(source){
  const start=20+source.readUInt32LE(12)
  const doc=JSON.parse(source.subarray(20,start))
  const binary=source.subarray(start+8)
  let cursor=0,delta=0
  const chunks=[]
  const photos=new Set(doc.images.filter(i=>i.bufferView!=null).map(i=>doc.bufferViews[i.bufferView]))
  for(const view of [...doc.bufferViews].sort((a,b)=>a.byteOffset-b.byteOffset)){
    const offset=view.byteOffset
    view.byteOffset+=delta
    if(!photos.has(view))continue
    const end=offset+view.byteLength
    const jpg=await sharp(binary.subarray(offset,end)).resize({width:2048,height:2048,fit:'inside',withoutEnlargement:true}).jpeg({quality:82}).toBuffer()
    const diff=jpg.length-view.byteLength,pad=(4-diff%4)%4
    chunks.push(binary.subarray(cursor,offset),jpg,Buffer.alloc(pad))
    delta+=diff+pad
    cursor=end
    view.byteLength=jpg.length
  }
  chunks.push(binary.subarray(cursor))
  doc.buffers[0].byteLength+=delta
  const json=Buffer.from(JSON.stringify(doc))
  const header=Buffer.from(source.subarray(0,20)),bin=Buffer.from(source.subarray(start,start+8))
  const size=json.length+(4-json.length%4)%4
  header.writeUInt32LE(size,12)
  bin.writeUInt32LE(binary.length+delta,0)
  header.writeUInt32LE(28+size+binary.length+delta,8)
  return Buffer.concat([header,json,Buffer.alloc(size-json.length,32),bin,...chunks])
}

export async function mobileAssets(source){
  const root='public/vendor/mobile'
  await mkdir(root,{recursive:true})
  await writeFile(root+'/ashford.glbz',gzipSync(await mobileModel(source),{level:9}))
  for(const file of ['grain','surfaces','promenade'])
    await sharp('public/'+file+'.png').resize(file==='grain'?480:2000).png().toFile(root+'/'+file+'.png')
  for(const folder of folders){
    await mkdir(root+'/'+folder,{recursive:true})
    const files=(await readdir('public/'+folder)).filter(file=>file.endsWith('.jpg'))
    for(let i=0;i<files.length;i+=4)await Promise.all(files.slice(i,i+4).map(async file=>{
      const path='/'+folder+'/'+file
      const image=sharp('public'+path)
      const {width,height}=await image.metadata()
      // Panoramas and atlases contain multiple independent shopfronts.
      const side=['upper','frontages'].includes(folder)||width>height*2.5?1536:768
      await image.resize({width:side,height:side,fit:'inside',withoutEnlargement:true})
        .webp({quality:78,effort:2}).toFile('public'+mobileImage(path))
    }))
  }
}
