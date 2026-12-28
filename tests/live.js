// Needs the local live server: npm run live
import assert from 'node:assert/strict'
import test from 'node:test'
const url='ws://127.0.0.1:8787',wait=ms=>new Promise(r=>setTimeout(r,ms))
async function join(){
  const ws=new WebSocket(url,{headers:{Origin:'http://127.0.0.1:8123'}}),people=new Map(),acts=[]
  const me={ws,people,acts,count:0,messages:0,say:m=>ws.send(JSON.stringify(m))}
  ws.onclose=e=>{me.closed=e.code}
  ws.onmessage=({data})=>{
    if(data==='pong')return me.pong=true
    const m=JSON.parse(data)
    me.messages++
    if(m.you)me.id=m.you
    if(m.name)me.name=m.name
    if(m.refused)me.refused=true
    for(const [id,name,place] of m.set||[])people.set(id,{name,place})
    for(const id of m.gone||[])people.delete(id)
    acts.push(...m.do||[])
    me.count=m.count??me.count
  }
  for(let i=0;i<50&&!me.id&&!me.closed;i++)await wait(20)
  return me
}
test('visitors see each other walk, wave, hide and leave',async()=>{
  const a=await join(),b=await join()
  await wait(200)
  assert.match(a.name,/^Neighbour \d\d$/)
  assert.equal(a.count,2)
  assert.equal(b.people.size,0) // nobody is shown before they walk
  a.say({name:'Sam'})
  a.say({place:[-50,-20,1,3.1,0]})
  await wait(200)
  assert.deepEqual(b.people.get(a.id),{name:'Sam',place:[-50,-20,1,3.1,0]})
  const late=await join()
  assert.equal(late.people.get(a.id).name,'Sam')
  a.say({do:'wave'});a.say({do:'wave'});b.say({do:'wave'})
  a.say({name:'F.u.c.k'})
  for(const place of [[5000,0,0,0,0],['1',0,0,0,0],[0,0,0,99,0]])a.say({place})
  a.ws.send('not json');a.ws.send('ping')
  await wait(200)
  assert.deepEqual(b.acts,[[a.id,'wave']])
  assert.ok(a.refused&&a.pong)
  assert.deepEqual(b.people.get(a.id),{name:'Sam',place:[-50,-20,1,3.1,0]})
  a.say({place:null})
  await wait(200)
  assert.equal(b.people.size,0)
  a.say({place:[0,0,0,0,0]})
  await wait(200)
  a.ws.close()
  await wait(300)
  assert.equal(b.people.size,0)
  assert.equal(b.count,2)
  b.ws.close();late.ws.close()
})
test('floods are cut off and other sites are turned away',async()=>{
  const flood=await join()
  for(let i=0;i<200;i++)flood.say({place:[i/10,0,0,1,0]})
  await wait(400)
  assert.equal(flood.closed,1008)
  const other=new WebSocket(url,{headers:{Origin:'https://example.com'}})
  assert.equal(await new Promise(r=>{other.onopen=()=>r('open');other.onerror=()=>r('refused')}),'refused')
})
test('one address cannot fill the town',async()=>{
  const all=await Promise.all(Array.from({length:21},join))
  await wait(300)
  assert.equal(all.filter(p=>p.closed===4001).length,1)
  for(const p of all)if(!p.closed)p.ws.close()
})
