import test from 'node:test'
import assert from 'node:assert/strict'
import {pairWalkers,signal} from '../live/voice.js'
import {volume} from '../public/voice-range.js'
test('voice fades smoothly between three and twelve metres',()=>{
  assert.deepEqual([0,3,7.5,12,20].map(volume),[1,1,.5,0,0])
  for(let d=0;d<15;d+=.1)assert.ok(volume(d)>=volume(d+.1))
})
test('voice links are mutual and limited to four per walker',()=>{
  const people=Array.from({length:10},(_,i)=>({id:String(i),place:[i,0],voice:true}))
  const links=pairWalkers(people)
  assert.equal(links.get('4').length,4)
  for(const [id,rows] of links){
    assert.ok(rows.length<=4)
    for(const [peer,key] of rows)assert.ok(links.get(peer).some(([x,k])=>x===id&&key===k))
  }
})
test('offers only flow from the selected caller to an eligible audio peer',()=>{
  const a={id:'a',place:[0,0],voice:true,links:[['b','key']]}
  const b={id:'b',place:[1,1],voice:true,links:[['a','key']]}
  const offer={key:'key',type:'offer',data:'v=0\r\nm=audio 9 RTP/AVP 0\r\n'}
  assert.deepEqual(signal(a,b,offer),{from:'a',...offer})
  assert.equal(signal(b,a,offer),undefined)
  assert.equal(signal(a,b,{...offer,data:offer.data+'m=video 9 RTP/AVP 0'}),undefined)
  for(const change of [{voice:false},{place:null},{place:[0,12]},{blocked:['a']}]){
    assert.equal(signal(a,{...b,...change},offer),undefined)
  }
})
