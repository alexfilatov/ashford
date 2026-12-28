import {DurableObject} from 'cloudflare:workers'
import {GESTURES,allowed,cleanName,cleanPlace} from './rules.js'
const MOST=60,PER_ADDRESS=20,SILENT=70000

export default {
  fetch(req,env){
    if(req.headers.get('Upgrade')!=='websocket')return new Response('Ashford Together live server')
    if(!allowed(req.headers.get('Origin')))return new Response('Not allowed',{status:403})
    return env.TOWN.get(env.TOWN.idFromName('ashford'),{locationHint:'weur'}).fetch(req)
  }
}

// Everyone shares one town. Nothing is stored: a person exists only while connected.
export class Town extends DurableObject{
  constructor(ctx,env){
    super(ctx,env)
    this.news={who:new Map(),do:[]}
    this.rates=new WeakMap()
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'))
  }
  open(){return this.ctx.getWebSockets().filter(ws=>ws.readyState===WebSocket.OPEN)}
  async fetch(req){
    const [client,ws]=Object.values(new WebSocketPair()),address=req.headers.get('CF-Connecting-IP')||'local'
    const here=this.open()
    if(here.length>=MOST||this.ctx.getWebSockets(address).length>=PER_ADDRESS){
      ws.accept()
      ws.close(4001,'full')
      return new Response(null,{status:101,webSocket:client})
    }
    this.ctx.acceptWebSocket(ws,[address])
    const id=crypto.randomUUID().slice(0,8),name='Neighbour '+(10+Math.floor(Math.random()*90))
    ws.serializeAttachment({id,name,place:null,joined:Date.now()})
    const people=here.map(s=>s.deserializeAttachment()).filter(p=>p.place).map(p=>[p.id,p.name,p.place])
    ws.send(JSON.stringify({you:id,name,set:people,count:here.length+1}))
    if(!await this.ctx.storage.getAlarm())await this.ctx.storage.setAlarm(Date.now()+60000)
    this.tell()
    return new Response(null,{status:101,webSocket:client})
  }
  // Collect news briefly, so that a busy town sends a few larger messages.
  tell(){
    this.timer??=setTimeout(()=>{
      const {who,do:acts}=this.news,all=this.open()
      this.timer=undefined
      this.news={who:new Map(),do:[]}
      const text=JSON.stringify({set:[...who.values()].filter(Boolean),gone:[...who.keys()].filter(id=>!who.get(id)),do:acts,count:all.length})
      for(const ws of all)try{ws.send(text)}catch{}
    },50)
  }
  busy(ws){
    const now=Date.now()
    let r=this.rates.get(ws)
    if(!r||now-r.from>1000)this.rates.set(ws,r={from:now,count:0,acted:r?.acted||0})
    if(++r.count>60)ws.close(1008,'too many messages')
    return r.count>15
  }
  webSocketMessage(ws,raw){
    if(this.busy(ws)||typeof raw!=='string'||raw.length>300)return
    let input
    try{input=JSON.parse(raw)}catch{return}
    const me=ws.deserializeAttachment()
    if(input?.name!==undefined){
      const name=cleanName(input.name)
      ws.send(JSON.stringify(name?{name}:{refused:true}))
      if(!name)return
      me.name=name
    }else if(input?.place===null){
      if(!me.place)return
      me.place=null
    }else if(input?.place){
      const place=cleanPlace(input.place)
      if(!place)return
      me.place=place
    }else if(GESTURES.includes(input?.do)&&me.place){
      const r=this.rates.get(ws)
      if(Date.now()-r.acted<900)return
      r.acted=Date.now()
      this.news.do.push([me.id,input.do])
      return this.tell()
    }else return
    ws.serializeAttachment(me)
    // Only the latest news about each person counts.
    this.news.who.set(me.id,me.place&&[me.id,me.name,me.place])
    this.tell()
  }
  leave(ws){
    this.news.who.set(ws.deserializeAttachment().id,null)
    this.tell()
  }
  webSocketClose(ws){
    try{ws.close()}catch{}
    this.leave(ws)
  }
  webSocketError(ws){this.leave(ws)}
  // A phone that loses signal never says goodbye, so drop anyone who stops answering.
  async alarm(){
    for(const ws of this.open()){
      const heard=Math.max(+(this.ctx.getWebSocketAutoResponseTimestamp(ws)||0),ws.deserializeAttachment().joined)
      if(Date.now()-heard<SILENT)continue
      try{ws.close(1001,'no answer')}catch{}
      this.leave(ws)
    }
    if(this.open().length)await this.ctx.storage.setAlarm(Date.now()+60000)
  }
}
