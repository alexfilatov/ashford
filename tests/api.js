import {broadcast} from '../netlify/functions/broadcast.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {memory} from './store.js'
import {handle} from '../netlify/functions/ideas.mjs'
import {handle as skins} from '../netlify/functions/skins.mjs'
import {cleanName,cleanPlace,allowed} from '../live/rules.js'
import {straighten,convex} from '../public/straighten.js'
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
  assert.equal((await call('bng1',[500,0,0])).status,200)
  assert.equal((await call('bng1',[800,0,800])).status,400)
  assert.equal((await call('bng1',[-1085.25,0,-17.96])).status,200)
  assert.equal((await call('bng1',[-1085.26,0,-17.96])).status,400)
  assert.deepEqual(await (await call('town')).json(),[])
  assert.equal((await call('town',[1,2,3])).status,200)
  assert.deepEqual((await (await call('bng1')).json()).filter(i=>!i.project).map(i=>i.point),[[-1085.25,0,-17.96],[500,0,0],[171,-1,21]])
})

test('district tiles reference valid footprints, roof faces and walls',async()=>{
  const {readFile}=await import('node:fs/promises')
  const load=async id=>JSON.parse(await readFile(new URL('../public/tiles/'+id+'.json',import.meta.url)))
  const {buildings,terrain,satellite,names}=await load('district')
  assert.equal(Buffer.from(terrain,'base64').length,253*253*2)
  assert.equal(Buffer.from(satellite,'base64').length,253*253*3)
  assert.ok(names['Ashford International']&&names['Victoria Park'])
  const tiles=new Set(buildings.map(([id])=>id))
  assert.equal(tiles.size,16)
  for(const id of tiles){
    for(const [index,faces,walls,steps] of await load(id)){
      const [owner,,rings]=buildings[index]
      assert.equal(owner,id)
      assert.ok(faces.length)
      assert.ok(faces.every(f=>f.length>=9&&f.length%3===0&&f.every(Number.isFinite)))
      assert.equal(walls.length,rings.flat().length)
      for(const pieces of walls)for(const [k,[from,low,to,high]] of pieces.entries()){
        assert.ok([low,high].every(Number.isFinite)&&from<to&&from>=0&&to<=1)
        if(k)assert.ok(from>=pieces[k-1][2]-.001)
      }
      assert.ok(steps.every(s=>s.length===7&&s.every(Number.isFinite)))
    }
  }
})

test('photos wait for the owner, and only the owner can approve or remove',async()=>{
  process.env.ADMIN_PASSWORD='a-test-password'
  const store=memory(),admin={authorization:'Bearer a-test-password'}
  const call=async(query,body,headers={})=>skins(new Request('https://localhost/'+query,{
    headers:{'content-type':'application/json','x-visitor':'a'.repeat(36),...headers},
    method:body?'POST':'GET',body:body&&JSON.stringify(body)}),store)
  const jpeg=(w,h)=>Buffer.from([0xff,0xd8,0xff,0xc0,0,17,8,h>>8,h&255,w>>8,w&255,3,0,0,0,0,0,0,0,0,0,0]).toString('base64')
  const photo={type:'add',a:[0,0],b:[8,0],top:9,out:.05,credit:' Sam ',agreed:true,image:jpeg(640,480)}
  for(const bad of [{agreed:false},{image:'aGVsbG8='},{image:jpeg(9000,480)},{a:[5000,0]},{b:[0,0]},{top:'9'}])
    assert.equal((await call('',{...photo,...bad})).status,400)
  assert.equal((await call('',photo)).status,200)
  assert.deepEqual(await (await call('')).json(),[])
  assert.equal((await call('?all')).status,401)
  assert.equal((await call('?all',null,{authorization:'Bearer wrong'})).status,401)
  const [{id,credit}]=await (await call('?all',null,admin)).json()
  assert.equal(credit,'Sam')
  assert.equal((await call('?image='+id)).status,404)
  assert.equal((await call('?image='+id,null,admin)).status,200)
  assert.equal((await call('',{type:'approve',id})).status,401)
  assert.equal((await call('',{type:'approve',id},admin)).status,200)
  assert.equal((await call('?image='+id)).headers.get('content-type'),'image/jpeg')
  const [shown]=await (await call('')).json()
  assert.deepEqual(Object.keys(shown),['id','a','b','top','out','credit'])
  // A newer photo of the same stretch replaces it, and removing that brings the first back.
  await new Promise(r=>setTimeout(r,2))
  await call('',{...photo,a:[2,0],b:[9,0]})
  const newer=(await (await call('?all',null,admin)).json()).find(r=>r.id!==id).id
  await call('',{type:'approve',id:newer},admin)
  assert.deepEqual((await (await call('')).json()).map(r=>r.id),[newer])
  await call('',{type:'remove',id:newer},admin)
  assert.deepEqual((await (await call('')).json()).map(r=>r.id),[id])
  assert.equal((await call('?image='+newer)).status,404)
  for(let i=0;i<9;i++)await call('',photo)
  assert.equal((await call('',photo)).status,429)
  delete process.env.ADMIN_PASSWORD
  assert.equal((await call('',photo)).status,503)
  assert.equal((await call('?all',null,{authorization:'Bearer undefined'})).status,503)
})

test('only the owner can remove ideas and comments',async()=>{
  process.env.ADMIN_PASSWORD='a-test-password'
  const store=memory()
  const call=async(body,headers)=>(await handle(new Request('https://localhost/',{method:'POST',body:JSON.stringify(body),
    headers:{'content-type':'application/json','x-visitor':'a'.repeat(36),...headers}}),store))
  const admin={authorization:'Bearer a-test-password'}
  const [{id}]=await (await call({type:'idea',title:'Rude',text:'Rude',point:[1,2,3]})).json()
  const [{replies:[reply]}]=await (await call({type:'reply',id,text:'Rude too'})).json()
  assert.equal((await call({type:'remove',id})).status,401)
  assert.equal((await (await call({type:'remove',id,reply:reply.id},admin)).json())[0].replies.length,0)
  assert.deepEqual(await (await call({type:'remove',id},admin)).json(),[])
  delete process.env.ADMIN_PASSWORD
})

test('straightening maps the corners of a slanted wall to a rectangle',()=>{
  // Left half red, right half blue, inside a slanted outline.
  const width=200,height=100,data=new Uint8ClampedArray(width*height*4)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)data.set(x<100?[255,0,0,255]:[0,0,255,255],4*(y*width+x))
  const corners=[[60,20],[140,10],[140,90],[60,80]]
  const out=straighten({data,width,height},corners,40,20)
  assert.deepEqual([...out.slice(0,4)],[255,0,0,255])
  assert.deepEqual([...out.slice(39*4,40*4)],[0,0,255,255])
  assert.ok(convex(corners)&&!convex([corners[1],corners[0],corners[2],corners[3]]))
})

test('live names and places are checked',()=>{
  assert.equal(cleanName('  Zoë   O\'Neil '),"Zoë O'Neil")
  for(const bad of ['','...','<>','Sh1t','f u c k','fuuuck','A.d.m.i.n','see x.com','www evil',5,null])assert.equal(cleanName(bad),undefined,String(bad))
  assert.equal(cleanName('a'.repeat(50)).length,20)
  assert.deepEqual(cleanPlace([1.234,2,3,4,0]),[1.23,2,3,4,0])
  for(const bad of [[1,2,3,4],[1e9,0,0,0,0],[0,0,0,0,NaN],{},'x'])assert.equal(cleanPlace(bad),undefined)
  assert.ok(allowed('https://ashford-together.netlify.app')&&allowed('http://127.0.0.1:8123'))
  assert.ok(allowed('https://ashfordtogether.co.uk')&&allowed('https://www.ashfordtogether.co.uk'))
  assert.ok(!allowed('https://ashfordtogether.co.uk.evil.com')&&!allowed('https://evil-ashfordtogether.co.uk')&&!allowed('http://ashfordtogether.co.uk'))
  assert.ok(!allowed('https://ashford-together.netlify.app.evil.com')&&!allowed('https://evil.com')&&!allowed(null))
})

import {discussion} from '../netlify/functions/discussion.mjs'
import {topics} from '../public/topics.js'
test('project questions start empty, share votes and replies, and respect moderation',async()=>{
  const store=memory()
  const call=async(body,visitor='a',headers={})=>handle(new Request('https://localhost/?model=bng1',{
    method:body?'POST':'GET',body:body&&JSON.stringify(body),
    headers:{'content-type':'application/json','x-visitor':visitor.repeat(36),...headers}
  }),store)
  const rows=await (await call()).json()
  assert.equal(rows.length,10)
  assert.ok(rows.every(r=>r.project&&!r.score&&!r.replies.length))
  assert.equal(new Set(rows.map(r=>r.id)).size,topics.length)
  assert.equal(await store.get('bng1'),undefined)
  const {id}=rows[0]
  await Promise.all([call({type:'vote',id,active:true}),call({type:'reply',id,text:'Keep the crossing clear.'},'b')])
  const [thread]=await (await call(null,'b')).json()
  assert.equal(thread.score,1)
  assert.equal(thread.voted,false)
  assert.equal(thread.replies.length,1)
  process.env.ADMIN_PASSWORD='a-test-password'
  try{
    await call({type:'remove',id},'a',{authorization:'Bearer a-test-password'})
    assert.ok(!(await (await call()).json()).some(r=>r.id===id))
    assert.equal((await call({type:'vote',id,active:true})).status,404)
  }finally{delete process.env.ADMIN_PASSWORD}
})

test('discussion link previews escape public text and handle deleted posts',async()=>{
  const store=memory()
  const page=id=>discussion(new Request('https://example.org/discussion/'+id),store)
  assert.equal((await page('missing')).status,404)
  assert.match(await (await page('project-music')).text(),/https:\/\/example.org\/discussions\/music.jpg/)
  await store.set('bng1',[{id:'abc',title:'</title><script>alert(1)</script>',text:'" onload="x'}])
  const html=await (await page('abc')).text()
  assert.ok(html.includes('&lt;script&gt;'))
  assert.ok(!html.includes('onload="x'))
})

function community(store,body,visitor='a',password){
  return handle(new Request('https://localhost/?model=bng1',{
    method:body?'POST':'GET',body:body&&JSON.stringify(body),
    headers:{'content-type':'application/json','x-visitor':visitor.repeat(36),
      ...(password?{authorization:'Bearer '+password}:{})}
  }),store)
}

test('poll answers are private, mutable, independent of support and aggregated across visitors',async()=>{
  const store=memory(),id='project-evening'
  const answer=(choice,v)=>community(store,{type:'ballot',id,choice},v)
  assert.equal((await answer(-1)).status,400)
  assert.equal((await answer('1')).status,400)
  await Promise.all([answer(0),answer(1,'b')])
  const [first]=await (await answer(1)).json()
  assert.deepEqual(first.poll.counts,[0,2,0,0])
  assert.equal(first.poll.choice,1)
  assert.equal(first.score,0)
  assert.ok(!('ballots' in first))
  const [second]=await (await answer(null)).json()
  assert.deepEqual(second.poll.counts,[0,1,0,0])
  assert.equal(second.poll.choice,null)
  const [other]=await (await community(store,null,'b')).json()
  assert.equal(other.poll.choice,1)
  assert.equal((await community(store,{type:'ballot',id:'project-fronts',choice:0})).status,400)
})

test('shop posts use directory coordinates and validated resident choices',async()=>{
  const store=memory()
  const data={type:'idea',title:'Menu',text:'Which day?',shop:'n13330925492',point:[99,0,99]}
  for(const options of [['one'],['Yes',' yes '],['','No'],['a','b','c','d','e','f']]){
    assert.equal((await community(store,{...data,options})).status,400)
  }
  assert.equal((await community(store,{...data,shop:'unknown'})).status,400)
  const [row]=await (await community(store,{...data,options:[' Thursday ','Friday']})).json()
  assert.deepEqual(row.point,[-96.8,1,-9.7])
  assert.equal(row.place,'Kokoro')
  assert.deepEqual(row.poll.labels,['Thursday','Friday'])
  const [voted]=await (await community(store,{type:'ballot',id:row.id,choice:0})).json()
  assert.deepEqual(voted.poll.counts,[1,0])
})

test('only the administrator can append public progress notes',async()=>{
  const store=memory()
  const data={type:'progress',id:'project-music',stage:'Under review',text:'Meeting held'}
  const password='a-test-password'
  process.env.ADMIN_PASSWORD=password
  try{
    assert.equal((await community(store,data)).status,401)
    for(const bad of [{stage:'invented'},{text:'  '},{text:'x'.repeat(501)}]){
      assert.equal((await community(store,{...data,...bad},'a',password)).status,400)
    }
    await community(store,data,'a',password)
    await community(store,{...data,stage:'On hold',text:'Second note'},'a',password)
    const rows=await (await community(store)).json()
    assert.deepEqual(rows.find(r=>r.id===data.id).updates.map(u=>u.stage),['Under review','On hold'])
  }finally{delete process.env.ADMIN_PASSWORD}
})

test('street layouts round trip with discussion votes and keep only allowed properties',async()=>{
  const store=memory()
  const bench={kind:'bench',x:60,z:9,angle:30}
  const post={type:'idea',point:[60,1,9],title:'Seats',text:'More rest stops',future:true}
  for(const layout of [[],null,[null],Array(9).fill(bench),[{...bench,kind:'building'}],[{...bench,x:61}],
    [bench,bench],[bench,{...bench,x:90}],[{...bench,angle:360}],[{...bench,angle:1.2}],[{...bench,z:'9'}]]){
    assert.equal((await community(store,{...post,layout})).status,400)
  }
  const layout=[{...bench,extra:'ignore'},{kind:'tree',x:64,z:9,angle:0}]
  assert.equal((await community(store,{...post,shop:'n13330925492',layout})).status,400)
  const [row]=await (await community(store,{...post,layout})).json()
  const [other]=await (await community(store,{type:'vote',id:row.id,active:true},'b')).json()
  assert.deepEqual(other.layout,[bench,layout[1]])
  assert.equal(other.future,true)
  assert.equal(other.score,1)
})

import {walkStops,meetingState,stopAt} from '../public/town-hall.js'
test('five scheduled town hall stops cover the whole meeting without gaps',()=>{
  const meeting={start:Date.now(),minutes:20}
  assert.equal(walkStops.length,5)
  assert.equal(meetingState(meeting,meeting.start-1),'Upcoming')
  for(let i=0;i<5;i++)assert.equal(stopAt(meeting,meeting.start+i*240000),i)
  assert.equal(stopAt(meeting,meeting.start+1199999),4)
  assert.equal(meetingState(meeting,meeting.start+1200000),'Ended')
  assert.equal(stopAt({...meeting,cancelled:true},meeting.start),-1)
})
test('hosting requires owner access, rejects overlaps and retains cancellations',async()=>{
  const store=memory(),password='test-meeting-owner'
  process.env.ADMIN_PASSWORD=password
  try{
    const invitation={type:'meeting',start:Date.now()+3600000,minutes:30,title:'A walk',text:'Street furniture'}
    assert.equal((await community(store,invitation)).status,401)
    const admin=action=>community(store,action,'a',password)
    assert.equal((await admin({...invitation,start:Date.now()-100})).status,400)
    assert.equal((await admin({...invitation,minutes:0})).status,400)
    const [row]=await (await admin(invitation)).json()
    assert.equal(row.name,'Ashford Together')
    assert.equal((await admin(invitation)).status,400)
    const cancel={type:'cancel',id:row.id}
    assert.equal((await community(store,cancel)).status,401)
    const [result]=await (await admin(cancel)).json()
    assert.equal(result.meeting.cancelled,true)
    assert.equal((await admin(invitation)).status,200)
  }finally{delete process.env.ADMIN_PASSWORD}
})

test('broadcast requires owner, live schedule and the approved socket',async t=>{
  const old=process.env.ADMIN_PASSWORD
  process.env.ADMIN_PASSWORD='broadcast-local-test'
  t.after(()=>{if(old===undefined)delete process.env.ADMIN_PASSWORD
    else process.env.ADMIN_PASSWORD=old})
  const store=memory(),id=crypto.randomUUID(),challenge=crypto.randomUUID()
  const meeting={start:Date.now()+60000,minutes:20}
  const save=()=>store.set('bng1',[{id,meeting}])
  const call=(type,token=challenge,admin=false)=>broadcast(new Request('https://localhost/',{
    method:'POST',body:JSON.stringify({type,id,challenge:token}),
    headers:admin?{Authorization:'Bearer '+process.env.ADMIN_PASSWORD}:{}
  }),store)
  await save()
  assert.equal((await call('grant',challenge,true)).status,403)
  meeting.start-=120000
  await save()
  assert.equal((await call('grant')).status,401)
  assert.equal((await call('check')).status,403)
  assert.equal((await call('grant',challenge,true)).status,200)
  assert.equal((await call('check',crypto.randomUUID())).status,403)
  assert.deepEqual(await (await call('check')).json(),{end:meeting.start+1200000})
  meeting.cancelled=true
  await save()
  assert.equal((await call('check')).status,403)
  meeting.cancelled=false
  meeting.start-=1200000
  await save()
  assert.equal((await call('check')).status,403)
})
