import {plantTrees} from './trees.js'

// All positions are in the survey's X/Z plane. Keep the central route open.
export function garden({seated,root,ground,put,base,obstacles,box,round,ball,lit,illuminate}){
  const iron='#233433',wood='#c68652',brass='#cc9a58'
  function site(x,z,r,a=-.13){
    base(x,ground(x,z),z,a)
    obstacles.push([x,z,r])
  }
  root.userData.trees=[[55,2,6.2],[63,3,6.8],[71,4,6.4],[44,-.1,6.5]]
  plantTrees(root,ground)
  for(const [x,z] of root.userData.trees){
    site(x,z,.63)
    put(round,iron,0,.035,0,1.4,.07,1.4)
    put(round,'#614839',0,.075,0,1.23,.04,1.23)
  }
  function seat(w){
    for(let i=-2;i<=2;i++)put(box,wood,0,.46,.11*i,w,.058,.094)
    for(let i=0;i<4;i++)put(box,wood,0,.61+i*.115,-.23-i*.018,w,.097,.048,-.16)
    for(const s of [-1,1]){
      const x=s*(w/2-.11)
      put(box,iron,x,.52,-.24,.06,1,.06,-.12)
      put(box,iron,x,.34,.19,.06,.68,.06)
      put(box,iron,x,.68,0,.07,.06,.56)
    }
  }
  for(const [x,z,a=-.13] of [[42,2],[46,2.5],[55,3.6],[59,1.5,3],[63,4.6],[67,2.5,3],[71,5.6],[75,4.3],[95,9.5,1.2]]){
    site(x,z,.72,a)
    seat(2.2)
    if([46,55,63,71,95].includes(x)){
      for(const s of [-1,1]){
        base(x+s*.44*Math.cos(a),ground(x,z),z-s*.44*Math.sin(a),a-s*.38)
        seated()
      }
    }
    for(const s of [-1,1])obstacles.push([x+s*.85*Math.cos(a),z-s*.85*Math.sin(a),.57])
  }
  for(const [x,z] of [[59,4],[67,5]]){
    site(x,z,.75)
    put(round,iron,0,.4,0,.23,.8,.23)
    put(box,wood,0,.79,0,.92,.08,.92)
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      const u=(i-3.5)*.099,v=(j-3.5)*.099
      put(box,(i+j)%2?iron:'#fce3be',u,.835,v,.099,.012,.099)
      if(j===1||j===6||j===0||j===7){
        const col=j<4?'#fff3df':'#643727',h=j===1||j===6?.065:.105
        put(round,col,u,.84+h/2,v,.044,h,.044)
        put(ball,col,u,.84+h,v,.058,.06,.058)
      }
    }
    for(const s of [-1,1]){
      site(x+s*.93,z+s*.12,.58,-.13-s*Math.PI/2)
      seat(.62)
      if(x===67)seated()
    }
  }
  for(const [x,z] of [[40,1.7],[48,2.8],[53.3,3.4],[56.7,3.8],[61.3,4.4],[64.7,4.8],[69.3,5.4],[72.7,5.8],[76.7,4.5],[64,15.6],[85,20],[96,11]]){
    site(x,z,.63)
    put(box,iron,0,.29,0,1.04,.58,.61)
    put(box,brass,0,.54,0,1.06,.045,.63)
    for(let i=0;i<24;i++){
      const u=(i%6-2.5)*.17,v=(Math.floor(i/6)-1.5)*.14,h=.61+.16*Math.sin(i*13+x)
      put(ball,i%2?'#507339':'#324c32',u,h,v,.34,.39,.32)
      put(ball,['#dd5e73','#fff3d4','#ae73b4'][i%3],u,h+.19,v,.135,.105,.14)
    }
  }
  for(const [x,z] of [[46,.7],[55,.8],[63,1.8],[71,2.8],[75,6.6],[64,16.9],[85,21.3],[94,7]]){
    site(x,z,.4)
    illuminate(x,z)
    put(round,iron,0,1.56,0,.096,3.12,.096)
    put(round,iron,0,.32,0,.23,.64,.23)
    put(round,brass,0,2.95,0,.16,.09,.16)
    put(box,'#ffe2a4',0,3.32,0,.32,.53,.32,0,0,lit)
    for(const u of [-.17,.17])for(const v of [-.17,.17])put(box,iron,u,3.32,v,.028,.55,.028)
    for(const y of [3.04,3.6])put(box,iron,0,y,0,.45,.06,.45)
    put(ball,iron,0,3.62,0,.43,.31,.43)
    put(ball,brass,0,3.81,0,.085,.125,.085)
  }
  // An acoustic duo on the raised bandstand and a soloist by the fountain.
  for(const [x,z,a,lift,guitar] of [[-86.5,-17.25,-1.8,.5,true],[-86,-19.55,-1.8,.5,false],[92.6,10.9,-1.7,0,true]]){
    site(x,z,.59,a)
    base(x,ground(x,z)+lift,z,a)
    const skin=guitar?'#bd805d':'#e1ac82',shirt=guitar?'#34716c':'#a34449'
    for(const s of [-1,1]){
      put(ball,iron,s*.12,.48,0,.2,.97,.23)
      put(ball,iron,s*.12,.07,.05,.21,.14,.36)
      put(ball,shirt,s*.23,1.2,.09,.17,.48,.18,-.46)
      put(ball,skin,s*.23,1.1,.25,.13,.14,.14)
    }
    put(ball,shirt,0,1.18,0,.53,.72,.36)
    put(ball,skin,0,1.62,0,.31,.39,.33)
    put(ball,iron,0,1.73,-.045,.34,.26,.34)
    if(guitar){
      put(ball,wood,-.15,1,.24,.46,.48,.16)
      put(ball,wood,.09,1.08,.24,.34,.36,.16)
      put(ball,iron,0,1.05,.321,.13,.13,.018)
      put(box,'#563324',.41,1.18,.27,.72,.075,.058,0,.31)
      put(box,brass,.78,1.30,.27,.15,.11,.07,0,.31)
    }else{
      put(round,iron,0,.79,.32,.032,1.58,.032)
      put(ball,iron,0,1.58,.26,.09,.09,.22)
    }
    illuminate(x,z)
  }
}
