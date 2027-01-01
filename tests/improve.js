import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {memory} from './store.js'
import {handle} from '../netlify/functions/improve.mjs'
import {selection} from '../public/improve.js'

const body={type:'add',point:[-101,2,-23],camera:[0,10,8],name:'Market',mesh:'wall · 5',version:'today',note:'Sash',preview:'data:image/jpeg;base64,/9j/2Q=='}
function setup(t){
  const store=memory(),old=process.env.ADMIN_PASSWORD
  process.env.ADMIN_PASSWORD='private-map-test'
  t.after(()=>{if(old===undefined)delete process.env.ADMIN_PASSWORD
    else process.env.ADMIN_PASSWORD=old})
  const call=(b,auth='Bearer private-map-test')=>handle(new Request('https://example.org/',{
    headers:{'content-type':'application/json',authorization:auth},method:b?'POST':'GET',body:b&&JSON.stringify(b)
  }),store)
  return call
}

test('private selections and queue controls require owner authorization',async t=>{
  const call=setup(t)
  for(const b of [undefined,body,{type:'pair'},{type:'remove'}])assert.equal((await call(b,'')).status,401)
  assert.equal((await call({type:'claim'},'Worker wrong')).status,401)
  assert.equal((await call({...body,point:[-10000,0,0]})).status,400)
  assert.equal((await call({...body,preview:'https://example.org/test'})).status,400)
  const {token}=await (await call({type:'pair'})).json()
  const worker='Worker '+token
  assert.equal((await call(undefined,worker)).status,403)
  assert.equal((await call(body,worker)).status,403)
  await call({type:'revoke'})
  assert.equal((await call({type:'claim'},worker)).status,401)
})

test('jobs have a single assignment and cannot be completed twice',async t=>{
  const call=setup(t)
  const {id}=await (await call(body)).json()
  const {token}=await (await call({type:'pair'})).json()
  const worker='Worker '+token
  const results=await Promise.all([1,2].map(async()=> (await call({type:'claim'},worker)).json()))
  const assigned=results.filter(r=>r.job)
  assert.equal(assigned.length,1)
  const {job}=assigned[0]
  assert.equal(job.id,id)
  assert.equal(job.preview,body.preview)
  assert.equal((await call({type:'remove',id})).status,409)
  const finish={id,type:'finish',status:'review',report:'Draft ready'}
  assert.equal((await call(finish,worker)).status,409)
  finish.claim=job.claim
  assert.equal((await call(finish,worker)).status,200)
  assert.equal((await call(finish,worker)).status,409)
  const {jobs}=await (await call()).json()
  assert.equal(jobs[0].status,'review')
  assert.equal(jobs[0].preview,undefined)
  assert.equal(jobs[0].claim,undefined)
  assert.equal((await call({type:'remove',id})).status,200)
  assert.equal((await (await call()).json()).jobs.length,0)
})

test('selecting a batched object retains the instance, triangle and precise map location',()=>{
  const root=new T.Group(),mesh=new T.Mesh()
  root.name='St George’s Square'
  root.add(mesh)
  const item=selection({object:mesh,faceIndex:0,instanceId:0,point:new T.Vector3(1,2.12345,3)},new T.PerspectiveCamera(),true)
  assert.deepEqual(item.point,[1,2.123,3])
  assert.match(item.mesh,/St George’s Square.*face 0.*instance 0/)
  assert.equal(item.version,'future')
})
