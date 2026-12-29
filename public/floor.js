import * as T from 'three'

// The middle of the street between the building fronts, from west to east:
// x, z and half the width of the middle band. All in metres.
export const middle=[[-184,-47.7,1.7],[-172,-46.1,1.7],[-160,-43.3,1.7],[-148,-39.1,1.8],[-136,-34.2,2.2],[-124,-29.6,2.5],[-112,-25.5,2.9],[-100,-22.1,3.2],[-88,-20.1,3.1],[-76,-19.6,2.6],[-64,-19.3,2],[-52,-18.3,1.8],[-40,-16.4,1.8],[-28,-14.2,1.9],[-16,-12.2,1.9],[-4,-10.1,1.8],[8,-7.3,1.9],[20,-3.1,2.3],[32,1.6,3.2],[44,5.3,3.8],[56,7.6,4.1],[68,9.5,4.2],[80,11.4,4.3],[92,13.5,4.4],[104,15.7,4.6],[116,17.8,4.6],[128,19.6,4.6],[140,20.9,4.2],[152,22,3.7],[164,22.9,3.1],[176,23.8,2.9],[188,24.5,2.9]]
export const from=-212,length=425

// One texel per metre: z of the middle, its slope, distance walked, half width.
export function course(){
  const curve=new T.CubicInterpolant(middle.map(p=>p[0]),middle.flatMap(p=>p.slice(1)),2)
  const first=middle[0][0],last=middle.at(-1)[0],data=new Float32Array(length*4)
  const at=x=>[...curve.evaluate(Math.max(first,Math.min(last,x)))]
  const tilt=(at(first+1)[0]-at(first)[0]),end=at(last)[0]-at(last-1)[0]
  const z=x=>at(x)[0]+Math.min(0,x-first)*tilt+Math.max(0,x-last)*end
  let run=0
  for(let i=0;i<length;i++){
    const x=from+i,slope=(z(x+1)-z(x-1))/2
    if(i)run+=Math.hypot(1,z(x)-z(x-1))
    data.set([z(x),slope,run,at(x)[1]],i*4)
  }
  return data
}

export function floorCourse(){
  const t=new T.DataTexture(course(),length,1,T.RGBAFormat,T.FloatType)
  t.needsUpdate=true
  return t
}

// One stone throughout. Soft fans in the middle, plain pavers on both sides and
// a flat band between them, which also gives a line to follow with a cane.
export const floorShader=`
  float step_=clamp(p.x-(${from}.),0.,${length-2}.);
  vec4 way=mix(texelFetch(course,ivec2(int(step_),0),0),texelFetch(course,ivec2(int(step_)+1,0),0),fract(step_));
  float lean=1./sqrt(1.+way.y*way.y),off=p.y-way.x;
  vec2 along_=vec2(way.z+off*way.y*lean,off*lean);
  vec3 fans=texture2D(floorGrain,along_.yx/4.8).rgb,pavers=texture2D(floorGrain,along_/4.8).rgb;
  float gap=abs(along_.y)-way.w,soft=fwidth(gap);
  float slab=abs(fract(along_.x/.6)-.5)*.6;
  vec3 stone=mix(vec3(.735,.65,.545)*fans.r,vec3(.705,.605,.49)*pavers.g,smoothstep(-soft,soft,gap))*1.4167;
  vec3 band=vec3(.665,.578,.478)*(1.-.16*smoothstep(.294-soft,.298,slab));
  stone=mix(stone,band,smoothstep(-soft,soft,gap)*(1.-smoothstep(.4-soft,.4+soft,gap)));
  stone*=1.+weather*.24+(aggregate-.5)*.14;
  float pit=1.-smoothstep(.05,.14,distance(surface,vec3(105.,86.,62.)/255.));
  albedo=mix(albedo,pow(stone,vec3(2.2)),(1.-tar)*(1.-pit)*newFloor);
`
