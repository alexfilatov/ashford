// What is behind each shopfront today: who trades there, when, and how to reach them.
const days=['Mo','Tu','We','Th','Fr','Sa','Su']
const names=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']

// The common part of OpenStreetMap's opening_hours: seven lists of [open,close] minutes
// from Monday, where a close past 1440 runs into the next day. Null if it says anything else.
export function week(text){
  const out=days.map(()=>[])
  if(!text)return null
  for(const rule of text.replace(/(\d),\s*(?=[A-Z])/g,'$1;').split(';').map(s=>s.trim()).filter(Boolean)){
    const [,when,times]=/^([A-Z][A-Za-z,-]*)\s+(.+)$/.exec(rule)||[]
    if(!when)return null
    const spans=[]
    if(!/^(closed|off)$/.test(times))for(const span of times.split(',')){
      const m=/^\s*(\d\d):(\d\d)-(\d\d):(\d\d)\s*$/.exec(span)
      if(!m)return null
      const open=m[1]*60+ +m[2],close=m[3]*60+ +m[4]
      spans.push([open,close>open?close:close+1440])
    }
    for(const part of when.split(',')){
      const [from,to=from]=part.split('-').map(d=>days.indexOf(d))
      if(from<0||to<0)return null
      for(let d=from;;d=(d+1)%7){out[d]=spans;if(d===to)break}
    }
  }
  return out
}
const clock=m=>m%1440?String(Math.floor(m%1440/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'):'midnight'
export const spell=spans=>spans.length?spans.map(([a,b])=>clock(a)+' – '+clock(b)).join(', '):'Closed'

// Day (Monday is 0) and minute in Ashford, wherever the visitor is.
export function local(date){
  const part=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date).map(p=>[p.type,p.value]))
  return [days.indexOf(part.weekday.slice(0,2)),part.hour*60+ +part.minute]
}
export function status(hours,date=new Date()){
  const [day,now]=local(date)
  const until=hours[day].find(([a,b])=>now>=a&&now<b)?.[1]??hours[(day+6)%7].find(([,b])=>now+1440<b)?.[1]
  if(until!==undefined)return {open:true,text:'Usually open now · closes '+clock(until)}
  for(let i=0;i<8;i++){
    const next=hours[(day+i)%7].find(([a])=>i||a>now)
    if(next)return {open:false,text:'Usually closed now · opens '+(i===0?'':i===1?'tomorrow ':names[(day+i)%7]+' ')+clock(next[0])}
  }
  return {open:false,text:'Usually closed'}
}

function gap(shop,x,z,yaw){
  const spans=shop.fronts||[[...shop.point,...shop.point]]
  return Math.min(...spans.map(([a,b,c,d])=>{
    const l=(c-a)**2+(d-b)**2,t=l?Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/l)):0
    const dx=x-a-t*(c-a),dz=z-b-t*(d-b)
    // Walking yaw points from the target back towards the camera.
    // Check each frontage separately so corner shops work from either side.
    if(yaw!==undefined&&dx*Math.sin(yaw)+dz*Math.cos(yaw)<0)return Infinity
    return Math.hypot(dx,dz)
  }))
}
export const near=(shops,x,z,reach,yaw)=>shops.map(shop=>[gap(shop,x,z,yaw),shop]).filter(r=>r[0]<=reach).sort((a,b)=>a[0]-b[0])
// The shop at a point on a wall. Shops without a known front need more slack, but never beat one that has it.
export const at=(shops,x,z)=>(near(shops.filter(s=>s.fronts),x,z,1.2)[0]||near(shops.filter(s=>!s.fronts),x,z,5)[0])?.[1]
export const mapLink=shop=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent([shop.name.normalize('NFKC'),shop.address,'Ashford, Kent'].filter(Boolean).join(', '))

const shown=n=>{
  const d=n.replace(/^\+44/,'0').replace(/\D/g,'')
  return d.startsWith('01233')?d.slice(0,5)+' '+d.slice(5):d.replace(/^(\d{4})(\d{3})(\d+)$/,'$1 $2 $3')
}
const month=s=>new Date(s+'-01T12:00Z').toLocaleDateString('en-GB',{month:'long',year:'numeric'})

export function show(root,shop,{shops,checked,open,suggest}){
  const add=(tag,text='',to=root,cls='')=>{
    const n=document.createElement(tag)
    n.textContent=text
    n.className=cls
    to.append(n)
    return n
  }
  const link=(text,href,to,cls='')=>{
    const a=add('a',text,to,cls)
    a.href=href
    if(href.startsWith('http'))Object.assign(a,{target:'_blank',rel:'noopener'})
    return a
  }
  add('h1',shop.name)
  add('small',[shop.kind,shop.address].filter(Boolean).join(' · '))
  add('p',shop.about)
  const hours=week(shop.hours)
  if(hours){
    const s=status(hours)
    add('p',s.text,root,'shop-now'+(s.open?' open':''))
  }
  link('See it on Google Maps',mapLink(shop),root,'cta')

  add('button','Add a comment or idea here',root,'card shop-idea').onclick=suggest

  const list=add('dl','',root,'shop-facts')
  const fact=(label,text,href)=>{add('dt',label,list);link(text,href,add('dd','',list))}
  if(shop.phone)fact('Phone',shown(shop.phone),'tel:'+shop.phone.replace(/\s/g,''))
  if(shop.website)fact('Website',new URL(shop.website).hostname.replace(/^www\./,''),shop.website)
  if(shop.email)fact('Email',shop.email,'mailto:'+shop.email)
  if(shop.social){
    add('dt',shop.chain?'Social (whole company)':'Social',list)
    const cell=add('dd','',list)
    for(const [key,label] of [['facebook','Facebook'],['instagram','Instagram'],['x','X']])if(shop.social[key])link(label,shop.social[key],cell)
  }
  if(!list.children.length)list.remove()

  if(shop.hours){
    add('h3','Opening hours')
    if(hours){
      const table=add('table','',root,'shop-hours'),[today]=local(new Date())
      hours.forEach((spans,i)=>{
        const row=add('tr','',table,i===today?'today':'')
        add('th',names[i],row).scope='row'
        add('td',spell(spans),row)
      })
    }else add('p',shop.hours)
    add('small','Usual hours. Bank holidays may differ.')
  }
  const missing=[!shop.hours&&'opening hours',!shop.phone&&'phone number',!shop.website&&!shop.social&&'website'].filter(Boolean)
  if(missing.length)add('p','We don’t have '+(missing.length>1?missing.slice(0,-1).join(', ')+' or '+missing.at(-1):missing[0])+' for this business yet. Google Maps may have more.',root,'shop-gap')

  const beside=near(shops,...shop.point,16).map(r=>r[1]).filter(s=>s!==shop).slice(0,3)
  if(beside.length){
    add('h3','Nearby')
    const row=add('div','',root,'actions shop-near')
    for(const s of beside)add('button',s.name,row).onclick=()=>open(s)
  }
  const source=add('p','',root,'shop-source')
  const from=[shop.hoursFrom&&'hours from '+shop.hoursFrom,shop.phoneFrom&&'phone number from '+shop.phoneFrom].filter(Boolean)
  source.append(shop.osm?'Map entry last changed '+month(shop.mapped)+(from.length?', '+from.join(', '):'')+'. ':(shop.source||'From the business’s own website.')+' ')
  source.append('Checked '+new Date(checked).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})+'. ')
  if(shop.osm){
    source.append('© ')
    link('OpenStreetMap contributors','https://www.openstreetmap.org/copyright',source)
    source.append('. ')
    link('Correct this entry','https://www.openstreetmap.org/'+shop.osm,source)
  }
}
