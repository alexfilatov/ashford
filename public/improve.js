// This mode only activates after the server verifies the existing admin session.
const api='/.netlify/functions/improve'
async function request(body){
  const res=await fetch(api,{headers:{Authorization:'Bearer '+sessionStorage.owner,'Content-Type':'application/json'},
    method:body?'POST':'GET',body:body&&JSON.stringify(body),signal:AbortSignal.timeout(15000)})
  const data=await res.json()
  if(!res.ok)throw Error(data.error)
  return data
}

export function selection(hit,camera,future){
  const round=p=>p.toArray().map(n=>+n.toFixed(3))
  const labels=[]
  for(let m=hit.object;m;m=m.parent)if(m.name)labels.push(m.name)
  const mesh=[...labels,hit.object.geometry?.type,hit.faceIndex!=null?'face '+hit.faceIndex:'',
    hit.instanceId!=null?'instance '+hit.instanceId:''].filter(Boolean).join(' · ').slice(0,300)
  const normal=hit.face?.normal&&hit.instanceId==null?round(hit.face.normal.clone().transformDirection(hit.object.matrixWorld)):null
  return {mesh,normal,point:round(hit.point),camera:round(camera.position),version:future?'future':'today'}
}

function preview(canvas,event){
  const bounds=canvas.getBoundingClientRect(),pic=document.createElement('canvas')
  pic.width=480
  pic.height=Math.min(480,Math.round(480*bounds.height/bounds.width))
  const ctx=pic.getContext('2d')
  const scale=pic.width/canvas.width,offset=(canvas.height*scale-pic.height)/2
  const cy=(event.clientY-bounds.top)/bounds.height*canvas.height*scale
  const top=Math.max(0,Math.min(offset*2,cy-pic.height/2))
  ctx.drawImage(canvas,0,-top,pic.width,canvas.height*scale)
  ctx.beginPath()
  ctx.arc((event.clientX-bounds.left)*pic.width/bounds.width,cy-top,11,0,Math.PI*2)
  ctx.strokeStyle='#102c2b';ctx.lineWidth=6;ctx.stroke()
  ctx.strokeStyle='#ffd268';ctx.lineWidth=3;ctx.stroke()
  return pic.toDataURL('image/jpeg',.72)
}

export async function startImproving({canvas,camera,node,openPanel,section,render,locationText}){
  await request()
  const badge=node('a','Admin · Select an object',canvas.parentElement,'map-admin')
  badge.href='/admin.html'
  badge.title='Return to the private improvement queue'
  return (event,hit,future)=>{
    const data=selection(hit,camera,future)
    render()
    const image=preview(canvas,event)
    openPanel('improve')
    node('small','Private map request · '+(future?'Possible future':'Today'))
    node('h1','Improve this object')
    const pic=node('img','',section)
    pic.src=image
    pic.width=480
    pic.style.cssText='width:100%;border-radius:10px'
    pic.alt='Selected point marked by a gold circle'
    const [x,,z]=data.point
    node('small','E '+Math.round(601030+x)+' · N '+Math.round(142805-z)+' · '+data.mesh)
    const form=node('form','')
    const title=node('input','',node('label','Object or address',form))
    title.maxLength=180
    title.required=true
    const kind=/foliage|tree|trunk/i.test(data.mesh)?'Tree':/\bground\b/i.test(data.mesh)?'Ground':''
    title.value=kind?kind+' · '+locationText(data.point):locationText(data.point)
    const note=node('textarea','',node('label','What should we check? (optional)',form))
    note.maxLength=600
    note.placeholder='For example, the roof shape or the entrance on the left.'
    node('p','The worker receives this view and location. It checks recent evidence for Today and uses the Ashford style book for a future draft. Nothing publishes automatically.',form)
    const send=node('button','Improve this object',form,'cta')
    const status=node('p','',form)
    status.setAttribute('role','status')
    form.onsubmit=async e=>{
      e.preventDefault()
      send.disabled=true
      const destination=title.value
      try{
        await request({...data,type:'add',name:destination,note:note.value,preview:image})
        form.replaceChildren()
        node('p',destination+' queued for the private worker. Select another object or return to the queue.',form)
        node('a','View requests and worker setup',form).href='/admin.html'
      }catch(err){status.textContent=err.message;send.disabled=false}
    }
  }
}

export async function queue(root,node){
  const {jobs,paired,cloud}=await request()
  node('h1','Map improvements',root)
  node('a','Select an object on the map',root,'cta').href='/?improve=1'
  node('p',paired?'Worker key active. Requests wait until the local worker runs.':'Pair a local worker to process requests. You can queue objects first.',root)
  node('p',cloud?'Cloud runs use the OpenAI API. Review both versions on the map before publishing.':'Cloud processing is off. Set OPENAI_API_KEY and ASHFORD_CLOUD_ENABLED=true in Netlify Functions and redeploy to enable it.',root)
  const setup=node('details','',root)
  node('summary','Worker setup',setup)
  node('p','In the project folder run npm run improve. Paste the private key into the terminal when prompted. Keep it private. A new key replaces the previous one. Each run uses your local Codex account.',setup)
  const status=node('p','',root,'problem')
  async function change(type,id,extra={}){
    status.textContent=''
    try{
      const data=type==='start'?{}:await request({type,id,...extra})
      if(type==='cloud'||type==='start'){
        const res=await fetch(api+'-background',{method:'POST',headers:{Authorization:'Bearer '+sessionStorage.owner,'Content-Type':'application/json'},body:JSON.stringify({id})})
        if(!res.ok)throw Error('Worker unavailable. Refresh requests to try again.')
      }
      if(type==='pair'){
        setup.replaceChildren()
        node('summary','Worker key · valid for 24 hours',setup)
        const field=node('input','',setup)
        field.setAttribute('aria-label','Private worker key')
        field.readOnly=true
        field.value=data.token
        field.select()
        node('p','Copy this once into npm run improve. Refresh this list to hide it.',setup)
      }else refresh()
    }catch(error){status.textContent=error.message}
  }
  node('button',paired?'Replace worker key':'Create worker key',setup).onclick=()=>change('pair')
  if(paired)node('button','Revoke key',setup).onclick=()=>change('revoke')
  function refresh(){
    root.replaceChildren()
    queue(root,node).catch(error=>node('p',error.message,root))
  }
  node('button','Refresh requests',root).onclick=refresh
  for(const job of jobs){
    const row=node('article','',root)
    node('strong',job.name,row)
    const state={pending:'Waiting for cloud worker',cloud:'Cloud · '+job.stage,draft:'Private draft ready',published:'Published',queued:'Waiting',running:'Researching',review:'Local draft ready',failed:'Failed',evidence:'Needs evidence'}[job.status]
    node('p',state+' · '+new Date(job.created).toLocaleString('en-GB'),row)
    node('small',job.mesh+' · '+job.point.join(', '),row)
    if(job.note)node('p',job.note,row)
    if(job.report)node('p',job.report,row).style.cssText='white-space:pre-wrap;overflow-wrap:anywhere'
    for(const url of job.sources||[]){
      const link=node('a',url,row)
      link.href=url
      link.target='_blank'
      link.rel='noopener noreferrer'
      link.style.cssText='display:block;overflow-wrap:anywhere'
    }
    const {id,revisionId}=job
    if(job.revision)node('p','Requested changes · '+job.revision,row)
    if(job.status==='draft'){
      node('a','Compare on map',row,'cta').href='/?draft='+revisionId
      node('button','Publish both versions',row).onclick=()=>{
        if(confirm('Make this draft visible to all visitors?'))change('publish',id,{revisionId})
      }
    }
    if(job.status==='published')node('button','Withdraw from map',row).onclick=()=>change('withdraw',id,{revisionId})
    if(cloud&&job.status==='pending')node('button','Start cloud worker',row).onclick=()=>change('start',id)
    if(cloud&&['queued','failed','evidence','draft'].includes(job.status)){
      const revision=job.status==='draft'
      node('button',revision?'Request changes':'Run in cloud',row).onclick=()=>{
        const note=prompt(revision?'What should change in the next draft?':'Additional evidence or instructions (optional)',job.revision||'')
        if(note===null||(revision&&!note.trim()))return
        if(confirm('Send this map screenshot, location and notes to OpenAI for a paid run with web search?'))change('cloud',id,{revisionId,revision:note})
      }
    }
    if(['failed','evidence'].includes(job.status))node('button','Retry locally',row).onclick=()=>change('retry',job.id)
    if(!['cloud','running','published'].includes(job.status))node('button',job.status==='draft'?'Reject draft':'Remove request',row).onclick=e=>{
      e.target.textContent='Confirm removal'
      e.target.onclick=()=>change('remove',job.id)
    }
  }
}
