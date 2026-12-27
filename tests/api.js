import test from 'node:test'
import assert from 'node:assert/strict'
import {memory} from './store.js'
import {handle} from '../netlify/functions/ideas.mjs'
test('shared map, concurrent votes, replies and input checks',async()=>{
  const store=memory()
  const call=async(user,body)=>handle(new Request('https://localhost/',{
    headers:{'content-type':'application/json','x-visitor':user.repeat(36)},
    method:body?'POST':'GET',body:JSON.stringify(body)
  }),store)
  const base={type:'idea',point:[1,2,3],text:'Add shade',title:'Trees'}
  assert.equal((await call('a',{...base,point:[500,0,0]})).status,400)
  assert.equal((await call('b',{...base,text:'  '})).status,400)
  const [{id}]=await (await call('a',base)).json()
  const vote={type:'vote',active:true,id}
  await Promise.all(['a','b','a'].map(user=>call(user,vote)))
  const [row]=await (await call('c')).json()
  assert.equal(row.score,2)
  assert.equal(row.voted,false)
  assert.equal(row.votes,undefined)
  await call('a',{...vote,active:false})
  await call('b',{type:'reply',id,text:'Good plan'})
  const [after]=await (await call('a')).json()
  assert.equal(after.score,1)
  assert.equal(after.replies[0].text,'Good plan')
})

test('mapped locations have metre bounds and their own discussion history',async()=>{
  const store=memory()
  const call=(model,point)=>handle(new Request('https://localhost/?model='+model,{
    headers:{'content-type':'application/json','x-visitor':'a'.repeat(36)},
    method:point?'POST':'GET',body:point?JSON.stringify({type:'idea',title:'Shade',text:'Trees',point}):undefined
  }),store)
  assert.equal((await call('bng1',[171,-1,21])).status,200)
  assert.equal((await call('bng1',[500,0,0])).status,400)
  assert.deepEqual(await (await call('town')).json(),[])
  assert.equal((await call('town',[1,2,3])).status,200)
  assert.deepEqual((await (await call('bng1')).json()).map(i=>i.point),[[171,-1,21]])
})
