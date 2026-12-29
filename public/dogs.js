import * as T from 'three'

// Dogs with their people, water, bins and lead posts. They stand beside existing
// seats or towards the sides, clear of the route along the middle.
// Dogs: x, z, heading, pose, coat, size, floppy ears.
const gold='#c08a4c',black='#2b2725',cream='#e4d2b0',brown='#7a4e32',grey='#8d8a86',rust='#a5552c'
export const dogs=[
  [46.1,3.5,.5,'lie',gold,1,true],
  [61.9,5.6,.2,'sit',black,.95,true],
  [96.3,9.9,1.3,'sit',cream,.62,true],
  [102.5,23.9,2.6,'lie',brown,.7,true],
  [119.2,26.8,2.9,'sit',rust,.6,false],
  [30.4,2.9,2.9,'lie',grey,.95,true],
  [-97.6,-15.1,3,'lie',cream,.75,true],
  [146.4,26.8,3.2,'lie',black,.65,false]
]
// People standing with a dog on a lead: x, z, heading, shirt, coat, size.
export const walkers=[
  [110.5,12.4,.5,'#34716c',gold,.95],
  [51,11.4,1.4,'#a34449',rust,.62],
  [-117.5,-24.5,1.9,'#566984',black,.9],
  [152,18,-1.4,'#6b4258',cream,.7]
]
export const bowls=[[91.4,4.6],[53.6,13.4],[112.8,25.2],[-90.6,-13.6],[147.8,17.4]]
export const bins=[[79.6,6.6],[128,14.2],[36.6,-1.2],[-104.5,-17.6]]
export const posts=[[31.8,-4.6],[107.5,6.6],[122.4,26.6],[-119.6,-23.2]]

export function dogFriendly({root,ground,base,put,box,round,ball,obstacles}){
  const iron='#26312f',brass='#cc9a58',stone='#b9a68c',dark='#211b19'
  const ring=new T.TorusGeometry(.5,.09,6,16)
  function site(x,z,r,a=0){
    base(x,ground(x,z),z,a)
    obstacles.push([x,z,r])
  }
  // A dog facing +z in the current frame. One unit is a Labrador, 0.6 a terrier.
  function dog(pose,coat,k,floppy,dz=0){
    const add=(shape,col,x,y,z,w,h,d,rx=0,rz=0)=>put(shape,col,x*k,y*k,z*k+dz,w*k,h*k,d*k,rx,rz)
    const shade='#'+new T.Color(coat).multiplyScalar(.72).getHexString()
    const [hx,hy,hz]={stand:[0,.66,.4],sit:[0,.76,.17],lie:[.03,.36,.43]}[pose]
    if(pose==='stand'){
      add(ball,coat,0,.44,-.03,.25,.27,.7)
      add(ball,coat,0,.45,.2,.26,.32,.3)
      add(ball,coat,0,.56,.31,.16,.3,.2,.5)
      for(const x of [-.075,.075]){
        for(const z of [-.27,.23]){
          add(ball,coat,x,.31,z,.1,.3,.13)
          add(round,coat,x,.16,z,.055,.32,.06)
          add(ball,shade,x,.025,z+.025,.075,.05,.11)
        }
      }
      add(ball,coat,0,.56,-.43,.06,.34,.06,-.75)
    }else if(pose==='sit'){
      add(ball,coat,0,.36,-.07,.27,.62,.31,.42)
      add(ball,coat,0,.6,.09,.18,.3,.2,.2)
      for(const x of [-.12,.12])add(ball,coat,x,.15,-.12,.15,.27,.34)
      for(const x of [-.065,.065]){
        add(round,coat,x,.21,.13,.06,.42,.06)
        add(ball,shade,x,.025,.16,.08,.05,.12)
        add(ball,shade,x*1.9,.025,.06,.08,.05,.17)
      }
      add(ball,coat,.05,.05,-.37,.06,.06,.3,0,.2)
    }else{
      add(ball,coat,0,.16,-.08,.32,.3,.74)
      add(ball,coat,0,.24,.24,.21,.3,.27,.45)
      for(const x of [-.14,.14])add(ball,coat,x,.12,-.25,.13,.22,.32)
      for(const x of [-.09,.09]){
        add(ball,coat,x,.05,.36,.075,.08,.36)
        add(ball,shade,x,.04,.53,.08,.06,.1)
      }
      add(ball,coat,.13,.045,-.5,.06,.06,.32,0,.1)
    }
    add(ball,coat,hx,hy,hz,.2,.19,.23)
    add(ball,coat,hx,hy-.035,hz+.13,.105,.09,.17)
    add(ball,dark,hx,hy-.01,hz+.212,.045,.035,.03)
    for(const s of [-1,1]){
      add(ball,dark,hx+s*.052,hy+.03,hz+.095,.027,.03,.02)
      if(floppy)add(ball,shade,hx+s*.1,hy-.01,hz-.02,.045,.17,.1,0,s*.2)
      else add(ball,shade,hx+s*.065,hy+.12,hz-.03,.06,.14,.04,0,-s*.15)
    }
    add(ring,'#a8322e',hx,hy-.11,hz-.09,.2,.2,.2,1.25)
    return [hx*k,(hy-.12)*k,(hz-.14)*k+dz]
  }
  function person(shirt,n){
    const skin=['#d19470','#905137','#e8b38a','#c28258'][n%4],hair=['#39241d','#231f22','#83553b','#ada7a2'][n%4]
    for(const s of [-1,1]){
      put(ball,'#273243',s*.1,.62,0,.19,.58,.22)
      put(ball,'#273243',s*.1,.29,0,.14,.5,.16)
      put(ball,iron,s*.1,.05,.05,.13,.1,.29)
    }
    put(ball,shirt,0,1.13,0,.46,.68,.32)
    put(ball,shirt,-.24,1.12,0,.14,.56,.15,0,-.12)
    put(ball,skin,-.28,.84,.02,.09,.13,.09)
    put(ball,shirt,.24,1.2,.08,.14,.36,.15,-.5,.1)
    put(ball,shirt,.24,1.04,.25,.12,.13,.3)
    put(ball,skin,.24,1.04,.41,.09,.09,.1)
    put(round,skin,0,1.46,0,.12,.16,.12)
    put(ball,skin,0,1.62,.02,.26,.32,.28)
    put(ball,hair,0,1.69,-.02,.29,.25,.29)
    if(n%2)put(ball,hair,0,1.52,-.1,.27,.34,.15)
    for(const s of [-1,1])put(ball,dark,s*.055,1.64,.15,.022,.022,.015)
  }
  // Pads and toes on a round enamel sign, facing +z.
  function paw(y,z){
    put(round,'#16382f',0,y,z,.34,.025,.34,Math.PI/2)
    put(ball,cream,0,y-.035,z+.016,.13,.1,.012)
    for(const [x,h] of [[-.082,.028],[-.03,.074],[.03,.074],[.082,.028]])put(ball,cream,x,y+h,z+.016,.045,.06,.012)
  }
  for(const [x,z,a,pose,coat,k,floppy] of dogs){
    site(x,z,.5*k+.1,a)
    dog(pose,coat,k,floppy)
  }
  walkers.forEach(([x,z,a,shirt,coat,k],n)=>{
    site(x,z,.4,a)
    person(shirt,n)
    // The lead hangs from the right hand to the collar, both at x = .24.
    base(x+.24*Math.cos(a),ground(x,z),z-.24*Math.sin(a),a)
    const [,y,far]=dog('stand',coat,k,true,1.05),dy=y-1.02,dz=far-.42
    put(round,'#a8322e',0,1.02+dy/2,.42+dz/2,.018,Math.hypot(dy,dz),.018,Math.atan2(dz,dy))
    obstacles.push([x+.24*Math.cos(a)+1.05*Math.sin(a),z-.24*Math.sin(a)+1.05*Math.cos(a),.5*k])
  })
  for(const [x,z] of bowls){
    site(x,z,.42,-.15)
    put(round,stone,0,.07,0,.56,.14,.56)
    put(round,'#8d7c66',0,.141,0,.46,.006,.46)
    put(round,'#7fb2c4',0,.146,0,.42,.006,.42)
    put(round,iron,0,.45,-.33,.045,.9,.045)
    paw(.95,-.3)
  }
  for(const [x,z] of bins){
    site(x,z,.42,-.15)
    put(box,iron,0,.47,0,.42,.86,.36)
    put(box,brass,0,.91,0,.45,.035,.39)
    put(box,dark,0,.76,.183,.25,.055,.012)
    paw(.46,.185)
  }
  for(const [x,z] of posts){
    site(x,z,.3,-.15)
    put(round,iron,0,.42,0,.09,.84,.09)
    put(ball,brass,0,.87,0,.12,.12,.12)
    for(const s of [-1,1])put(ring,brass,s*.095,.62,0,.13,.13,.13)
    paw(.33,.05)
  }
}
