import {RANGE} from '../public/voice-range.js'

export function distance(a,b){
  if(!a.voice||!b.voice||!a.place||!b.place||a.blocked?.includes(b.id)||b.blocked?.includes(a.id))return Infinity
  return Math.hypot(a.place[0]-b.place[0],a.place[1]-b.place[1])
}

// Greedy matching gives the closest pairs priority and bounds each browser's
// upload. A fresh token keeps old ICE candidates out of a later encounter.
export function pairWalkers(people){
  const pairs=[],links=new Map(people.map(p=>[p.id,[]]))
  const active=people.filter(p=>p.voice&&p.place)
  for(const a of active)for(const b of active){
    if(a.id>=b.id)continue
    const d=distance(a,b)
    if(d<RANGE)pairs.push({a,b,d})
  }
  pairs.sort((p,q)=>p.d-q.d||p.a.id.localeCompare(q.a.id)||p.b.id.localeCompare(q.b.id))
  for(const {a,b} of pairs){
    const left=links.get(a.id),right=links.get(b.id)
    if(left.length>=4||right.length>=4)continue
    const old=a.links?.find(([id])=>id===b.id)?.[1]
    const token=old&&b.links?.some(([id,key])=>id===a.id&&key===old)?old:crypto.randomUUID()
    left.push([b.id,token])
    right.push([a.id,token])
  }
  return links
}

export function signal(me,other,input){
  if(!other||distance(me,other)>=RANGE||!me.links?.some(([id,key])=>id===other.id&&key===input.key))return
  const {type,data,key}=input
  if(typeof data!=='string')return
  if(type==='ice'){
    if(data.length>1024||!data.startsWith('candidate:'))return
  }else{
    if(type!==(me.id<other.id?'offer':'answer')||!data.startsWith('v=0'))return
    const media=data.match(/^m=.*/gm)
    if(media?.length!==1||!media[0].startsWith('m=audio '))return
  }
  return {from:me.id,key,type,data}
}
