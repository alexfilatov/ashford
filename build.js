import {mkdirSync,copyFileSync} from 'node:fs'
for(const path of ['build/three.module.js','build/three.core.js','examples/jsm/libs/fflate.module.js','examples/jsm/loaders/GLTFLoader.js','examples/jsm/utils/BufferGeometryUtils.js','LICENSE']){
  const dest='public/vendor/'+path
  mkdirSync(dest.slice(0,dest.lastIndexOf('/')),{recursive:true})
  copyFileSync('node_modules/three/'+path,dest)
}

// Netlify exposes CONTEXT during builds. Bundle the matching store name.
import {writeFileSync} from 'node:fs'
const name=process.env.CONTEXT==='production'?'ashford-ideas':'ashford-preview'
writeFileSync('store-name.js', "export const storeName = '"+name+"'\n")

// Keep local edits live. On Netlify one self-contained module avoids mixed
// versions and failed imports across the viewer's many static dependencies.
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
if(process.env.CONTEXT){
  await build({entryPoints:['public/app.js'],bundle:true,format:'esm',target:'es2020',
    minifySyntax:true,minifyWhitespace:true,outfile:'public/vendor/viewer.js'})
}else writeFileSync('public/vendor/viewer.js',"import '../app.js'\n")
// An independent URL and encoding for clients that can't load the gzip file.
import {mobileAssets} from './mobile-build.js'
const model=gunzipSync(readFileSync('public/ashford.glbz'))
writeFileSync('public/vendor/ashford.glb',model)
await mobileAssets(model)
