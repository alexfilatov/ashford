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
  const buildings=JSON.parse(readFileSync('survey/features.json')).buildings.filter(([id])=>!['1138024704','1153855997'].includes(id))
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

import {shopReview} from '../public/shop-review.js'
import {venues} from '../public/venues.js'

test('both complete street surveys have unique wall textures and valid spans',()=>{
  const walls=JSON.parse(readFileSync('public/side-streets/walls.json'))
  const cameras=new Set(),seen=new Set()
  for(const [id,[camera,x,z,X,Z,h,base]] of Object.entries(walls)){
    cameras.add(camera)
    assert.ok(Math.hypot(X-x,Z-z)>1&&h>base, id)
    const key=[x,z,X,Z].join(',')
    assert.ok(!seen.has(key),key)
    seen.add(key)
    const jpeg=readFileSync('public/side-streets/'+id+'.jpg')
    assert.equal(jpeg.readUInt16BE(0),0xffd8)
  }
  for(let k=91;k<=161;k++)assert.ok(cameras.has(k),'Missing survey camera '+k)
  assert.equal(seen.size,readdirSync('public/side-streets').filter(f=>f.endsWith('.jpg')).length)
})

test('review preserves the listed pair and maps six shopfront studies',()=>{
  assert.deepEqual(Object.keys(shopReview).sort(),Object.keys(venues).sort())
  assert.equal(shopReview['Photostreet-43-444769365-3'][0],'arches')
  assert.equal(shopReview['Photostreet-44-444769366-1'][0],'split')
  assert.equal(shopReview['Photostreet-42-444769363-1'][0],'return')
  const studies=Object.values(shopReview).filter(([kind])=>kind==='study')
  assert.equal(studies.length,6)
  const html=readFileSync('public/shopfronts.html','utf8')
  for(const [,name,l,r,top,quad] of studies){
    assert.ok(r>l&&top>0&&top<1&&quad.length===8&&quad.every(v=>v>=0&&v<=1))
    for(const suffix of ['.jpg','-proposal.jpg']){
      const file='/comparisons/'+name+suffix
      assert.ok(html.includes(file))
      assert.equal(readFileSync('public'+file).readUInt16BE(0),0xffd8)
    }
  }
})

import {destinations} from '../public/destinations.js'
import {lateOpening} from '../public/late-opening.js'
import {actions} from '../public/vision.js'

test('proposed opening times and grouped destinations have matching routes',()=>{
  const names=new Set(Object.values(venues).map(([title])=>title))
  for(const [title,[hour,position]] of Object.entries(lateOpening)){
    assert.ok(names.has(title),title)
    assert.ok([20,22].includes(hour)&&position>0&&position<1)
  }
  assert.equal(new Set(destinations.map(d=>d.label)).size,4)
  for(const {view} of destinations){
    assert.equal(view.length,4)
    assert.ok(view.every(Number.isFinite))
  }
  for(const id of ['late-opening','service-groups'])assert.ok(actions.some(a=>a.id===id))
})

import {photos} from '../public/frontage-photos.js'

test('future photographs cover reviewed shopfronts and join across shared panels',()=>{
  const sides=JSON.parse(readFileSync('public/side-streets/walls.json'))
  const tiles=new Map()
  for(const [name,[sheet,cell,top,l=0,r=1]] of Object.entries(photos)){
    assert.ok(name.startsWith('side')?sides[name.slice(4)]:venues[name],name)
    assert.ok(Number.isInteger(cell)&&cell>=0&&cell<([12,14,15,16,17,18].includes(sheet)?1:sheet===10||sheet===11?4:12),name)
    assert.ok(top>=0&&top<1&&l>=0&&r<=1&&l<r,name)
    const key=sheet+'-'+cell
    if(!tiles.has(key))tiles.set(key,[])
    tiles.get(key).push([l,r])
  }
  for(const [key,ranges] of tiles){
    if(ranges.length===1)continue
    ranges.sort((a,b)=>a[0]-b[0])
    let edge=0
    for(const [l,r] of ranges){assert.equal(l,edge,key);edge=r}
    assert.equal(edge,1,key)
  }
  for(const [name,[title]] of Object.entries(venues)){
    const mode=shopReview[name][0]
    if(title||mode==='photo')assert.ok(photos[name]||mode==='study',name)
  }
  for(const sheet of new Set(Object.values(photos).map(a=>a[0]))){
    assert.equal(readFileSync('public/frontages/'+sheet+'.jpg').readUInt16BE(0),0xffd8)
  }
})

import * as T from 'three'
import {frontage} from '../public/conservation.js'
import {upperFloors} from '../public/upper-floors.js'
import {sharedWall,alignShopPhotos} from '../public/high-street-bays.js'

test('future panels face the street and stay within the image',t=>{
  t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture())
  for(const name of new Set([...Object.keys(venues),...Object.keys(photos)])){
    const group=new T.Group()
    frontage(group,name,8,10,()=>{})
    const study=shopReview[name]?.[0]==='study'
    assert.equal(group.children.length,name===sharedWall?3:Number(study)+Number(!!photos[name])+Number(!!upperFloors[name]),name)
    if(shopReview[name]?.[1]==='health'){
      const texture=shopReview[name][6]
      assert.equal(readFileSync('public'+texture).readUInt16BE(0),0xffd8)
      assert.deepEqual([...group.children[0].geometry.attributes.uv.array],[0,1,1,1,0,0,1,0])
    }
    for(const mesh of group.children){
      const {uv,position}=mesh.geometry.attributes
      assert.ok(uv.array.every(f=>f>=0&&f<=1),name)
      assert.ok(position.array.every(Number.isFinite),name)
      assert.ok(uv.getX(0)<uv.getX(1)&&uv.getY(0)>uv.getY(2),name)
      mesh.geometry.computeBoundingBox()
      const bounds=mesh.geometry.boundingBox
      if(mesh.userData.action!=='whole-front')assert.ok(Math.abs(bounds.min.y+mesh.position.y)<1e-5,name)
      assert.ok(bounds.max.y+mesh.position.y<=10+1e-5,name)
    }
  }
})

test('Brit Vape and Starbucks meet inside one wall without moving the OSM corner',t=>{
  t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture())
  const group=new T.Group()
  frontage(group,sharedWall,16,10,()=>{})
  const [upper,brit,coffee]=group.children.map(mesh=>new T.Box3().setFromObject(mesh))
  assert.equal(brit.min.x,-8)
  assert.equal(coffee.max.x,8)
  assert.equal(brit.max.x,coffee.min.x)
  assert.ok(Math.abs(brit.max.y-upper.min.y)<1e-5)
  assert.equal(readFileSync('public/frontages/89-91-upper.jpg').readUInt16BE(0),0xffd8)
  const town=new T.Group()
  for(const [i,id] of [18,15,14].entries()){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute([(i+1)*7,0,i+1,i*7,0,i],3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute([.998,1,.002,1],2))
    const wall=new T.Mesh(geometry)
    wall.name='Photostreet-'+id+'-849785171-1'
    town.add(wall)
  }
  alignShopPhotos(town)
  const [a,b,c]=town.children.map(m=>m.geometry.boundingBox)
  assert.equal(a.min.x,0)
  assert.equal(c.max.x,21)
  assert.ok(a.max.equals(b.min)&&b.max.equals(c.min))
})

import {repairShares} from '../public/restoration.js'
test('repair estimate balances across units with and without the proposed grant',()=>{
  assert.deepEqual(repairShares(18000,3,true),{grant:9000,each:1000,owner:6000})
  assert.deepEqual(repairShares(18000,3,false),{grant:0,each:2000,owner:12000})
  const {grant,owner,each}=repairShares(42001,7,true)
  assert.equal(grant,10000)
  assert.equal(owner+grant+7*each,42001)
})

test('every reviewed High Street wall has a complete elevation or a fitted upper floor',t=>{
  t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture())
  for(const name of Object.keys(venues)){
    if(name===sharedWall||photos[name]?.[2]===0)continue
    assert.ok(upperFloors[name],name)
    const [sheet,cell]=upperFloors[name]
    assert.ok(cell>=0&&cell<(sheet==='returns'?9:12),name)
    const group=new T.Group()
    frontage(group,name,8,10,()=>{})
    const upper=group.children.find(m=>m.userData.action==='whole-front')
    const bounds=new T.Box3().setFromObject(upper)
    assert.ok(Math.abs(bounds.max.y-10)<1e-5,name)
    for(const mesh of group.children.filter(m=>m!==upper)){
      const lower=new T.Box3().setFromObject(mesh)
      assert.ok(Math.abs(bounds.min.y-lower.max.y)<.02,name)
    }
  }
  for(const id of new Set(Object.values(upperFloors).map(([sheet])=>sheet))){
    assert.equal(readFileSync('public/upper/'+id+'.jpg').readUInt16BE(0),0xffd8)
  }
})

test('County Square keeps its glazed atrium from pavement to roof',t=>{
  t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture())
  const wall='Photostreet-11-r13378414-19'
  const group=new T.Group()
  frontage(group,wall,12.6,9.1,()=>{})
  assert.equal(group.children.length,1)
  const [mesh]=group.children
  assert.deepEqual([...mesh.geometry.attributes.uv.array],[0,1,1,1,0,0,1,0])
  const bounds=new T.Box3().setFromObject(mesh)
  assert.ok(Math.abs(bounds.max.y-9.1)<1e-5)
  assert.ok(Math.abs(bounds.max.x-bounds.min.x-12.6)<1e-5)
})

test('former Odeon spans both surveys with one continuous theatre elevation',t=>{
  t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture())
  const halves=[40,39].map(id=>{
    const wall='Photostreet-'+id+'-356000205-3'
    const group=new T.Group()
    frontage(group,wall,8.26,9.4,()=>{})
    assert.equal(group.children.length,1)
    const [mesh]=group.children
    assert.equal(mesh.userData.action,'odeon')
    return mesh
  })
  assert.equal(halves[0].material,halves[1].material)
  assert.deepEqual([...halves[0].geometry.attributes.uv.array],[0,1,.5,1,0,0,.5,0])
  assert.deepEqual([...halves[1].geometry.attributes.uv.array],[.5,1,1,1,.5,0,1,0])
})

test('Valerie’s has its own conservation and courtyard access proposal',t=>{
  t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture())
  const group=new T.Group()
  frontage(group,'Photostreet-43-444769365-3',10.5,7.8,()=>{})
  assert.equal(group.children.length,1)
  assert.equal(group.children[0].userData.action,'valeries')
  for(const id of ['valeries','odeon'])assert.ok(actions.find(action=>action.id===id)?.where)
})

import {planting} from '../public/planting.js'
import {shopPlants} from '../public/shop-plants.js'

test('planting follows surveyed wall orientation and leaves key entrances clear',()=>{
  const root=new T.Group(),obstacles=[]
  for(const [name,[type,...positions]] of Object.entries(planting)){
    assert.ok(venues[name],name)
    assert.ok(['olive','bay','green','herb','rose','lavender'].includes(type))
    assert.ok(positions.every(u=>u>0&&u<1))
    const wall=new T.Group()
    wall.name='Future-'+name
    wall.userData.width=10
    wall.rotation.y=Math.PI/2
    root.add(wall)
  }
  shopPlants({root,ground:()=>0,obstacles,base:()=>{},put:()=>{}})
  assert.equal(obstacles.length,Object.values(planting).reduce((n,row)=>n+row.length-1,0))
  assert.ok(obstacles.every(([x,z,r])=>x>r&&x<.7&&Math.abs(z)<5))
  for(const [wall,left,right] of [
    ['43-444769365-3',.49,.68], // Valerie’s courtyard
    ['15-849785171-1',.35,.65], // Holland & Barrett
    ['40-356000205-3',.5,1],['39-356000205-3',0,.5] // theatre entrance
  ]){
    assert.ok(planting['Photostreet-'+wall].slice(1).every(u=>u<left||u>right))
  }
})

import {course,from,length,middle} from '../public/floor.js'
import {dogs,walkers,bowls,bins,posts,dogFriendly} from '../public/dogs.js'

const inside=(x,z,ring)=>{
  let hit=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[c,d]=ring[j]
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit
  }
  return hit
}

test('the floor follows the middle of the street without jumps',()=>{
  const data=course(),{core}=JSON.parse(readFileSync('public/tiles/district.json'))
  assert.equal(data.length,length*4)
  assert.ok(data.every(Number.isFinite))
  for(let i=1;i<length;i++){
    const step=data[i*4+2]-data[i*4-2]
    assert.ok(step>=1&&step<1.2,'Distance at '+(from+i))
    assert.ok(Math.abs(data[i*4+1]-data[i*4-3])<.06,'Bend at '+(from+i))
  }
  for(const [x,z,half] of middle)if(x>-170)for(const s of [-1,1]){
    assert.ok(!core.some(ring=>inside(x,z+s*half,ring)),'Middle band enters a building at '+x)
  }
})

test('dogs and their fittings stand clear of buildings and the walking route',()=>{
  const {core}=JSON.parse(readFileSync('public/tiles/district.json')),data=course(),obstacles=[]
  for(const [x,z] of [...dogs,...walkers,...bowls,...bins,...posts]){
    assert.ok(!core.some(ring=>inside(x,z,ring)),x+', '+z)
  }
  for(const [x,z] of [...walkers,...bowls,...bins,...posts]){
    const i=Math.round(x-from)*4
    assert.ok(Math.abs(z-data[i])>data[i+3]-.5,'In the walking route: '+x+', '+z)
  }
  dogFriendly({ground:()=>0,base:()=>{},put:(shape,col,...n)=>assert.ok(col&&n.slice(0,6).every(Number.isFinite)),obstacles})
  assert.equal(obstacles.length,dogs.length+2*walkers.length+bowls.length+bins.length+posts.length)
  for(const id of ['one-floor','dog-friendly'])assert.ok(actions.find(a=>a.id===id)?.where)
})

import {surveyedRow} from '../public/row83.js'
test('the May survey replaces both Kokoro elevations and keeps the shared dormers in both views',t=>{
  const town=new T.Group()
  const urls=new Set()
  t.mock.method(T.TextureLoader.prototype,'load',url=>{
    urls.add(url)
    return new T.Texture()
  })
  for(const [name,x] of [['Photostreet-18-849785171-1',0],['Photostreet-14-849785171-1',14],['Roofs',0]]){
    const m=new T.Mesh(new T.PlaneGeometry(7,6).translate(x,0,0))
    m.name=name
    town.add(m)
  }
  const today=surveyedRow(town,()=>{})
  const row=today.parent
  assert.equal(urls.size,4)
  for(const url of urls)assert.equal(readFileSync('public'+url).readUInt16BE(0),0xffd8)
  assert.ok(today.children.some(c=>c.isGroup&&c.children.length>=4))
  today.visible=false
  assert.equal(row.children.filter(c=>c.visible&&c.name.startsWith('Dormer')).length,3)
})

import {northFronts} from '../public/row98.js'
test('98–104 High Street shares two images across four shopfronts and five dormers',t=>{
  const town=new T.Group(),urls=[]
  t.mock.method(T.TextureLoader.prototype,'load',url=>{
    urls.push(url)
    return new T.Texture()
  })
  for(const id of ['05-1348962188-3','05-1348962189-0','07-1348962190-0','08-1348962191-0']){
    const wall=new T.Mesh(new T.PlaneGeometry(6,7))
    wall.name='Photostreet-'+id
    town.add(wall)
  }
  const today=northFronts(town,()=>{})
  assert.equal(today.children.length,4)
  assert.equal(urls.length,2)
  for(const url of urls)assert.equal(readFileSync('public'+url).readUInt16BE(0),0xffd8)
  assert.equal(town.children.filter(c=>c.isGroup&&c!==today).length,5)
  for(const shop of today.children){
    const geometry=shop.children[1].geometry
    geometry.computeBoundingBox()
    assert.ok(geometry.boundingBox.max.z>.2)
  }
})

import {lowerStreet,bays21,bays25} from '../public/row21.js'
test('lower High Street shares photos across bays and keeps the crest in both versions',t=>{
  const town=new T.Group(),urls=[]
  t.mock.method(T.TextureLoader.prototype,'load',url=>{
    urls.push(url)
    return new T.Texture()
  })
  for(const name of [bays21,bays25,'Photostreet-42-1496414462-1','Photostreet-41-1496414462-1','Roofs']){
    const wall=new T.Mesh(new T.PlaneGeometry(10,8))
    wall.name=name
    town.add(wall)
  }
  const today=lowerStreet(town,()=>{})
  assert.equal(today.children.length,3)
  assert.equal(urls.length,5)
  for(const url of urls)assert.equal(readFileSync('public'+url).readUInt16BE(0),0xffd8)
  today.traverse(o=>{
    if(!o.geometry)return
    assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
  })
  today.visible=false
  const crest=town.getObjectByName('ValeriesPediment')
  assert.equal(crest.parent,town)
  assert.equal(crest.visible,true)
  assert.equal(crest.children.at(-1).material,today.getObjectByName('Survey-'+bays25).children[0].material)
})

import {marketRow} from '../public/row46.js'
test('46–52 has three dormers, shares survey and repaired photos and stops before the next unit',t=>{
  const town=new T.Group(),urls=[]
  t.mock.method(T.TextureLoader.prototype,'load',url=>{
    urls.push(url)
    return new T.Texture()
  })
  const ids=['36-399511381-3','37-399511389-0','37-399511379-0','38-399511377-0']
  for(const id of ids){
    const wall=new T.Mesh(new T.PlaneGeometry(10,8))
    wall.name='Photostreet-'+id
    town.add(wall)
  }
  const roof=new T.Mesh()
  roof.name='Roofs'
  town.add(roof)
  const today=marketRow(town,()=>{})
  assert.equal(today.children.length,4)
  assert.equal(urls.length,4)
  assert.ok(urls.includes('/repairs/market.jpg'))
  for(const url of urls)assert.equal(readFileSync('public'+url).readUInt16BE(0),0xffd8)
  for(const wall of today.children.slice(0,3)){
    const windows=wall.children.filter(m=>m.material.map&&m.geometry.attributes.position.getZ(0)<0)
    assert.equal(windows.length,1)
  }
  for(const mesh of today.children[3].children){
    mesh.geometry.computeBoundingBox()
    mesh.updateMatrix()
    assert.ok(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrix).max.x<6.901)
  }
})

import {churchRow} from '../public/church-row.js'
test('High Street and Middle Row survey loads each local photo once and stays in Today',t=>{
  const town=new T.Group(),urls=[]
  t.mock.method(T.TextureLoader.prototype,'load',url=>{
    urls.push(url)
    return new T.Texture()
  })
  const data=gunzipSync(readFileSync('public/ashford.glbz'))
  const doc=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)))
  for(const {name} of doc.nodes){
    if(!name?.startsWith('Photo')&&!['Walls','Roofs'].includes(name))continue
    const wall=new T.Mesh(new T.PlaneGeometry(10,8))
    wall.name=name
    town.add(wall)
  }
  const today=churchRow(town,()=>{})
  assert.equal(new Set(urls).size,urls.length)
  for(const folder of ['parade','church-row']){
    const assets=readdirSync('public/'+folder).filter(f=>f.endsWith('.jpg'))
    assert.deepEqual(urls.filter(u=>u.startsWith('/'+folder+'/')).sort(),assets.map(f=>'/'+folder+'/'+f).sort())
  }
  for(const url of urls)assert.equal(readFileSync('public'+url).readUInt16BE(0),0xffd8)
  assert.ok(today.getObjectByName('57–65 High Street'))
  assert.ok(today.getObjectByName('10–12 Middle Row'))
  today.traverse(o=>{
    if(!o.geometry)return
    const {position,uv}=o.geometry.attributes
    assert.ok(position.array.every(Number.isFinite))
    if(o.material.map)assert.ok(uv.array.every(v=>v>=0&&v<=1))
  })
  today.visible=false
  assert.equal(town.children.filter(o=>o.isGroup&&o.visible).length,0)
})

import {highStreet89} from '../public/row89.js'
import {coffeeStart} from '../public/high-street-bays.js'

test('Today keeps the two Starbucks bays clear of Brit Vape and the separate entrance',t=>{
  const town=new T.Group()
  const wall=new T.Mesh(new T.PlaneGeometry(16,10))
  wall.name=sharedWall
  town.add(wall)
  t.mock.method(T.TextureLoader.prototype,'load',url=>{
    const map=new T.Texture()
    map.name=url
    return map
  })
  const today=highStreet89(town,()=>{})
  const signs=[],bays=[]
  today.traverse(o=>{
    if(!o.material?.map)return
    const {position,uv}=o.geometry.attributes
    assert.ok(position.array.every(Number.isFinite))
    assert.ok(uv.array.every(v=>v>=0&&v<=1))
    const src=o.material.map.name
    if(src.startsWith('data:'))signs.push(o.position.x)
    else if(src==='/photos/highst91.jpg')bays.push(...Array.from(position.array).filter((_,i)=>i%3===0))
    else assert.equal(src,'/row83/870001.jpg')
  })
  assert.equal(signs.length,2)
  assert.ok(signs[0]>16*coffeeStart&&signs[0]<16*.646&&signs[1]>16*.765)
  assert.ok(bays.length>0&&bays.every(x=>x>=16*coffeeStart-1e-5&&x<=16))
  assert.ok(bays.every(x=>x<=16*.646+1e-5||x>=16*.765-1e-5))
  today.visible=false
  assert.ok(wall.visible)
})

import {cornerFronts} from '../public/corner-fronts.js'
import {retailFronts} from '../public/retail-fronts.js'
import {streetDetails} from '../public/street-details.js'
import {landmarks} from '../public/landmarks.js'
import {upperDetails} from '../public/upper-details.js'
import {profiles} from '../public/elevation-profiles.js'
import {elevationDepth} from '../public/elevation-depth.js'

// Read the actual exported survey vertices, including downhill walls and
// corners with cropped UV ranges, without a DOM or an image decoder.
function surveyModel(){
  const data=gunzipSync(readFileSync('public/ashford.glbz'))
  const length=data.readUInt32LE(12)
  const doc=JSON.parse(data.subarray(20,20+length))
  const town=new T.Group()
  for(const {name,mesh} of doc.nodes){
    if(!name?.startsWith('Photo')&&!['Roofs','Walls'].includes(name))continue
    const geometry=new T.BufferGeometry()
    if(name.startsWith('Photo')){
      const attrs=doc.meshes[mesh].primitives[0].attributes
      for(const [key,index,size] of [['position',attrs.POSITION,3],['uv',attrs.TEXCOORD_0,2]]){
        const a=doc.accessors[index],v=doc.bufferViews[a.bufferView]
        const offset=28+length+(v.byteOffset||0)+(a.byteOffset||0)
        geometry.setAttribute(key,new T.Float32BufferAttribute(new Float32Array(data.buffer,data.byteOffset+offset,a.count*size),size))
      }
    }
    const obj=new T.Mesh(geometry,new T.MeshBasicMaterial())
    obj.name=name
    town.add(obj)
  }
  return town
}

test('all High Street panels have a Today treatment and switching leaves future anchors untouched',t=>{
  const town=surveyModel(),urls=new Set()
  t.mock.method(T.TextureLoader.prototype,'load',url=>{
    if(!url.startsWith('data:'))urls.add(url)
    return new T.Texture()
  })
  alignShopPhotos(town)
  const walls=town.children.filter(m=>m.name.startsWith('Photostreet-'))
  assert.equal(walls.length,97)
  const before=walls.map(m=>m.geometry)
  const rows=[surveyedRow,highStreet89,northFronts,lowerStreet,marketRow,churchRow,cornerFronts,upperDetails,landmarks,retailFronts,streetDetails].map(build=>build(town,()=>{}))
  const update=elevationDepth(town,rows)
  update(true)
  const joined=new Set([sharedWall,'Photostreet-41-1496414462-1','Photostreet-42-1496414462-1',
    ...[14,15,18].map(id=>'Photostreet-'+id+'-849785171-1')])
  for(const [i,wall] of walls.entries()){
    const id=wall.name.slice(12)
    if(joined.has(wall.name))continue
    assert.ok(profiles[id],id)
    const group=town.getObjectByName('Survey-'+id)||town.getObjectByName('Survey-'+wall.name)
    assert.ok(wall.geometry!==before[i]||group?.children.some(m=>m.geometry?.attributes.color),id)
  }
  for(const [id,features] of Object.entries(profiles)){
    for(const [,l,r,t,b] of features)assert.ok(0<=l&&l<r&&r<=100&&0<=t&&t<b&&b<=100,id)
  }
  for(const url of urls)assert.ok(readFileSync('public'+url).length>0,url)
  for(const id of [1,2,4,6])assert.ok(urls.has('/corners/'+id+'.jpg'))
  let vertices=0
  town.traverse(o=>{
    const attrs=o.geometry?.attributes
    if(!attrs?.position)return
    if(o.material.vertexColors)assert.equal(attrs.color?.count,attrs.position.count,o.parent.name)
    for(const attr of Object.values(attrs))assert.ok(attr.array.every(Number.isFinite),o.name||o.parent.name)
    if(attrs.color)vertices+=attrs.position.count
  })
  assert.ok(vertices>10000&&vertices<350000,'detailed vertex count '+vertices)
  const today=walls.map(m=>m.geometry)
  update(false)
  for(const [i,m] of walls.entries())assert.equal(m.geometry,before[i],m.name)
  update(true)
  for(const [i,m] of walls.entries())assert.equal(m.geometry,today[i],m.name)
})

test('landmark details span both Odeon panels and keep the atrium on Nationwide’s wall',()=>{
  const town=surveyModel()
  const row=landmarks(town)
  const model=id=>row.getObjectByName('Survey-Photostreet-'+id)
  assert.equal(row.children.length,6)
  const theatre=model('40-356000205-3')
  const canopy=theatre.children.find(mesh=>mesh.isInstancedMesh)
  canopy.computeBoundingBox()
  assert.ok(Math.abs(canopy.boundingBox.max.x-16.52)<.02)
  assert.ok(canopy.boundingBox.max.z>1.4)
  const portal=model('11-r13378414-19')
  const glass=model('44-546433834-0')
  assert.ok(portal.children.some(mesh=>mesh.isInstancedMesh&&mesh.count>30))
  assert.equal(glass.children.filter(mesh=>!mesh.isInstancedMesh).length,3)
  for(const group of row.children)for(const mesh of group.children){
    if(mesh.isInstancedMesh)assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
    else assert.ok(mesh.geometry.attributes.uv.array.every(n=>n>=0&&n<=1))
  }
})

test('Boots uses a single canopy level and only the lower Bank Street entrance',t=>{
  const town=surveyModel(),maps=new Map()
  t.mock.method(T.TextureLoader.prototype,'load',url=>{
    const texture=new T.Texture()
    maps.set(url,texture)
    return texture
  })
  const retail=retailFronts(town,()=>{})
  assert.equal(retail.children.length,7)
  const doors=maps.get('/side-streets/4.jpg')
  assert.ok(doors.repeat.y<.5&&doors.offset.y+doors.repeat.y<.56)
  const heights=['34','33'].map(id=>{
    const group=retail.getObjectByName('Survey-Photostreet-'+id+'-380786336-4')
    const mesh=group.children.find(m=>m.isInstancedMesh)
    const m=new T.Matrix4()
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m)
      if(Math.abs(m.elements[14]-.28)<.001)return group.position.y+m.elements[13]
    }
    assert.fail('Missing Boots canopy')
  })
  assert.ok(Math.abs(heights[0]-heights[1])<.01)
})

test('remaining shop details fit the model and have finite texture coordinates',t=>{
  const repairs=[]
  t.mock.method(T.TextureLoader.prototype,'load',url=>{
    if(url.startsWith('/repairs/')){
      repairs.push(url)
      assert.equal(readFileSync('public'+url).readUInt16BE(0),0xffd8)
    }
    return new T.Texture()
  })
  const details=streetDetails(surveyModel(),()=>{})
  assert.deepEqual(repairs.sort(),['barber','cex','kamsons','kaspa','mann','truck'].map(id=>'/repairs/'+id+'.jpg'))
  assert.equal(details.children.length,38)
  for(const front of details.children){
    const bounds=new T.Box3().setFromObject(front).getSize(new T.Vector3())
    assert.ok(bounds.length()>1&&bounds.length()<35,front.name)
    front.traverse(m=>{
      if(m.isInstancedMesh)assert.ok(m.instanceMatrix.array.every(Number.isFinite),front.name)
      const uv=m.geometry?.attributes.uv
      if(uv)assert.ok(uv.array.every(v=>v>=0&&v<=1),front.name)
    })
  }
})

import {buildFrontages,surveyPanels} from '../public/survey-panels.js'
import {sideStreets} from '../public/side-streets.js'

test('photo projection needs no iterator on the crop or dimensions',t=>{
  t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture())
  const size=[400,200],crop=[0,0,200,400,0,200]
  size[Symbol.iterator]=crop[Symbol.iterator]=undefined
  const panel=surveyPanels('/test/',{one:size},()=>{})
  const group=new T.Group()
  const project=()=>panel(group,'one',0,4,0,2,crop).geometry.attributes.uv
  const normal=project()
  assert.equal(normal.getX(normal.count-33),0)
  assert.equal(normal.getX(normal.count-1),1)
  crop[6]=40
  crop[7]=360
  const angled=project()
  assert.ok(Math.abs(angled.getX(angled.count-33)-.1)<1e-6)
  assert.ok(Math.abs(angled.getX(angled.count-1)-.9)<1e-6)
})

test('an invalid survey row leaves the original walls and other overlays usable',t=>{
  const warn=t.mock.method(console,'warn',()=>{})
  const town=new T.Group(),wall=new T.Mesh(),first=new T.Group(),last=new T.Group()
  town.add(wall)
  const panel=surveyPanels('/test/',{one:[400,200]},()=>{})
  for(const crop of [undefined,[],[0,0,0,400,0,200]]){
    const rows=buildFrontages(town,()=>{},[
      t=>{t.add(first);return first},
      function faulty(t){
        const partial=new T.Group()
        t.add(partial,new T.Group())
        panel(partial,'one',0,4,0,2,crop)
      },
      t=>{t.add(last);return last}
    ])
    assert.deepEqual(rows,[first,last])
    assert.deepEqual(town.children,[wall,first,last])
    town.remove(first,last)
  }
  assert.equal(warn.mock.callCount(),3)
  assert.match(warn.mock.calls[0].arguments[1].message,/test\/one/)
})

test('oblique photos allocate more pixels to the near half and keep lintels level',t=>{
  t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture())
  const group=new T.Group()
  group.userData.grade=.05
  const panel=surveyPanels('/',{1:[300,200]},()=>{})
  for(const [crop,mid] of [
    [[0,0,200,300,50,150],2/3],
    [[0,50,150,300,0,200],1/3]
  ]){
    const mesh=panel(group,1,0,8,0,5,crop)
    const {position,uv}=mesh.geometry.attributes
    assert.ok(Math.abs(uv.getX(16)-mid)<1e-6)
    assert.equal(position.getY(0),position.getY(32))
    assert.ok(Math.abs(position.getY(position.count-1)-.4)<1e-6)
    for(let i=0;i<position.count;i++){
      if(position.getY(i)>1.3)assert.equal(position.getY(i),position.getY(i-i%33))
    }
  }
})

test('North Street photos start beyond the Lloyds return and keep windows upright on slopes',async t=>{
  const town=surveyModel()
  const data=JSON.parse(readFileSync('public/side-streets/walls.json'))
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>data}))
  await sideStreets(town,(x,z)=>.01*x+.01*z,()=>{})
  assert.equal(town.getObjectByName('Survey-61-171'),undefined)
  const next=town.getObjectByName('Survey-60-172')
  const width=next.children[0].geometry.parameters.width
  assert.ok(Math.abs(width-6.2)<.03)
  for(const g of town.children.filter(m=>m.isGroup)){
    const geom=g.children[0].geometry
    const {position,uv}=geom.attributes
    assert.ok(uv.array.every(v=>v>=0&&v<=1))
    const n=geom.parameters.widthSegments
    assert.equal(position.getY(0),position.getY(n))
    assert.equal(position.getY(n+1),position.getY(2*n+1))
  }
})

test('Connells and Lloyds share a level fascia with separate bays',t=>{
  t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture())
  const town=surveyModel(),row=churchRow(town,()=>{})
  elevationDepth(town,[row])(true)
  const wall=row.getObjectByName('Survey-Photostreet-26-1496411217-14')
  const upper=wall.children[0].geometry.attributes.position
  for(const half of [0,1]){
    let projection=0
    for(let i=0;i<upper.count;i++)if(Math.floor(upper.getX(i)/6.17)===half)
      projection=Math.max(projection,upper.getZ(i))
    assert.ok(projection>.45)
  }
  const roof=row.getObjectByName('19 and 19A hipped roof')
  assert.ok(roof.geometry.attributes.normal.array.every(Number.isFinite))
})

test('the market row keeps every sample between the fascia and eaves',t=>{
  t.mock.method(T.TextureLoader.prototype,'load',()=>new T.Texture())
  const row=marketRow(surveyModel(),()=>{})
  for(const id of ['36-399511381-3','37-399511389-0','37-399511379-0']){
    const group=row.getObjectByName('Survey-Photostreet-'+id)
    const panel=group.children[0].geometry
    const {position}=panel.attributes
    const stride=panel.parameters.widthSegments+1
    for(let i=stride;i<position.count;i++)assert.ok(position.getY(i)<position.getY(i-stride),id)
  }
})

import {modelBytes,download,streamFronts} from '../public/model-loader.js'

test('a partial High Street download retries and accepts an already decoded model',async t=>{
  const zipped=readFileSync('public/ashford.glbz')
  const glb=await modelBytes(new Uint8Array(zipped).buffer)
  const requests=[]
  t.mock.method(console,'warn',()=>{})
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    requests.push([url,options.cache])
    return new Response(requests.length===1?glb.slice(0,24):glb)
  })
  const result=await download('/ashford.glbz',async r=>modelBytes(await r.arrayBuffer()),'/vendor/ashford.glb')
  assert.deepEqual(requests,[['/ashford.glbz','default'],['/vendor/ashford.glb','reload']])
  assert.deepEqual(Buffer.from(result),gunzipSync(zipped))
})

test('High Street geometry can load while a shop photo is still pending',t=>{
  const manager=new T.LoadingManager()
  let finish,texture,frames=0
  t.mock.method(T.ImageLoader.prototype,'load',(url,done)=>{finish=done})
  const pixel={getContext:()=>({fillRect(){}})}
  globalThis.document={createElement:()=>pixel}
  try{streamFronts(manager,()=>frames++)}finally{delete globalThis.document}
  assert.equal(manager.getHandler('blob:embedded'),null)
  manager.getHandler('street/shop.jpg').load('/street/shop.jpg',value=>{texture=value})
  assert.equal(texture.image,pixel)
  const photo={width:400,height:300}
  let released=false
  texture.addEventListener('dispose',()=>{released=true})
  finish(photo)
  assert.equal(released,true)
  assert.equal(texture.image,photo)
  assert.equal(frames,1)
})

import {squareBlocked,squareBuilding,tank} from '../public/new-street.js'

test('New Street has two dedicated buildings and an open tank shelter across the survey seam',()=>{
  const data=JSON.parse(readFileSync('public/tiles/district.json'))
  assert.equal(data.buildings.filter(([,,rings])=>squareBuilding(rings[0])).length,2)
  assert.ok(!data.core.some(ring=>ring.some(([x,z])=>Math.hypot(x+172.675,z+105.417)<.05)))
  assert.ok(Math.hypot(...tank.map((v,i)=>v-data.names['The Tank'][i]))<.5)
  assert.ok(squareBlocked(...tank))
  assert.ok(!squareBlocked(-172,-111))
  assert.ok(!squareBlocked(-183.4,-108.2))
  assert.ok(!squareBlocked(-183,-105.5))
  for(const id of ['cafe','r1','r2','t3','t6']){
    assert.equal(readFileSync('public/new-street/'+id+'.jpg').readUInt16BE(0),0xffd8)
  }
})

import {castleRow} from '../public/castle.js'

test('Castle Street panels wrap the five corner facets with valid survey coordinates',t=>{
  const root=new T.Group(),sources=[]
  t.mock.method(T.TextureLoader.prototype,'load',url=>{
    sources.push(url)
    assert.equal(readFileSync('public'+url).readUInt16BE(0),0xffd8)
    return new T.Texture()
  })
  const group=(parent,x,y,z,angle)=>{
    const g=new T.Group()
    parent.add(g)
    g.position.set(x,y,z)
    g.rotation.y=angle
    return g
  }
  const noop=()=>{}
  castleRow(root,(x,z)=>3+z*.002,noop,{group,box:noop,face:noop,beam:noop},new T.Texture())
  assert.equal(new Set(sources).size,6)
  const corner=root.children.filter(g=>g.children.length===2)
  assert.equal(corner.length,5)
  root.traverse(mesh=>{
    if(!mesh.userData.surveyPanel)return
    const {position,uv}=mesh.geometry.attributes
    assert.ok(position.array.every(Number.isFinite))
    assert.ok(uv.array.every(v=>v>=0&&v<=1))
  })
  const {places}=JSON.parse(readFileSync('public/places.json'))
  assert.equal(places.find(p=>p.name==='Bronzone').address,'1 New Street')
  const {names}=JSON.parse(readFileSync('public/tiles/district.json'))
  assert.ok(names['Bronzone · 1 New Street'])
  assert.ok(!names['Totally Wicked'])
})

import {gilbertRow,newStreetShops} from '../public/gilbert.js'

test('Gilbert Road has upward-facing paving, a timbered gable and a glazed corner return',t=>{
  const root=new T.Group(),sources=[]
  t.mock.method(T.TextureLoader.prototype,'load',url=>{
    sources.push(url)
    assert.equal(readFileSync('public'+url).readUInt16BE(0),0xffd8)
    return new T.Texture()
  })
  const group=(parent,x,y,z,angle)=>{
    const g=new T.Group()
    parent.add(g)
    g.position.set(x,y,z)
    g.rotation.y=angle
    return g
  }
  const noop=()=>{},floor=x=>4-.02*(x+210),helpers={group,box:noop,beam:noop}
  gilbertRow(root,floor,noop,helpers,new T.Texture())
  const path=root.children.find(m=>m.isMesh)
  const normals=path.geometry.attributes.normal
  for(let i=0;i<normals.count;i++)assert.ok(normals.getY(i)>.99)
  newStreetShops(root,floor,helpers,noop)
  assert.equal(sources.length,5)
  const [front,side,door]=root.children.slice(-3)
  assert.ok(Math.sin(door.rotation.y-front.rotation.y)>0)
  assert.ok(Math.sin(side.rotation.y-door.rotation.y)>0)
  let gables=0
  root.traverse(mesh=>{
    if(!mesh.userData.surveyPanel)return
    const {position,uv}=mesh.geometry.attributes
    if(position.count===3)gables++
    assert.ok(position.array.every(Number.isFinite))
    assert.ok(uv.array.every(v=>v>=0&&v<=1))
  })
  assert.equal(gables,1)
})

import {newRents,nearFrontage,promenade,routes} from '../public/new-rents.js'

test('New Rents paving reaches every mapped junction with no reversed faces',()=>{
  for(const [i,route] of routes.entries()){
    if(i)assert.ok(routes[0].some(([x,z])=>x===route[0][0]&&z===route[0][1]))
    const geo=promenade(route,[13,10,12,3.6,4][i],()=>4,.05)
    const pos=geo.attributes.position
    assert.ok(pos.array.every(Number.isFinite))
    for(let j=0;j<geo.index.count;j+=3){
      const [a,b,c]=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(pos,geo.index.getX(j+k)))
      assert.ok(b.sub(a).cross(c.sub(a)).y>0)
    }
  }
})

test('New Rents survey images resolve and walking routes clear the frontages',t=>{
  const root=new T.Group(),urls=[]
  t.mock.method(T.TextureLoader.prototype,'load',url=>{
    assert.equal(readFileSync('public'+url).readUInt16BE(0),0xffd8)
    urls.push(url)
    return new T.Texture()
  })
  const noop=()=>{}
  const group=(parent,x,y,z,angle)=>{
    const g=new T.Group()
    parent.add(g)
    g.position.set(x,y,z)
    g.rotation.y=angle
    return g
  }
  globalThis.document={createElement:()=>({getContext:()=>({fillText:noop})})}
  let edges
  try{
    edges=newRents(root,()=>4,noop,{group,box:noop,beam:noop,post:noop,face:noop},new T.Texture())
  }finally{delete globalThis.document}
  assert.equal(urls.length,6)
  assert.ok(nearFrontage(edges,-223.9,-62.5))
  for(const route of routes)for(const [x,z] of route)assert.ok(!nearFrontage(edges,x,z))
  root.traverse(mesh=>{
    if(mesh.userData.surveyPanel)assert.ok(mesh.geometry.attributes.uv.array.every(v=>v>=0&&v<=1))
  })
})

import {mobileModel} from '../mobile-build.js'
import {photoQueue,mobileImage} from '../public/mobile.js'

test('mobile GLB preserves the full layout and every non-image buffer',async()=>{
  const before=gunzipSync(readFileSync('public/ashford.glbz'))
  const after=await mobileModel(before)
  assert.ok(after.length<before.length-1500000)
  await modelBytes(after.buffer.slice(after.byteOffset,after.byteOffset+after.byteLength))
  function parse(b){
    const end=20+b.readUInt32LE(12)
    return [JSON.parse(b.subarray(20,end)),b.subarray(end+8)]
  }
  const [a,src]=parse(before),[b,dst]=parse(after)
  assert.deepEqual(a.meshes,b.meshes)
  assert.deepEqual(a.nodes,b.nodes)
  assert.deepEqual(a.accessors,b.accessors)
  const section=(buf,v)=>buf.subarray(v.byteOffset,v.byteOffset+v.byteLength)
  for(const [i,v] of a.bufferViews.entries()){
    if(!a.images.some(photo=>photo.bufferView===i))
      assert.ok(section(src,v).equals(section(dst,b.bufferViews[i])))
  }
})

test('mobile photos prioritise nearby walls, bound concurrency and follow the visitor',()=>{
  const q=photoQueue(),root=new T.Group(),starts=[],done=[]
  for(const x of [150,6,5,4,3,2,1]){
    const map=new T.Texture()
    const wall=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map}))
    wall.position.x=x
    root.add(wall)
    q.defer(map,finish=>{starts.push(x);done.push(finish)})
  }
  q.index(root)
  q.update(0,0,0)
  assert.deepEqual(starts,[1,2,3,4,5])
  done.shift()()
  assert.deepEqual(starts,[1,2,3,4,5,6])
  done.shift()()
  assert.equal(starts.length,6)
  q.update(150,0,0)
  assert.equal(starts[6],150)
  assert.equal(mobileImage('/street/shop.jpg'),'/vendor/mobile/street/shop.webp')
  assert.equal(mobileImage('/other/shop.jpg'),'/other/shop.jpg')
})
