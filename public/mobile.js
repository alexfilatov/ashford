export const compact=typeof matchMedia==='function'&&(matchMedia('(pointer:coarse)').matches||navigator.deviceMemory<=4)
export const folders=['street','oil','photos','row83','row98','row21','row46','repairs','church-row','parade','corners','side-streets','new-street','castle','rents','upper','frontages','comparisons']
export function mobileImage(path){
  if(!path.startsWith('/')||!path.endsWith('.jpg'))return path
  const [,folder,file]=path.split('/')
  if(folders.includes(folder)&&path==='/'+folder+'/'+file)
    return '/vendor/mobile'+path.slice(0,-4)+'.webp'
  return path
}
export const modelPath=compact?'/vendor/mobile/ashford.glbz':'/ashford.glbz'

// The GLB and the survey overlays share photos across multiple walls.
// Index each texture by all of its wall centres once per scene addition.
export function photoQueue(){
  const waiting=new Map()
  let active=0,near=[]
  function pump(){
    while(active<5&&near.length){
      const entry=near.shift()
      waiting.delete(entry.source)
      active++
      entry.start(()=>{active--;pump()})
    }
  }
  function defer(texture,start){
    waiting.set(texture.source,{source:texture.source,start,points:[]})
  }
  function index(root){
    lastCount=undefined
    root.updateMatrixWorld(true)
    for(const item of waiting.values())item.points=[]
    root.traverse(mesh=>{
      const item=waiting.get(mesh.material?.map?.source)
      if(!item||!mesh.geometry)return
      const g=mesh.geometry
      if(!g.boundingSphere)g.computeBoundingSphere()
      item.points.push(g.boundingSphere.center.clone().applyMatrix4(mesh.matrixWorld))
    })
  }
  let lastX,lastZ,lastRange,lastCount
  function update(x,z,distance){
    const range=distance>450?0:Math.max(65,distance*.9)
    if(!waiting.size||lastCount===waiting.size&&Math.hypot(x-lastX,z-lastZ)<4&&Math.abs(range-lastRange)<4)return
    lastX=x;lastZ=z;lastRange=range;lastCount=waiting.size
    near=[]
    for(const entry of waiting.values()){
      entry.distance=Infinity
      for(const p of entry.points)entry.distance=Math.min(entry.distance,Math.hypot(x-p.x,z-p.z))
      if(entry.distance<range)near.push(entry)
    }
    near.sort((a,b)=>a.distance-b.distance)
    pump()
  }
  return {index,update,defer}
}
export const mobilePhotos=compact?photoQueue():null
