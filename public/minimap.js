// North-up plan of the 1 km map, one pixel per metre, drawn once and reused at every zoom.
const originX=-1093.25,originZ=-1025.96,size=2016
export function plan({layers,buildings,core}){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const c=canvas.getContext('2d')
  c.fillStyle='#dfe5d6'
  c.fillRect(0,0,size,size)
  c.translate(-originX,-originZ)
  c.lineJoin=c.lineCap='round'
  const trace=points=>points.forEach(([x,z],i)=>i?c.lineTo(x,z):c.moveTo(x,z))
  function draw(kind,colour,width){
    c.fillStyle=c.strokeStyle=colour
    c.lineWidth=width||1
    for(const points of layers[kind]||[]){
      c.beginPath()
      trace(points)
      if(width)c.stroke()
      else c.fill()
    }
  }
  draw('green','#b3cd9f')
  draw('parking','#d3d3cb')
  draw('water','#8fbdc9')
  draw('river','#8fbdc9',7)
  draw('stream','#8fbdc9',3)
  const roads={service:4,residential:7,unclassified:7,tertiary:8,primary:10,primary_link:7,trunk:11,motorway_link:9,motorway:14}
  for(const kind of ['footway','cycleway','path','steps','track'])draw(kind,'#f3efe3',2)
  for(const [kind,width] of Object.entries(roads))draw(kind,'#fffdf6',width)
  draw('pedestrian','#f6dcae',7)
  draw('rail','#7d8782',2)
  c.fillStyle='#b9ae9b'
  for(const rings of [...buildings.map(row=>row[2]),...core.map(ring=>[ring])]){
    c.beginPath()
    rings.forEach(ring=>{trace(ring);c.closePath()})
    c.fill('evenodd')
  }
  return canvas
}

// Draw the plan around x,z. turn rotates it so that the walker's view points up.
export function paint(canvas,image,{x,z,scale,turn=0,ideas=[],people=[],me,facing=0}){
  const ratio=Math.min(devicePixelRatio,2),w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
    canvas.width=Math.round(w*ratio)
    canvas.height=Math.round(h*ratio)
  }
  const c=canvas.getContext('2d')
  c.setTransform(ratio,0,0,ratio,0,0)
  c.fillStyle='#dfe5d6'
  c.fillRect(0,0,w,h)
  c.translate(w/2,h/2)
  c.save()
  c.rotate(turn)
  c.scale(scale,scale)
  c.drawImage(image,originX-x,originZ-z)
  c.restore()
  const place=(a,b)=>{
    const X=(a-x)*scale,Z=(b-z)*scale
    return [X*Math.cos(turn)-Z*Math.sin(turn),X*Math.sin(turn)+Z*Math.cos(turn)]
  }
  c.lineWidth=2
  for(const [a,b] of ideas){
    c.beginPath()
    c.arc(...place(a,b),5.5,0,7)
    c.fillStyle='#ffbf58'
    c.fill()
    c.strokeStyle='#143937'
    c.stroke()
  }
  for(const [a,b] of people){
    c.beginPath()
    c.arc(...place(a,b),6,0,7)
    c.fillStyle='#2b62a8'
    c.fill()
    c.strokeStyle='#fffdf6'
    c.stroke()
  }
  if(!me)return
  c.translate(...place(...me))
  c.rotate(turn-facing)
  c.beginPath()
  c.moveTo(0,-10);c.lineTo(7.5,8);c.lineTo(0,4);c.lineTo(-7.5,8)
  c.closePath()
  c.fillStyle='#134f44'
  c.strokeStyle='#fffdf6'
  c.lineWidth=5
  c.stroke()
  c.fill()
}
