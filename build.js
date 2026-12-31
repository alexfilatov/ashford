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
