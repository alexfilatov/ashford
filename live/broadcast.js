// Separate object per meeting. No audio storage or forwarding between rooms.
export class BroadcastRoom{
  audience=new Set()
  sockets=new Set()
  connect(id,env){
    if(this.sockets.size>=101)return new Response('Full',{status:503})
    const [client,ws]=Object.values(new WebSocketPair())
    ws.binaryType='arraybuffer'
    ws.accept()
    this.sockets.add(ws)
    let challenge,phase='join',timer,expiry,last=Date.now(),frames=0
    const notify=()=>{for(const dest of this.audience){
      try{dest.send(this.host?'live':'waiting')}catch{this.audience.delete(dest)}
    }}
    const close=()=>{
      if(!this.sockets.delete(ws))return
      clearTimeout(timer)
      clearTimeout(expiry)
      this.audience.delete(ws)
      if(this.host===ws){this.host=null;notify()}
      try{ws.close(1000)}catch{}
    }
    const check=async()=>{
      try{
        const url=(env.LOCAL_BROADCAST_URL||'https://ashford-together.netlify.app')+'/.netlify/functions/broadcast'
        const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({type:'check',id,challenge}),signal:AbortSignal.timeout(7000)})
        if(!res.ok)return close()
        const {end}=await res.json()
        if(!this.sockets.has(ws)||!Number.isFinite(end)||end<=Date.now())return close()
        if(phase==='checking'){
          if(this.host)return close()
          phase='on'
          this.host=ws
          expiry=setTimeout(close,end-Date.now())
          ws.send('on')
          notify()
        }
        timer=setTimeout(check,15000)
      }catch{close()}
    }
    timer=setTimeout(close,30000)
    ws.addEventListener('close',close)
    ws.addEventListener('error',close)
    ws.addEventListener('message',({data})=>{
      if(!this.sockets.has(ws))return
      if(phase==='join'&&data==='listen'){
        clearTimeout(timer)
        phase='listener'
        this.audience.add(ws)
        ws.send(this.host?'live':'waiting')
        expiry=setTimeout(close,65*60000)
      }else if(phase==='join'&&data==='host'&&!this.host){
        phase='pending'
        challenge=crypto.randomUUID()
        ws.send(challenge)
      }else if(phase==='pending'&&data==='ready'){
        phase='checking'
        clearTimeout(timer)
        check()
      }else if(this.host===ws&&data instanceof ArrayBuffer&&data.byteLength===3200){
        if(Date.now()-last>=1000){last=Date.now();frames=0}
        if(++frames>20)return close()
        for(const dest of this.audience){
          try{dest.send(data)}catch{this.audience.delete(dest)}
        }
      }else close()
    })
    return new Response(null,{status:101,webSocket:client})
  }
}
