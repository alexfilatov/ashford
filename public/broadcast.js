export function player(root,id,host=false){
  const button=document.createElement('button'),status=document.createElement('span')
  const nearby=document.getElementById('voice')
  status.setAttribute('role','status')
  root.append(button,status)
  let session
  function stop(message=''){
    const old=session
    session=null
    if(old){
      old.ws?.close()
      old.stream?.getTracks().forEach(t=>t.stop())
      old.context?.close()
      if(nearby)nearby.disabled=false
    }
    status.textContent=message
    button.textContent=host?'Broadcast my microphone':'Listen to host'
  }
  stop()
  button.onclick=async()=>{
    if(session)return stop()
    if(nearby){
      if(!document.getElementById('voice-exit').hidden||nearby.textContent==='Cancel')return stop('Leave nearby voice first.')
      nearby.disabled=true
    }
    const current=session={}
    button.textContent=host?'Stop broadcast':'Stop listening'
    status.textContent='Connecting…'
    const fail=()=>{if(session===current)stop('Audio unavailable. Try again.')}
    try{
      const context=current.context=new AudioContext(host?{sampleRate:16000}:{})
      await context.resume()
      if(host){
        if(context.sampleRate!==16000)throw Error()
        await context.audioWorklet.addModule('/speech-worklet.js')
        if(session!==current)return
        const stream=await navigator.mediaDevices.getUserMedia({audio:true})
        if(session!==current)return stream.getTracks().forEach(t=>t.stop())
        current.stream=stream
        stream.getAudioTracks()[0].onended=fail
      }
      if(session!==current)return
      const server=['localhost','127.0.0.1'].includes(location.hostname)?'ws://127.0.0.1:8787':'wss://ashford-live.ashford-ideas.workers.dev'
      const ws=current.ws=new WebSocket(server+'/broadcast/'+id)
      ws.binaryType='arraybuffer'
      ws.onopen=()=>ws.send(host?'host':'listen')
      ws.onclose=ws.onerror=fail
      let next=0
      ws.onmessage=async({data})=>{
        if(session!==current)return
        try{
          if(host&&data==='on'){
            const node=new AudioWorkletNode(context,'speech')
            node.port.onmessage=event=>{
              if(session===current&&ws.readyState===1&&ws.bufferedAmount<16000)ws.send(event.data)
            }
            context.createMediaStreamSource(current.stream).connect(node).connect(context.destination)
            status.textContent='Microphone live · Everyone listening can hear you'
          }else if(host){
            const response=await fetch('/.netlify/functions/broadcast',{method:'POST',
              headers:{Authorization:'Bearer '+sessionStorage.owner,'Content-Type':'application/json'},
              body:JSON.stringify({type:'grant',id,challenge:data}),signal:AbortSignal.timeout(12000)})
            if(!response.ok)return fail()
            if(session===current)ws.send('ready')
          }else if(typeof data==='string'){
            status.textContent=data==='live'?'Host live':'Waiting for host'
          }else{
            const now=context.currentTime
            if(next>now+0.6)return
            const buffer=context.createBuffer(1,1600,16000)
            const samples=buffer.getChannelData(0),pcm=new Int16Array(data)
            for(let i=0;i<pcm.length;i++)samples[i]=pcm[i]/32768
            const source=context.createBufferSource()
            source.buffer=buffer
            source.connect(context.destination)
            if(next<=now)next=now+0.15
            source.start(next)
            next+=buffer.duration
          }
        }catch{fail()}
      }
    }catch{fail()}
  }
  const hide=()=>{if(document.hidden)stop()}
  const leave=()=>stop()
  window.addEventListener('pagehide',leave)
  document.addEventListener('visibilitychange',hide)
  return ()=>{
    stop()
    window.removeEventListener('pagehide',leave)
    document.removeEventListener('visibilitychange',hide)
    button.remove()
    status.remove()
  }
}
