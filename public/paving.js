import * as T from 'three'

// The surface plan stores two 200 m strips one above the other. Grain is
// sampled in metres, independently of the plan's five-centimetre pixels.
export function streetPaving(material,render){
  const loader=new T.TextureLoader()
  const plan=loader.load('/surfaces.png',render)
  const grain=loader.load('/grain.png',render)
  plan.flipY=grain.flipY=false
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  plan.anisotropy=grain.anisotropy=8
  let future=0
  material.userData.setFuture=value=>{future=value?1:0;if(material.userData.futureUniform)material.userData.futureUniform.value=future;render()}
  material.onBeforeCompile=shader=>{
    shader.uniforms.streetPlan={value:plan}
    shader.uniforms.surfaceGrain={value:grain}
    shader.uniforms.futureHighStreet={value:0}
    material.userData.futureUniform=shader.uniforms.futureHighStreet
    shader.uniforms.futureHighStreet.value=future
    shader.fragmentShader='uniform sampler2D streetPlan, surfaceGrain; uniform float futureHighStreet;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 p=(vMapUv-.5)*vec2(424.,216.);
      float row=p.y-.225*p.x+32.;
      vec2 sheet=vec2(p.x/200.,row/112.);
      vec2 uv=sheet+vec2(1.-step(0.,p.x),.5*step(0.,p.x));
      vec3 surface=textureGrad(streetPlan,uv,dFdx(sheet),dFdy(sheet)).rgb;
      float asphalt=1.-smoothstep(.02,.12,distance(surface,vec3(80.,84.,90.)/255.));
      float roadPaint=step(.61,min(surface.r,surface.g))*step(.64,surface.b);
      float yellowPaint=1.-smoothstep(.1,.2,distance(surface,vec3(212.,184.,107.)/255.));
      float futurePaving=max(max(asphalt,roadPaint),yellowPaint)*futureHighStreet;
      surface=mix(surface,vec3(.52,.51,.49),futurePaving);
      float inPlan=step(abs(p.x),199.97)*step(abs(row-28.),27.97);
      float weight=inPlan*smoothstep(.035,.22,max(surface.r,surface.b));
      // Clay blocks turn 45 degrees to the direction of the footway.
      float angle=p.x < -72. ? .32 : p.x < 32. ? .19 : p.x < 57. ? .49 : p.x < 121. ? .2 : -.09;
      float c=cos(angle),s=sin(angle);
      mat2 along=mat2(c,-s,s,c);
      mat2 parquet=mat2(.707107,.707107,-.707107,.707107)*along;
      vec2 tile=p/4.8,dx=dFdx(tile),dy=dFdy(tile);
      float brick=textureGrad(surfaceGrain,parquet*tile,parquet*dx,parquet*dy).r;
      float sett=textureGrad(surfaceGrain,along*tile,along*dx,along*dy).g;
      float aggregate=texture2D(surfaceGrain,p/4.8).b;
      float chips=texture2D(surfaceGrain,p/2.7).b-.5;
      float weather=texture2D(surfaceGrain,p/54.).b-.5;
      float clay=1.-smoothstep(.02,.13,distance(surface,vec3(145.,111.,96.)/255.));
      float granite=1.-smoothstep(.02,.105,distance(surface,vec3(137.,134.,130.)/255.));
      float tar=1.-smoothstep(.02,.12,distance(surface,vec3(80.,84.,90.)/255.));
      float grain=(aggregate-.5)*(.38+.72*tar)+weather*.38+chips*tar*1.45;
      grain+=clay*(brick-.50)*1.23+granite*(sett-.50)*1.13;
      vec3 albedo=pow(surface*max(.42,1.+grain),vec3(2.2));
      diffuseColor.rgb=mix(diffuseColor.rgb,albedo,weight);
    `)
  }
}
