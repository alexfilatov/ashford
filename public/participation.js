// Editorial poll options are stored by index. Never reorder a live poll.
export const polls={
  'project-evening':['Yes, most Fridays','Occasionally','Probably not','It depends on the offer'],
  'project-music':['Local bands','Acoustic sessions','Choirs and brass bands','Quiet evenings'],
  'project-access':['Pedestrian hours every day','Try weekends first','Keep current access','I need more information']
}
export const stages=['Proposed','In discussion','Visualised','Submitted','Under review','Approved','Completed','On hold']
export const stage=row=>row.updates?.at(-1)?.stage||'Proposed'
export const activity=row=>Math.max(row.created||0,row.replies.at(-1)?.created||0,row.updates?.at(-1)?.created||0)
export const following=row=>{
  try{return localStorage.getItem('following:'+row.id)!==null}
  catch{return false}
}
export const unread=row=>following(row)&&activity(row)>Number(localStorage.getItem('following:'+row.id))
export function markRead(row){
  localStorage.setItem('following:'+row.id,String(activity(row)))
}
