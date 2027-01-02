import {compact,mobileImage} from './mobile.js'
import * as T from 'three'
// Lays loose brushwork over a material. survey/oil.py paints the photographs, the sky and strokes.jpg.
// In strokes.jpg red is light and dark, green the ridges of paint and blue warm and cool. Mid grey changes nothing.
export const strokes=new T.Texture()
strokes.wrapS=strokes.wrapT=T.RepeatWrapping
strokes.anisotropy=4
new T.ImageLoader().loadAsync(compact?mobileImage('/oil/strokes.jpg'):'/oil/strokes.jpg').then(image=>{strokes.image=image;strokes.needsUpdate=true}).catch(()=>{})

const vertex=own=>`
  #include <project_vertex>
  vec4 oilAt=vec4(transformed,1.);
  #ifdef USE_INSTANCING
    oilAt=instanceMatrix*oilAt;
  #endif
  vOil=${own?'transformed*1.6':'(modelMatrix*oilAt).xyz'};
`
const before=`
  vec3 oilWay=abs(normalize(cross(dFdx(vOil),dFdy(vOil))));
  vec2 oilUv=oilWay.y>.62?vOil.xz:oilWay.x>oilWay.z?vOil.zy:vOil.xy;
  // Strokes grow with distance, so that the far end of the street is painted too.
  float oilFar=max(0.,log2(length(vViewPosition)/7.)),oilStep=floor(oilFar);
  vec2 oilX=dFdx(oilUv),oilY=dFdy(oilUv);
  float oilA=exp2(-oilStep)/2.6,oilB=oilA*.5;
  vec3 oil=mix(textureGrad(strokes,oilUv*oilA,oilX*oilA,oilY*oilA).rgb,
               textureGrad(strokes,oilUv*oilB+.37,oilX*oilB,oilY*oilB).rgb,smoothstep(.3,.9,oilFar-oilStep))-.5;
`
const after=strength=>`
  {
    float grey=dot(outgoingLight,vec3(.3,.55,.15));
    outgoingLight=max(vec3(0.),mix(vec3(grey),outgoingLight,1.14));
    outgoingLight*=1.+${strength}*(oil.r*.85+oil.g*.42);
    outgoingLight*=1.+${strength}*oil.b*vec3(.42,.06,-.45);
  }
  #include <opaque_fragment>
`
// own: strokes move with the object, for people. strength: less for pictures that are already painted.
export function oil(material,{own=false,strength=1}={}){
  if(material.oiled||material.isMeshBasicMaterial)return material
  material.oiled=true
  const first=material.onBeforeCompile,key=material.customProgramCacheKey()
  material.onBeforeCompile=(shader,renderer)=>{
    first.call(material,shader,renderer)
    shader.uniforms.strokes={value:strokes}
    shader.vertexShader='varying vec3 vOil;\n'+shader.vertexShader.replace('#include <project_vertex>',vertex(own))
    // Patterns drawn by the page lose their ruler-straight lines.
    const drawn=!material.userData.straightBays&&/\bvUv\b/.test(shader.fragmentShader)
    if(drawn)shader.fragmentShader=shader.fragmentShader.replace(/\bvUv\b/g,'oilPattern')
    shader.fragmentShader='varying vec3 vOil;\nuniform sampler2D strokes;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',before+(drawn?'vec2 oilPattern=vUv+oil.rb*(vUv.y>2999.?.02:.06);\n':'')+'#include <map_fragment>')
      .replace('#include <opaque_fragment>',after(strength.toFixed(2)))
  }
  material.customProgramCacheKey=()=>key+'oil'+own+strength
  return material
}
export function oilAll(root){
  root.traverse(m=>{if(m.material)oil(m.material,{strength:m.material.userData.straightBays?.18:m.name==='Ground'?.1:m.name?.startsWith('Photo')?.22:1})})
}
export function oilSky(done){
  const sky=new T.TextureLoader().load('/oil/sky.jpg',done)
  sky.mapping=T.EquirectangularReflectionMapping
  sky.colorSpace=T.SRGBColorSpace
  return sky
}
