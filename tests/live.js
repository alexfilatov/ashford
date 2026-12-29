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
    if(m.links)me.links=m.links
    if(m.from)me.signal=m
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
test('voice requires two nearby opt-ins, routes privately and closes on separation or hiding',async t=>{
  const a=await join(),b=await join(),c=await join()
  t.after(()=>{for(const p of [a,b,c])p.ws.close()})
  const walk=(p,x)=>p.say({place:[x,0,0,0,0]})
  walk(a,0);walk(b,3);walk(c,20)
  a.say({voice:true});c.say({voice:true})
  await wait(150)
  assert.equal(a.links,undefined)
  b.say({voice:true})
  await wait(150)
  const [[id,key]]=a.links
  assert.equal(id,b.id)
  assert.deepEqual(b.links,[[a.id,key]])
  const msg={type:'ice',data:'candidate:example',key}
  a.say({...msg,to:b.id})
  a.say({...msg,to:c.id})
  await wait(150)
  assert.deepEqual(b.signal,{...msg,from:a.id})
  assert.equal(c.signal,undefined)
  walk(b,-12)
  await wait(150)
  assert.deepEqual(a.links,[])
  assert.deepEqual(b.links,[])
  walk(b,3)
  await wait(150)
  assert.notEqual(a.links[0][1],key)
  b.signal=null
  a.say({...msg,to:b.id})
  a.say({block:b.id})
  await wait(150)
  assert.equal(b.signal,null)
  assert.deepEqual(b.links,[])
  assert.deepEqual(a.links,[])
})

test('town hall listeners cannot transmit audio', {timeout:5000},async()=>{
  const ws=new WebSocket(url+'/broadcast/'+crypto.randomUUID(),{headers:{Origin:'http://127.0.0.1:8123'}})
  ws.onopen=()=>ws.send('listen')
  const received=[]
  ws.onmessage=({data})=>{
    received.push(data)
    ws.send(new Uint8Array(3200))
  }
  await new Promise(resolve=>ws.onclose=resolve)
  assert.deepEqual(received,['waiting'])
})
