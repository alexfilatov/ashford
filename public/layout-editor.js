import {furniture,layoutError,maxItems} from './layout.js'

export function layoutEditor(root,{show,clear,center,finish,chooseArea}){
  root.innerHTML=`<h1>Design this spot</h1>
    <select class="siteChoice" aria-label="Design area"></select><div class="choices"></div>
    <p role="status" class="instruction"></p>
    <div class="editRow"><select aria-label="Selected object"></select><button class="addItem">＋ Add</button></div>
    <div class="editRow toolsRow"><button class="turn">Rotate 30°</button><button class="removeItem">Remove</button><button class="undo">Undo</button></div>
    <button class="review on">Describe and post →</button>
    <small>Drag to orbit, scroll or pinch to zoom. Keep entrances and routes clear. This is a visual proposal.</small>`
  const el=s=>root.querySelector(s)
  const select=el('.editRow select'),history=[]
  const site=el('.siteChoice')
  const areas={'Former Odeon':[60,9],'Near the bandstand':[-98,-20],'County Square':[-135,-33],'The George':[-51,-18],'Near the fountain':[72,10],'Lower High Street':[142,20]}
  for(const name of Object.keys(areas))site.add(new Option(name,name))
  site.onchange=()=>{
    const [x,z]=areas[site.value]
    center({x,z})
  }
  let items=[],index=-1,kind='bench',angle=0
  for(const [key,item] of Object.entries(furniture)){
    const button=document.createElement('button')
    button.dataset.kind=key
    button.textContent=item.name
    button.onclick=()=>{
      if(index<0){kind=key;update()}
      else change({...items[index],kind:key})
    }
    el('.choices').append(button)
  }
  function update(message){
    site.hidden=!chooseArea||items.length>0
    const selected=items[index]
    if(selected)({kind,angle}=selected)
    for(const b of el('.choices').children)b.setAttribute('aria-pressed',String(kind===b.dataset.kind))
    const status=el('.instruction')
    status.classList.toggle('issue',!!message)
    status.textContent=message||(selected?'Tap the ground to move this object, or choose another type.':'Tap open ground to place a '+furniture[kind].name.toLowerCase()+'.')
    select.replaceChildren(...items.map((it,i)=>new Option((i+1)+'. '+furniture[it.kind].name+' · '+it.angle+'°',i)))
    if(!selected)select.add(new Option('New object','-1'))
    select.value=String(index)
    select.disabled=!items.length
    el('.addItem').disabled=!selected||items.length>=maxItems
    el('.removeItem').disabled=!selected
    el('.turn').disabled=!selected
    el('.undo').disabled=!history.length
    el('.review').disabled=!items.length
    show(items,index)
  }
  function commit(next,i){
    history.push({items,index})
    if(history.length>40)history.shift()
    items=next
    index=i
    update()
  }
  function change(item){
    const next=items.slice(),i=index<0?items.length:index
    next[i]=item
    const issue=layoutError(next)
    if(issue)return update(issue)
    if(!clear(item))return update('That spot is obstructed. Try open paving away from buildings and furniture.')
    commit(next,i)
  }
  function place(point){
    if(!point)return update('Choose open ground on High Street.')
    const {x,z}=point
    change({x:+x.toFixed(2),z:+z.toFixed(2),kind,angle})
  }
  select.onchange=()=>{index=Number(select.value);update();if(index>=0)center(items[index])}
  el('.addItem').onclick=()=>{index=-1;angle=0;update()}
  el('.turn').onclick=()=>change({...items[index],angle:(angle+30)%360})
  el('.removeItem').onclick=()=>commit(items.filter((_,i)=>i!==index),Math.min(index,items.length-2))
  el('.undo').onclick=()=>{({items,index}=history.pop());update()}
  el('.review').onclick=()=>finish(items)
  update()
  return {place,update}
}
