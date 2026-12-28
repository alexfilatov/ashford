import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'

test('every surveyed panorama is used by a textured building mesh',()=>{
  const rows=JSON.parse(readFileSync('survey/frontages.json'))
  assert.deepEqual(new Set(rows.map(row=>row[1])),new Set(Array.from({length:53},(_,i)=>i+1)))
  const expected=rows.map(([edge,k])=>'street-'+String(k).padStart(2,'0')+'-'+edge.replace('.','-')+'.jpg')
  assert.deepEqual(readdirSync('public/street').filter(f=>f.endsWith('.jpg')).sort(),expected.sort())

  const glb=gunzipSync(readFileSync('public/ashford.glbz'))
  const doc=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)))
  const mapped=[]
  for(const mesh of doc.meshes)for(const primitive of mesh.primitives){
    const texture=doc.materials[primitive.material].pbrMetallicRoughness.baseColorTexture
    if(!texture)continue
    const uri=doc.images[doc.textures[texture.index].source].uri
    if(!uri?.startsWith('street/'))continue
    assert.ok(doc.accessors[primitive.attributes.TEXCOORD_0].count>0)
    mapped.push(uri.slice('street/'.length))
  }
  assert.deepEqual(mapped.sort(),expected)
})

test('25 and 27 High Street share a wall in the walking map',()=>{
  const {core}=JSON.parse(readFileSync('public/tiles/district.json'))
  const buildings=JSON.parse(readFileSync('survey/features.json')).buildings.filter(([id])=>id!=='1138024704')
  const ring=id=>core[buildings.findIndex(([osm])=>osm===id)]
  const a=ring('444769366'), b=ring('444769365')
  assert.deepEqual(a[1],b[4])
  assert.deepEqual(a[0],b[5])
  assert.deepEqual(b[3],ring('444769364')[1])
})

test('central trees and street furniture have walking boundaries',()=>{
  const glb=gunzipSync(readFileSync('public/ashford.glbz'))
  const doc=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)))
  const {trees,benches,bollards,fountain}=doc.scenes[0].extras
  assert.equal(trees.length,JSON.parse(readFileSync('survey/features.json')).trees.length)
  assert.equal(benches.length,20)
  const bandstand=benches.filter(([x,z])=>Math.hypot(x+85.25,z+17.96)<6)
  assert.equal(bandstand.length,2)
  assert.ok(bandstand.every(([,z,a])=>z< -21.5 && Math.cos(a)<-.95),'Seats should face Tesco on the north side')
  assert.equal(bollards.length,7)
  const [cx,cz]=fountain
  assert.equal(benches.filter(([x,z])=>Math.hypot(x-cx,z-cz)<7).length,7)
  for(const [x,z,a] of benches){
    for(const [u,v] of trees){
      const t=Math.max(-.94,Math.min(.94,(u-x)*Math.cos(a)+(v-z)*Math.sin(a)))
      assert.ok(Math.hypot(x+t*Math.cos(a)-u,z+t*Math.sin(a)-v)>.6)
    }
  }
})
