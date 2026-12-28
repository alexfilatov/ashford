import {volume} from './voice-range.js'

export function voiceChat(send,others,muted){
  const $=s=>document.querySelector(s)
  const join=$('#voice'),dialog=$('#voice-dialog'),exit=$('#voice-exit'),status=$('#voice-status')
  const peers=new Map()
  let stream,context,position,available=false,attempt=0,pending=false
  function show(){
    $('#voice-controls').hidden=!position||!available
    exit.hidden=!stream
    const live=stream?.getAudioTracks()[0].enabled
    join.classList.toggle('live',!!live)
    join.textContent=pending?'Cancel':!stream?'Voice':live?'Mute':'Unmute'
    const states=[...peers.values()].map(p=>p.pc.connectionState)
    const n=states.filter(s=>s==='connected').length
    const count=states.includes('failed')?'Call failed':n?n+' nearby':states.length?'Connecting…':'Nobody nearby'
    status.textContent=pending?'Waiting for mic…':stream?(live?'Mic on · ':'Muted · ')+count:''
  }
  function drop(id){
    const p=peers.get(id)
    if(!p)return
    peers.delete(id)
    p.outgoing.stop()
    p.pc.close()
    p.audio.srcObject=null
    p.source?.disconnect()
    p.gain.disconnect()
    show()
  }
  function stop(){
    attempt++
    pending=false
    dialog.close()
    if(stream)send({voice:false})
    stream?.getTracks().forEach(t=>t.stop())
    stream=null
    for(const id of peers.keys())drop(id)
    context?.close()
    context=null
    show()
  }
  function prompt(error=''){
    $('#voice-error').textContent=error
    $('#voice-start').hidden=!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection||!window.AudioContext
    if($('#voice-start').hidden)$('#voice-error').textContent='Voice needs a supported browser on HTTPS or localhost.'
    dialog.showModal()
  }
  join.onclick=()=>{
    if(pending)return stop()
    if(!stream)return prompt()
    const mic=stream.getAudioTracks()[0]
    mic.enabled=!mic.enabled
    adjust()
    show()
  }
  exit.onclick=stop
  $('#voice-cancel').onclick=()=>dialog.close()
  $('#voice-start').onclick=async()=>{
    dialog.close()
    const ticket=++attempt
    pending=true
    show()
    try{
      context=new AudioContext()
      await context.resume()
      if(ticket!==attempt)return
      const mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false})
      if(ticket!==attempt)return mic.getTracks().forEach(t=>t.stop())
      stream=mic
      stream.getAudioTracks()[0].onended=stop
      pending=false
      send({voice:true})
      show()
    }catch(e){
      if(ticket!==attempt)return
      stop()
      prompt(e.name==='NotAllowedError'?'Microphone access was denied. Allow it in site settings to join.':'Could not start the microphone. Check your audio device and try again.')
    }
  }

  function adjust(){
    for(const [id,p] of peers){
      const there=others.get(id)?.to
      const level=there&&position?volume(Math.hypot(position.x-there.x,position.z-there.z)):0
      // Silence this sender immediately on a jump, even before the next
      // position report reaches the Worker and it removes the pair.
      const audible=level>0&&stream.getAudioTracks()[0].enabled
      if(p.outgoing.enabled!==audible)p.outgoing.enabled=audible
      if(level===p.level)continue
      p.level=level
      p.gain.gain.setTargetAtTime(level,context.currentTime,.035)
    }
  }
  function fail(p){
    if(peers.get(p.id)!==p)return
    drop(p.id)
    status.textContent='Voice failed · Leave and rejoin'
  }
  async function describe(p){
    await p.pc.setLocalDescription()
    if(peers.get(p.id)!==p)return
    const {type,sdp}=p.pc.localDescription
    p.send(type,sdp)
  }
  function connect(id,key,you){
    const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.cloudflare.com:3478'}]})
    const gain=context.createGain()
    gain.gain.value=0
    gain.connect(context.destination)
    const p={id,key,pc,gain,audio:new Audio(),queue:Promise.resolve(),send:(type,data)=>send({to:id,key,type,data})}
    peers.set(id,p)
    pc.onconnectionstatechange=show
    pc.onicecandidate=({candidate})=>{
      if(candidate?.candidate&&peers.get(id)===p)p.send('ice',candidate.candidate)
    }
    pc.ontrack=({track})=>{
      if(peers.get(id)!==p||track.kind!=='audio')return
      // Chromium needs a media element to start remote audio. Only Web Audio
      // reaches the speakers, so the distance gain applies on mobile too.
      const remote=new MediaStream([track])
      p.audio.muted=true
      p.audio.autoplay=true
      p.audio.srcObject=remote
      p.source=context.createMediaStreamSource(remote)
      p.source.connect(gain)
    }
    p.outgoing=stream.getAudioTracks()[0].clone()
    p.outgoing.enabled=false
    pc.addTrack(p.outgoing,stream)
    if(you<id)p.queue=describe(p).catch(()=>fail(p))
  }
  function receive(m,you){
    if(!stream)return
    if(m.links){
      const next=new Map(m.links)
      for(const [id,p] of peers)if(next.get(id)!==p.key)drop(id)
      for(const [id,key] of next)if(!peers.has(id)&&!muted.has(id)&&others.has(id))connect(id,key,you)
      adjust()
      show()
    }
    const p=peers.get(m.from)
    if(!p||m.key!==p.key)return
    // Preserve the WebSocket order while the browser applies asynchronous SDP.
    p.queue=p.queue.then(async()=>{
      if(peers.get(p.id)!==p)return
      if(m.type==='ice')return p.pc.addIceCandidate({candidate:m.data,sdpMLineIndex:0})
      await p.pc.setRemoteDescription({type:m.type,sdp:m.data})
      if(m.type==='offer')await describe(p)
    }).catch(()=>fail(p))
  }
  function move(me){
    const changed=!!position!==!!me
    position=me
    if(changed&&!me)stop()
    else if(changed)show()
    if(stream)adjust()
  }
  return {receive,move,drop,ready(on){
    available=on
    if(!on)stop()
    show()
  }}
}
