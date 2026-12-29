import {player} from './broadcast.js'
import {topics} from './topics.js'

export const walkStops=topics.filter(t=>['project-music','project-heritage','project-arts','project-evening','project-terraces'].includes(t.id))
  .sort((a,b)=>a.point[0]-b.point[0])
export const londonTime=timestamp=>new Date(timestamp).toLocaleString('en-GB',{
  timeZone:'Europe/London',weekday:'short',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZoneName:'short'
})
export function meetingState(meeting,now=Date.now()){
  if(!meeting)return 'Self-guided'
  if(meeting.cancelled)return 'Cancelled'
  if(now<meeting.start)return 'Upcoming'
  if(now>=meeting.start+meeting.minutes*60000)return 'Ended'
  return 'Live'
}
export function stopAt(meeting,now=Date.now()){
  return meetingState(meeting,now)==='Live'?Math.floor((now-meeting.start)*walkStops.length/(meeting.minutes*60000)):-1
}
export function startWalk({row,arrive,leave,discuss,available}){
  const panel=document.getElementById('guided')
  const link=document.createElement('button')
  const name=document.createElement('strong')
  const previous=document.createElement('button'),next=document.createElement('button')
  const exit=document.createElement('button'),catchUp=document.createElement('button')
  const meeting=row?.meeting
  let index=Math.max(stopAt(meeting),0)
  const state=()=>meetingState(meeting)
  let removePlayer
  function display(){
    const stop=walkStops[index]
    name.textContent=state()+' · '+(index+1)+'/'+walkStops.length+' · '+stop.place
    previous.disabled=index===0
    next.disabled=index===walkStops.length-1
    const live=stopAt(meeting)
    if(live>=0)removePlayer??=player(panel,row.id)
    else if(removePlayer){removePlayer();removePlayer=null}
    catchUp.hidden=live<0||index===live
    if(!catchUp.hidden)catchUp.textContent='Join group at '+walkStops[live].place
    link.hidden=!available(row?.id||stop.id)
  }
  function go(i){
    index=i
    const [x,z,X,Z]=walkStops[index].view
    arrive(x,z,X,Z)
    display()
  }
  link.textContent=row?'Meeting chat':'Discuss'
  link.onclick=()=>discuss(row?.id||walkStops[index].id)
  previous.textContent='Back'
  next.textContent='Next'
  previous.onclick=()=>go(index-1)
  next.onclick=()=>go(index+1)
  catchUp.onclick=()=>{const i=stopAt(meeting);if(i>=0)go(i)}
  exit.textContent='End tour'
  exit.onclick=leave
  panel.replaceChildren(name,previous,next,link,exit,catchUp)
  panel.hidden=false
  go(index)
  const timer=setInterval(display,5000)
  return ()=>{clearInterval(timer);removePlayer?.();panel.hidden=true;panel.replaceChildren()}
}
