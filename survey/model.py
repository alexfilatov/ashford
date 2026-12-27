"""Generate the High Street glTF from prepare.py output. Units are metres."""
import numpy as np, json, struct, io, os, random, math
from math import sin,cos,pi,ceil,hypot
from PIL import Image,ImageDraw,ImageFont,ImageColor
from shapely.geometry import Point,Polygon,LineString
import shapely as sh
from scipy.ndimage import map_coordinates,median_filter
from scipy.spatial import ConvexHull
from collections import defaultdict
from photos import panels,skyline,MARGIN
import roofs
FONTS=os.environ.get('FONTS','/usr/share/fonts/truetype/dejavu')
leaves=random.Random(12)
random.seed(33)
rng=np.random.default_rng(5)
data=json.load(open('survey/input/data.json'))
grid=np.load('survey/input/grid.npz')
terrain=grid['ground']
heights=median_filter(grid['height'],size=2)
def ground(x,z):
 return float(map_coordinates(terrain,[[184.5+z],[379.5+x]],order=1)[0])
def color(c):
 return np.array(ImageColor.getrgb('#'+c))
def noisy(im,n):
 a=np.array(im).astype('int16')
 a+=rng.normal(0,n,(*a.shape[:2],1)).astype('int16')
 return Image.fromarray(a.clip(0,255).astype('uint8'))
# An atlas of illustrative facades. Each label comes from a mapped POI.
atlas=Image.new('RGB',(4096,4096))
styles={}
def facade(name,storeys=3,narrow=False):
 k=(name,storeys if not name else 0,narrow if not name else False)
 if k in styles:return styles[k]
 index=len(styles);styles[k]=index
 assert index<256
 rnd=random.Random(str(k))
 brick=rnd.choice(['a36e55','934f3d','b58769','c09577','ddc6a6','eee2c9','c59b79'])
 signs={'Valeries':('252427','eac082'),'Boots':('183678','ffffff'),'Tesco Express':('154880','ffffff'),'Starbucks':('203d33','ffffff'),'The George Hotel':('39302a','f7e5be'),'Santander':('cf2022','ffffff'),'Holland & Barrett':('245038','ffffff'),'Vision Express':('1c1b20','ffffff'),'Lloyds Bank':('006b45','ffffff'),'Barclays':('f6f6f6','146ba0'),'Iceland':('c3201b','ffffff'),'Greggs':('155291','ffffff')}
 if name in ['The George Hotel','Valeries','Miles & Barr','Haart of Ashford','Skippers','IFIX 4 YOU','Kings barber']:brick='e8dcc6'
 if name=='@church':brick='968b74';storeys=1
 if name=='@kings':brick='e6d7c3';storeys=2
 im=Image.new('RGB',(256,256),'#'+brick)
 d=ImageDraw.Draw(im)
 def rect(x,y,w,h,c):d.rectangle((x,y,x+w-1,y+h-1),'#'+c)
 for y in range(0,256,3):
  for x in range(-(y%2)*4,256,8):
   c=tuple((color(brick)+rnd.randint(-10,8)).clip(0,255))
   d.rectangle((x,y,x+6,y+1),c)
 rect(0,0,256,7,'675448');rect(0,5,256,4,'eee0c6')
 trim='f2e8d4'
 shop=name and not name.startswith('@')
 bottom=167 if shop else 251
 rows=max(1,storeys-int(bool(shop)))
 for j in range(rows):
  y=15+round((bottom-13)*j/rows);h=int((bottom-13)/rows*.73)
  for x in ([108] if narrow else [26,108,190]):
   if name=='@church':
    rect(x-2,y,43,h+3,'afa285');rect(x,y,38,h,'363634')
    d.polygon([(x,y),(x+18,y),(x,y+37)],fill='#968b74')
    d.polygon([(x+20,y),(x+38,y),(x+38,y+37)],fill='#968b74')
    for a in range(8,38,10):rect(x+a,y,2,h,'bbae93')
    continue
   rect(x-3,y-2,45,h+5,'684e3c')
   rect(x,y,39,h,trim)
   rect(x+3,y+3,33,h-6,rnd.choice(['48565a','5b6767','324349','736858']))
   rect(x+3,y+3,33,max(1,h//4),'849093')
   rect(x+18,y,2,h,trim);rect(x,y+h//2,39,3,trim)
   rect(x-5,y+h,49,4,trim);rect(x-5,y-4,49,4,'d9c6ad')
 if shop:
  bg,fg=signs.get(name,(rnd.choice(['213535','2d4741','252f3a','6e3830','45383a','34485c']),'fff8eb'))
  rect(0,163,256,93,bg);rect(0,162,256,4,'e1d4bf');rect(0,191,256,2,'b9a37b')
  for x,w in [(9,92),(109,38),(155,92)]:
   rect(x,196,w,49,'17282c')
   rect(x+2,198,w-4,21,'41525c')
   d.polygon([(x+3,200),(x+w-3,198),(x+w-3,217),(x+3,233)],fill='#627578')
   for i in range(6,w-5,10):
    h=rnd.randrange(3,12)
    rect(x+i,242-h,8,h,rnd.choice(['b79c78','71634a','786a59','4f5350','ba9060']))
   for a in range(8,w-4,14):rect(x+a,200,5,1,'e2cb9d')
   rect(x,242,w,2,'9a8062');rect(x+w//2,196,2,47,bg)
  rect(109,241,38,15,'273738');rect(128,223,2,9,'e6c287')
  label={'Valeries':'VALERIE’S','The George Hotel':'THE GEORGE'}.get(name,name)
  font=FONTS+('/DejaVuSerif.ttf' if name in ['Valeries','The George Hotel'] else '/DejaVuSans-Bold.ttf')
  size=20
  while True:
   f=ImageFont.truetype(font,size)
   if d.textlength(label,font=f)<236 or size<8:break
   size-=1
  d.text((128,178),label,font=f,fill='#'+fg,anchor='mm')
 atlas.paste(noisy(im,3),((index%16)*256,(index//16)*256))
 return index
# Ground colours come from OSM land use and paths. No image tiles are copied.
paving=Image.new('RGB',(4240,2160),'#c1b8a6')
brush=ImageDraw.Draw(paving)
def coords(c):return [(round((x+212)*10),round((z+108)*10)) for x,z in c]
for c in data['green']:brush.polygon(coords(c),'#82915f')
for kind,n,c in data['roads']:
 if kind in ['residential','unclassified','service','primary','secondary','tertiary','living_street']:
  brush.line(coords(c),'#89847e',65 if kind!='service' else 38,joint='curve')
 if kind in ['footway','path','pedestrian','steps']:
  brush.line(coords(c),'#d3c6b2',24 if kind!='pedestrian' else 48,joint='curve')
for kind,n,c in data['roads']:
 if n=='High Street':
  for w,col in [(84,'#a88d7a'),(81,'#d6c8b5'),(76,'#ad9282'),(73,'#bea596')]:brush.line(coords(c),col,w,joint='curve')
for (x,z),h in data['trees']:
 a,b=coords([(x,z)])[0]
 brush.ellipse((a-8,b-8,a+8,b+8),'#665742')
# Stable groups with indexed geometry and a shared material per surface.
groups=defaultdict(lambda:({},[]))
def vertex(group,p,uv):
 table=groups[group][0]
 key=tuple(round(float(k),4) for k in (*p,*uv))
 return table.setdefault(key,len(table))
def face(group,points,uv):
 ids=[vertex(group,p,t) for p,t in zip(points,uv)]
 for i in range(2,len(ids)):groups[group][1].extend((ids[0],ids[i-1],ids[i]))
def solid(c,*pts):
 uv=tuple(color(c))
 face('Detail',pts,[uv]*len(pts))
def roof(ring,plane,base):
 # Texture coordinates run along the eaves and up the slope, in metres. Flat roofs use v below -500.
 a,b,c=plane;g=math.hypot(a,b)
 flat=g<.05
 col=color('74767a') if flat else base
 def uv(x,z):return (x,z-5000) if flat else ((x*b-z*a)/g,1000+(x*a+z*b)/g*math.sqrt(1+g*g))
 for tri in sh.get_parts(sh.constrained_delaunay_triangles(Polygon(ring))):
  pts=sh.geometry.polygon.orient(tri).exterior.coords[:3][::-1]
  face('Roofs',[(x,a*x+b*z+c,z) for x,z in pts],[(*col,*uv(x,z)) for x,z in pts])
def tube(c,x,y,z,r,h,R=None,n=12):
 if R is None:R=r
 def ring(y,r):return [(x+r*cos(a*2*pi/n),y,z+r*sin(a*2*pi/n)) for a in range(n)]
 a,b=ring(y,r),ring(y+h,R)
 solid(c,*b[::-1]);solid(c,*a)
 for i in range(n):solid(c,a[i-1],b[i-1],b[i],a[i])
def block(c,x,y,z,w,h,d):
 a,b=[[(x+i*w/2,Y,z+j*d/2) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]] for Y in [y,y+h]]
 solid(c,*b[::-1]);solid(c,*a)
 for i in range(4):solid(c,a[i-1],b[i-1],b[i],a[i])
for z in range(-108,108,2):
 for x in range(-212,212,2):
  q=[(x,z),(x,z+2),(x+2,z+2),(x+2,z)]
  face('Ground',[(u,ground(u,v),v) for u,v in q],[((u+212)/424,(v+108)/216) for u,v in q])
# Match addresses to the street-facing edge of the building containing the mapped point.
buildings=data['buildings']
photos=panels({(id,j):math.dist(a,c[(j+1)%len(c)]) for id,c in buildings for j,a in enumerate(c)})
edges=[]
for i,(id,c) in enumerate(buildings):
 for j,a in enumerate(c):
  b=c[(j+1)%len(c)]
  if math.dist(a,b)>1.9:edges.append((i,j,LineString([a,b])))
fronts=defaultdict(list)
places=[]
for name,p,street,num in data['shops']:
 point=Point(p)
 near=[i for i,(_,c) in enumerate(buildings) if Polygon(c).distance(point)<.2]
 candidates=[e for e in edges if e[0] in near] or edges
 def score(edge):
  i,j,l=edge
  return l.distance(point)+max(0,4-l.length)*.65
 i,j,l=min(candidates,key=score)
 # POIs are inside premises. Prefer their High Street frontage over party walls.
 frontage={'849785170':2,'1342069048':0,'4533731':7,'857781601':1,'380786336':4}.get(buildings[i][0])
 if frontage is not None:
  i,j,l=next(e for e in edges if e[0]==i and e[1]==frontage)
 if l.distance(point)>13:continue
 t=l.project(point,normalized=True)
 fronts[i,j].append((t,name))
 places.append(dict(name=name,point=p,address=(num+' '+street).strip(),osm=buildings[i][0]))
print('POIs',len(places))
for i,(id,outline) in enumerate(buildings):
 if id=='1138024704':continue
 church=id=='312734353'
 poly=Polygon(outline)
 xmin,zmin,xmax,zmax=poly.bounds
 xs,zs=np.meshgrid(np.arange(math.floor(xmin)+.5,xmax,1),np.arange(math.floor(zmin)+.5,zmax,1))
 valid=sh.contains_xy(poly.buffer(-.45),xs,zs)
 vals=heights[(zs+184.5).astype(int),(xs+379.5).astype(int)]
 valid&=(vals>2.6)&(vals<(16 if church else 38))
 samples=np.stack([xs[valid],zs[valid]],axis=1)
 hs=vals[valid]
 if len(samples)<2:
  samples=np.array([poly.representative_point().coords[0]])
  hs=np.array([6.])
 # Photographed walls set the eaves, so they join the fit as heavily weighted heights.
 def profile(j,span):
  # Points along a photographed wall as (edge fraction, height, u, v), start to end.
  a,b=outline[j],outline[(j+1)%len(outline)]
  length=math.dist(a,b)
  start,stop,name,wall,u0,u1=span
  line=skyline(wall)
  us=sorted({*np.linspace(u0,u1,max(2,ceil(stop-start)+1)),*(u for u,_ in line if u0<u<u1)},reverse=True)
  base=ground(*(np.array(a)+(np.array(b)-a)*(1-(start+stop)/2/length)))
  points=[]
  for u in us:
   v=float(np.interp(u,*zip(*line)))
   f=1-(start+(stop-start)*(u-u0)/(u1-u0))/length
   points.append((f,base+wall['height']*(1-v),float(u),v))
  return points
 known=[(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,y) for j,a in enumerate(outline) for b in [outline[(j+1)%len(outline)]]
  for span in photos.get((id,j),[]) for f,y,_,_ in profile(j,span)]
 tops=hs+np.array([ground(*p) for p in samples])
 if known:
  extra=np.array(known)
  samples=np.vstack([samples,extra[:,:2]]);tops=np.append(tops,extra[:,2])
 # Eaves stay off the neighbours and behind photographed walls.
 blocked=[Polygon(c) for k,(_,c) in enumerate(buildings) if k!=i and poly.distance(Polygon(c))<1]
 blocked+=[LineString([a,outline[(j+1)%len(outline)]]).buffer(.6,cap_style='square').difference(poly) for j,a in enumerate(outline) if (id,j) in photos]
 cover=roofs.fit(poly,*samples.T,tops,np.append(np.ones(len(hs)),np.full(len(known),4)),sh.union_all(blocked))
 for j,a in enumerate(outline):
  b=outline[(j+1)%len(outline)]
  length=math.dist(a,b)
  dx,dz=b[0]-a[0],b[1]-a[1]
  def at(t):return a[0]+dx*t,a[1]+dz*t
  rim=roofs.wall(cover,a,b) or [(0,ground(*a)+5,1,ground(*b)+5)]
  def top_at(t):
   s,h,e,H=min(rim,key=lambda r:max(r[0]-t,t-r[2]))
   return h+(H-h)*min(1,max(0,(t-s)/(e-s)))
  labels=sorted(fronts[i,j])
  if labels:
   splits=[0]+[(t[0]+u[0])/2 for t,u in zip(labels,labels[1:])]+[1]
  else:
   n=max(1,round(length/8))
   splits=[k/n for k in range(n+1)]
  sections=[]
  for k,(l,r) in enumerate(zip(splits,splits[1:])):
   if r-l<.0001:continue
   name=labels[k][1] if labels else ('@church' if church else '')
   if name and not church and (r-l)*length>13:
    width=10/length
    m=max(l+width*.5,min(r-width*.5,labels[k][0]))
    for u,v,lab in [(l,m-width*.5,''),(m-width*.5,m+width*.5,name),(m+width*.5,r,'')]:
     if v>u:sections.append((u,v,lab))
   else:sections.append((l,r,name))
  covered=photos.get((id,j),[])
  if covered:
   # Keep generated walls only where no photograph covers the edge.
   ends=[0]+[1-m/length for s in reversed(covered) for m in (s[1],s[0])]+[1]
   sections=[(l,r,next((n for t,n in labels if l-1/length<=t<=r+1/length),'')) for l,r in zip(ends[::2],ends[1::2]) if (r-l)*length>.15]
   for span in covered:
    points=profile(j,span)
    top=min(0,min(v for _,v in skyline(span[3]))-(MARGIN if 'skyline' in span[3] else 0))
    for (s,y,u,v),(t,Y,U,V) in zip(points,points[1:]):
     (x,z),(X,Z)=at(s),at(t)
     # The roof may stand above the photograph where the survey and the picture disagree.
     over=[max(y,top_at(s+(t-s)*.02)),max(Y,top_at(t-(t-s)*.02))]
     if max(over[0]-y,over[1]-Y)>.03:solid('8b7362',(x,y,z),(x,over[0],z),(X,over[1],Z),(X,Y,Z))
     # Rows keep the picture straight where the pavement slopes.
     low,end=ground(x,z)-.065,ground(X,Z)-.065
     for k in range(4):
      quad=[(x,z,low,y,u,v,(k+1)/4),(x,z,low,y,u,v,k/4),(X,Z,end,Y,U,V,k/4),(X,Z,end,Y,U,V,(k+1)/4)]
      face('Photo'+span[2],[(a,h+(b-h)*q,c) for a,c,b,h,_,_,q in quad],
           [(.002+.996*m,(n+(1-n)*q-top)/(1-top)) for *_,m,n,q in quad])
  # Start a new piece of wall where the roof line jumps.
  jumps=[p[2] for p,q in zip(rim,rim[1:]) if abs(p[3]-q[1])>1.2]
  parts=[]
  for l,r,name in sections:
   ends=[l,*(f for f in jumps if l+.6/length<f<r-.6/length),r]
   longest=max(range(len(ends)-1),key=lambda k:ends[k+1]-ends[k])
   parts+=[(s,t,name if k==longest or name.startswith('@') else '') for k,(s,t) in enumerate(zip(ends,ends[1:]))]
  for l,r,name in parts:
   if id=='4533731' and not name:name='@kings'
   mid=at((l+r)/2)
   line=[l,*(f for p in rim for f in (p[0]+1e-6,p[2]-1e-6) if l<f<r),r]
   top=min(top_at(f) for f in line)-.03
   height=top-ground(*mid)
   index=facade(name,max(1,min(5,round(height/3.3))),(r-l)*length<3.6)
   col,row=index%16,index//16
   def uv(t,v):return ((col+.006+.988*(r-t)/(r-l))/16,(row+.006+.988*v)/16)
   cuts=np.linspace(l,r,max(1,ceil((r-l)*length/2))+1)
   baseY=ground(*mid)
   bottom=baseY-.42
   divider=baseY+min(3.35,(top-baseY)*.58)
   for s,t in zip(cuts,cuts[1:]):
    x,z=at(s);X,Z=at(t)
    def panel(lo,hi,v1,v2):
     face('Facades',[(x,lo,z),(x,hi,z),(X,hi,Z),(X,lo,Z)],[uv(s,v1),uv(s,v2),uv(t,v2),uv(t,v1)])
    if name and not name.startswith('@') and not church:
     panel(bottom,divider,1,.636)
     panel(divider,top,.636,0)
     offx,offz=.22*dz/length,-.22*dx/length
     solid('554e44',(x,divider,z),(x+offx,divider,z+offz),(X+offx,divider,Z+offz),(X,divider,Z))
     solid('d0bd9e',(x+offx,divider,z+offz),(x+offx,divider+.1,z+offz),(X+offx,divider+.1,Z+offz),(X+offx,divider,Z+offz))
    else:panel(bottom,top,1,0)
    # Projecting string courses and lintels cast fine shadows at street level.
    ox,oz=dz/length,-dx/length
    def trim(level,width,depth,c):
     A=(x+ox*depth,level,z+oz*depth)
     B=(X+ox*depth,level,Z+oz*depth)
     C=(A[0],level+width,A[2])
     D=(B[0],level+width,B[2])
     solid(c,A,B,D,C)
     solid(c,C,D,(X,level+width,Z),(x,level+width,z))
     solid(c,A,B,(X,level,Z),(x,level,z))
    trim(top-.23,.19,.18,'cfbfa5')
    if name=='@kings':trim(divider,.23,.23,'efe4d4')
    if name and not name.startswith('@'):
     trim(divider-.98,.055,.065,'655c50')
     if s==l:
      for f in [.015,.41,.59,.985]:
       u,v=at(l+(r-l)*f)
       tube('43413a',u+.018*ox,baseY-.17,v+.018*oz,.064,divider-baseY-.79,n=6)
   for s,t in zip(line,line[1:]):
    (x,z),(X,Z)=at(s),at(t)
    h,H=max(top,top_at(s)),max(top,top_at(t))
    if max(h,H)>top+.03:solid('927763' if not church else '968b74',(x,top,z),(x,h,z),(X,H,Z),(X,top,Z))
 base=color('605c55' if church else random.choice(['695750','6e6963','5b5755','805849','665f5a','74564c']))
 for ring,plane in cover:
  roof(ring,plane,base)
 for p,h,q,H,low in roofs.steps(cover,poly):
  solid('968b74' if church else '8b7362',(p[0],low,p[1]),(p[0],h,p[1]),(q[0],H,q[1]),(q[0],low,q[1]))
# Central tower from the DSM plateau and the footprint of the octagonal bandstand.
x,z=-4.7,61.6
y=ground(x,z)
block('a4947c',x,y+9,z,8.3,17,8.2)
for level in [16,20,25.5]:block('c6b99e',x,y+level,z,8.75,.35,8.7)
for a in [-1,1]:
 for b in [-1,1]:
  tube('b3a58d',x+4*a,y+10,z+4*b,.84,18,n=8)
  tube('ada28d',x+4*a,y+28,z+4*b,.84,2,.12,8)
  for d in [1,2]:
   block('423d35',x+d*a,y+21,z+4.13*b,.72,3.6,.14)
   block('423d35',x+4.16*a,y+21,z+d*b,.14,3.6,.72)
 for j in range(-3,4,2):
  block('a99a82',x+j,y+26,z+4*a,1,.8,.4)
  block('a99a82',x+4*a,y+26,z+j,.4,.8,1)
x,z=-85.25,-17.96
y=ground(x,z)
for r,l,c in [(3.55,0,'965c46'),(3.54,.33,'d5cbbc'),(3.23,.43,'634638')]:tube(c,x,y+l,z,r,.34 if l==0 else .11,n=8)
for j in range(8):
 a=j*pi/4
 X,Z=x+cos(a)*2.94,z+sin(a)*2.94
 tube('172e32',X,y+.5,Z,.085,2.85,n=8)
 tube('172e32',X,y+.48,Z,.145,.8,n=8)
 tube('ad8950',X,y+2.97,Z,.14,.2,n=8)
for i in range(8):
 a,b=i*pi/4,(i+1)*pi/4
 if i in [0,4]:continue
 for h in [.58,1.32]:
  p,q=[(x+2.94*cos(k),z+2.94*sin(k)) for k in (a,b)]
  solid('13252b',(p[0],y+h,p[1]),(q[0],y+h,q[1]),(q[0],y+h+.065,q[1]),(p[0],y+h+.065,p[1]))
 for f in np.arange(.05,1,.075):
  tube('274142',p[0]*(1-f)+q[0]*f,y+.58,p[1]*(1-f)+q[1]*f,.023,.78,n=4)
tube('263433',x,y+3.18,z,3.65,.16,n=24)
tube('414847',x,y+3.34,z,3.67,1.64,.25,24)
tube('a08b54',x,y+4.95,z,.085,.66,n=8)
for kind,(x,z) in data['things']:
 y=ground(x,z)
 if kind=='post_box':
  tube('b11e22',x,y,z,.27,1.24);tube('931c21',x,y+1.24,z,.31,.12,.18)
 elif kind=='fountain':
  tube('999383',x,y,z,1.85,.34,n=24);tube('567e86',x,y+.35,z,1.62,.04,n=24)
  tube('736a5b',x,y+.39,z,.35,1.45,.22)
 elif kind=='bicycle_parking':
  for s in [-.45,.45]:tube('717479',x+s,y,z,.045,.82,n=6)
  block('747779',x,y+.8,z,.98,.07,.07)
for (x,z),h in data['trees']:
 y=ground(x,z)
 h=max(h,4.8)
 tube('65503b',x,y-.15,z,h*.024,h*.74,h*.009,7)
 for j in range(12):
  a=j*2*pi/11
  X=x+cos(a)*h*.15 if j<11 else x
  Z=z+sin(a)*h*.15 if j<11 else z
  Y=y+h*(random.uniform(.61,.83) if j<11 else .8)
  random.randrange(5) # preserve the original cluster size sequence
  R=h*random.uniform(.11,.18)
  # Irregular ellipsoidal clusters break up the silhouette at walking height.
  points=[]
  for k in range(19):
   v=(k+.5)/9.5-1
   theta=k*2.39996+j
   radius=R*math.sqrt(1-v*v)*leaves.uniform(.87,1.12)
   points.append((X+radius*cos(theta),Y+v*R,Z+radius*sin(theta)))
  hull=ConvexHull(points)
  for indices,plane in zip(hull.simplices,hull.equations):
   # Project along the dominant face normal to avoid thin streaks.
   axis=np.argmax(np.abs(plane[:3]))
   uv=[]
   for k in indices:
    a,b=np.delete((np.array(points[k])-[X,Y,Z])/R,axis)
    uv.append(((23+19*a)/360,(70+29*b)/270))
   face('Photo2',[points[k] for k in indices],uv)
assert photos.keys()<={(id,j) for id,c in buildings for j in range(len(c))}
# Keep attributed photographs external to the GLB.
doc=dict(asset=dict(version='2.0',copyright='OpenStreetMap contributors (ODbL), Environment Agency copyright and/or database right 2022. All rights reserved.'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],materials=[],bufferViews=[],accessors=[],images=[],textures=[])
binary=bytearray()
def view(chunk):
 while len(binary)%4:binary.append(0)
 doc['bufferViews'].append(dict(buffer=0,byteOffset=len(binary),byteLength=len(chunk)))
 binary.extend(chunk)
 return len(doc['bufferViews'])-1
def attr(arr,typ,component,**kwargs):
 doc['accessors'].append(dict(bufferView=view(arr.tobytes()),componentType=component,count=len(arr),type=typ,**kwargs))
 return len(doc['accessors'])-1
for name,(table,indices) in groups.items():
 n=len(doc['nodes'])
 doc['scenes'][0]['nodes'].append(n)
 doc['nodes'].append(dict(name=name,mesh=n))
 arr=np.array(list(table),dtype='<f4')
 pos=arr[:,:3]
 attrs=dict(POSITION=attr(pos,'VEC3',5126,min=pos.min(axis=0).tolist(),max=pos.max(axis=0).tolist()))
 mat=dict(metallicFactor=0,roughnessFactor=.9)
 if name.startswith('Photo'):
  assert os.path.exists('public/photos/'+name[5:]+'.jpg'),name
  tex=len(doc['images'])
  doc['images'].append(dict(uri='photos/'+name[5:]+'.jpg'))
  doc['textures'].append(dict(source=tex))
  mat['baseColorTexture']=dict(index=tex)
  attrs['TEXCOORD_0']=attr(arr[:,3:],'VEC2',5126)
 elif name in ['Facades','Ground']:
  img=atlas if name=='Facades' else noisy(paving,4).resize((4096,2048))
  stream=io.BytesIO();img.save(stream,'JPEG',quality=89,optimize=True)
  tex=len(doc['images'])
  doc['images'].append(dict(bufferView=view(stream.getvalue()),mimeType='image/jpeg'))
  doc['textures'].append(dict(source=tex))
  mat['baseColorTexture']=dict(index=tex)
  attrs['TEXCOORD_0']=attr(arr[:,3:],'VEC2',5126)
 else:
  if name=='Roofs':attrs['TEXCOORD_0']=attr(arr[:,6:],'VEC2',5126)
  rgb=np.round((arr[:,3:6]/255)**2.2*255).astype('uint8')
  rgba=np.column_stack([rgb,np.full(len(rgb),255,dtype='uint8')])
  attrs['COLOR_0']=attr(rgba,'VEC4',5121,normalized=True)
 doc['materials'].append(dict(name=name,pbrMetallicRoughness=mat,doubleSided=True))
 small=len(table)<65535
 idx=attr(np.array(indices,dtype='<u2' if small else '<u4'),'SCALAR',5123 if small else 5125)
 doc['meshes'].append(dict(primitives=[dict(attributes=attrs,material=n,indices=idx)]))
 print(name,len(table),len(indices)//3)
while len(binary)%4:binary.append(0)
doc['buffers']=[dict(byteLength=len(binary))]
header=json.dumps(doc).encode()
header+=b' '*(-len(header)%4)
open('public/ashford.glb','wb').write(struct.pack('<4sIII4s',b'glTF',2,28+len(header)+len(binary),len(header),b'JSON')+header+struct.pack('<I4s',len(binary),b'BIN\0')+binary)
json.dump(dict(ref=data['ref'],places=places,buildings=len(buildings),trees=len(data['trees'])),open('public/places.json','w'),ensure_ascii=False)
