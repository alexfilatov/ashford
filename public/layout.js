// The same dimensions and limits are used for placement and server validation.
export const furniture={
  bench:{name:'Bench',radius:1.05},
  tree:{name:'Tree',radius:1.25},
  table:{name:'Café table',radius:1.3},
  planter:{name:'Planter',radius:.8},
  rack:{name:'Cycle stand',radius:.7}
}
export const maxItems=8
export function layoutError(items){
  if(!Array.isArray(items)||!items.length||items.length>maxItems)return 'Place one to eight objects.'
  for(const [i,item] of items.entries()){
    if(!item||!Object.hasOwn(furniture,item.kind)||typeof item.kind!=='string')return 'Choose an object from the list.'
    const {x,z,angle,kind}=item
    if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>210||Math.abs(z)>106||
       !Number.isInteger(angle)||angle<0||angle>=360)return 'Keep objects in the High Street model.'
    for(const other of items.slice(0,i)){
      const d=Math.hypot(other.x-x,other.z-z)
      if(d>18)return 'Keep this layout together within 18 metres.'
      if(d<furniture[kind].radius+furniture[other.kind].radius)return 'Leave more room between objects.'
    }
  }
}
export function describe(items){
  return Object.entries(furniture).flatMap(([kind,{name}])=>{
    const n=items.filter(item=>item.kind===kind).length
    return n?[n+' × '+name]:[]
  }).join(' · ')
}
