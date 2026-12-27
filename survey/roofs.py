"""Turn noisy surface heights into clean roofs: flat, lean-to, gabled and hipped slopes.

The footprint is cut along its main axes until each part fits one simple roof.
All coordinates are metres; heights are absolute."""
import math
import numpy as np, shapely as sh
from shapely.geometry import Point,Polygon,box
from shapely.affinity import rotate

CAP=1.2   # squared error at which a sample counts as a tree, chimney or plant
SPLIT=7   # squared error a further part has to save
OVERHANG=.3

def axis(poly):
 """Direction of the walls, weighted by length, modulo a quarter turn."""
 c=np.diff(np.array(poly.exterior.coords),axis=0)
 length=np.hypot(*c.T);angle=np.arctan2(c[:,1],c[:,0])
 s=(length**2*np.exp(4j*angle)).sum()
 return float(np.angle(s)/4)

def line(t,y,w):
 """Robust y = c + s t."""
 keep=w
 for _ in range(3):
  W=keep.sum()
  if W<1e-6:return 0,float(np.median(y))
  mt=(keep*t).sum()/W;my=(keep*y).sum()/W
  var=(keep*(t-mt)**2).sum()
  s=(keep*(t-mt)*(y-my)).sum()/var if var>1e-6 else 0
  c=my-s*mt
  r=y-c-s*t
  keep=w*(np.abs(r-np.median(r))<1.1)
 return s,c

def loss(r,w):return float((w*np.minimum(r*r,CAP)).sum())

def leaf(u,v,y,w,ext):
 """Best simple roof on one part: (cost, planes), y being the lowest plane (a u + b v + c)."""
 u0,u1,v0,v1=ext
 c=float(np.median(np.repeat(y,np.minimum(w,3).astype(int))))
 near=np.abs(y-c)<1
 if near.any():c=float(np.average(y[near],weights=w[near]))
 best=(loss(y-c,w),[(0,0,c)])
 def consider(t,make,extra,low,high):
  nonlocal best
  s,c=line(t,y,w)
  if not low<=s<=high:return
  cost=loss(y-c-s*t,w)+extra
  if cost<best[0]:best=(cost,make(s,c))
 consider(u,lambda s,c:[(s,0,c)],2,.1,1.2);consider(-u,lambda s,c:[(-s,0,c)],2,.1,1.2)
 consider(v,lambda s,c:[(0,s,c)],2,.1,1.2);consider(-v,lambda s,c:[(0,-s,c)],2,.1,1.2)
 L,W=u1-u0,v1-v0
 for k in np.linspace(.3,.7,9):
  if W>2.8:
   m=v0+W*k
   consider(-np.abs(v-m),lambda s,c:[(0,s,c-s*m),(0,-s,c+s*m)],2,.22,1.8)
  if L>2.8:
   m=u0+L*k
   consider(-np.abs(u-m),lambda s,c:[(s,0,c-s*m),(-s,0,c+s*m)],2,.22,1.8)
 if min(L,W)>4:
  a,b=(u0+u1)/2,(v0+v1)/2;half=min(L,W)/2
  p,q=L/2-half,W/2-half
  t=-np.maximum(np.maximum(np.abs(u-a)-p,np.abs(v-b)-q),0)
  consider(t,lambda s,c:[(s,0,c-s*(a-p)),(-s,0,c+s*(a+p)),(0,s,c-s*(b-q)),(0,-s,c+s*(b+q))],3,.22,1.8)
 return best

def parts(u,v,y,w,ext,area,depth=0):
 cost,planes=leaf(u,v,y,w,ext)
 u0,u1,v0,v1=ext
 best=None
 if depth<6 and cost>SPLIT+.03*len(y):
  for k,(t,lo,hi) in enumerate([(u,u0,u1),(v,v0,v1)]):
   if hi-lo<6:continue
   step=max(1,(hi-lo)/18)
   for cut in np.arange(lo+3,hi-2.99,step):
    left=t<cut
    if left.sum()<8 or (~left).sum()<8:continue
    A=(u0,cut,v0,v1) if k==0 else (u0,u1,v0,cut)
    B=(cut,u1,v0,v1) if k==0 else (u0,u1,cut,v1)
    # Judge each side by the room its own samples take up.
    total=sum(leaf(u[m],v[m],y[m],w[m],shrink(u[m],v[m],e))[0] for m,e in [(left,A),(~left,B)])
    if best is None or total<best[0]:best=(total,left,A,B)
 # Allow a weak first cut on badly fitting roofs, since the second often pays for it.
 if best and best[0]+SPLIT*(.35 if cost>.25*len(y) else 1)<cost:
  _,left,A,B=best
  return parts(u[left],v[left],y[left],w[left],A,area,depth+1)+parts(u[~left],v[~left],y[~left],w[~left],B,area,depth+1)
 return [(ext,leaf(u,v,y,w,shrink(u,v,ext))[1])]

def shrink(u,v,e):
 return max(e[0],u.min()-.9),min(e[1],u.max()+.9),max(e[2],v.min()-.9),min(e[3],v.max()+.9)

def simple(poly):
 """Polygons without holes, cutting through any courtyard."""
 out=[]
 for p in sh.get_parts(poly):
  if p.geom_type!='Polygon' or p.area<.04:continue
  if not p.interiors:out.append(p);continue
  x=Polygon(p.interiors[0]).centroid.x
  a,b,c,d=p.bounds
  for side in (box(a-1,b-1,x,d+1),box(x,b-1,c+1,d+1)):out+=simple(p.intersection(side))
 return out

def fit(poly,x,z,y,w=None,blocked=None):
 """Return (faces, height): faces are (ring [(x,z)...], plane) with y = plane . (x,z,1).
 blocked is the area where eaves may not project."""
 w=np.ones(len(x)) if w is None else np.asarray(w,float)
 turn=axis(poly);co,si=math.cos(turn),math.sin(turn)
 def local(x,z):return x*co+z*si,z*co-x*si
 u,v=local(np.asarray(x),np.asarray(z));y=np.asarray(y,float)
 ring=np.array(poly.exterior.coords);a,b=local(ring[:,0],ring[:,1])
 ext=(a.min(),a.max(),b.min(),b.max())
 if len(u)>2500:
  pick=np.random.default_rng(1).choice(len(u),2500,replace=False)
  u,v,y,w=u[pick],v[pick],y[pick],w[pick]
 eaves=poly.buffer(OVERHANG,join_style='mitre')
 if blocked is not None:eaves=eaves.difference(blocked).union(poly)
 far=1e4;faces=[]
 for (u0,u1,v0,v1),planes in parts(u,v,y,w,ext,poly.area):
  # Outer cells run past the wall so that the eaves can project.
  cell=box(u0-(5 if u0==ext[0] else 0),v0-(5 if v0==ext[2] else 0),u1+(5 if u1==ext[1] else 0),v1+(5 if v1==ext[3] else 0))
  pitched=len(planes)>1 or any(planes[0][:2])
  cover=rotate(eaves if pitched else poly,-turn,origin=(0,0),use_radians=True)
  for k,p in enumerate(planes):
   part=cell
   for j,q in enumerate(planes):
    if j==k:continue
    # Keep the side where plane p is the lower one.
    n=np.array(p)-np.array(q);g=math.hypot(n[0],n[1])
    if g<1e-9:continue
    d=n[:2]/g;o=-d*n[2]/g;t=np.array([-d[1],d[0]])*far
    part=part.intersection(Polygon([o+t,o-t,o-t-d*far,o+t-d*far]))
   for s in simple(part.intersection(cover)):
    ring=rotate(s.simplify(.01),turn,origin=(0,0),use_radians=True)
    A,B,C=p
    faces.append((np.array(sh.geometry.polygon.orient(ring).exterior.coords)[:-1],(A*co-B*si,A*si+B*co,C)))
 return faces

def heights(faces,points):
 """Roof height at each point, taking the highest face there, NaN outside."""
 points=np.atleast_2d(points);out=np.full(len(points),np.nan)
 for ring,(a,b,c) in faces:
  hit=sh.intersects_xy(Polygon(ring).buffer(.004),points[:,0],points[:,1])
  out[hit]=np.fmax(out[hit],points[hit]@[a,b]+c)
 return out

def wall(faces,a,b):
 """Top of the wall from a to b as pieces (from, height, to, height), fractions of its length."""
 a,b=np.array(a,float),np.array(b,float);d=b-a;length=math.hypot(*d)
 # Look just inside the wall, where the roof belongs to this building.
 cuts={0.,1.}
 for ring,_ in faces:
  for p,q in zip(ring,np.roll(ring,-1,axis=0)):
   e=q-p;den=d[0]*e[1]-d[1]*e[0]
   if abs(den)<1e-9:continue
   r=p-a;t=(r[0]*e[1]-r[1]*e[0])/den;s=(r[0]*d[1]-r[1]*d[0])/den
   if -.001<=s<=1.001 and 0<t<1:cuts.add(round(float(t),5))
 cuts=sorted(cuts);out=[];n=np.array([-d[1],d[0]])/length*.02
 for s,t in zip(cuts,cuts[1:]):
  if (t-s)*length<.02:continue
  m=a+d*(s+t)/2;best=None
  for side in (n,-n):
   for ring,plane in faces:
    if sh.intersects_xy(Polygon(ring),*(m+side)):
     h=m@plane[:2]+plane[2]
     if best is None or h<best[0]:best=(h,plane)
  # Never leave a hole: borrow the nearest slope where none covers the wall.
  if best is None:best=(0,min(faces,key=lambda f:Polygon(f[0]).distance(Point(m)))[1])
  p=best[1];ends=[float((a+d*f)@p[:2]+p[2]) for f in (s,t)]
  if out and abs(out[-1][3]-ends[0])<.03 and abs((out[-1][3]-out[-1][1])/(out[-1][2]-out[-1][0])-(ends[1]-ends[0])/(t-s))<.05*length:
   out[-1]=(out[-1][0],out[-1][1],t,ends[1])
  else:out.append((s,ends[0],t,ends[1]))
 return out

def steps(faces,poly):
 """Upright pieces where one part of the roof stands above the next: (p, top, q, top, bottom)."""
 out=[];inner=poly.buffer(-.06)
 for ring,plane in faces:
  for p,q in zip(ring,np.roll(ring,-1,axis=0)):
   d=q-p;length=math.hypot(*d)
   if length<.1 or not sh.intersects_xy(inner,*(p+q)/2):continue
   n=np.array([d[1],-d[0]])/length*.03
   t=np.linspace(.02,.98,max(3,int(length)+2))[:,None]
   beside=heights([f for f in faces if f[0] is not ring],p+d*t+n)
   own=(p+d*t)@plane[:2]+plane[2]
   if np.nanmax(np.append(own-beside,-1))<.08:continue
   out.append((p,float(p@plane[:2]+plane[2]),q,float(q@plane[:2]+plane[2]),float(np.nanmin(beside))-.05))
 return out

if __name__=='__main__':
 # Known shapes with noise must come back as themselves.
 rng=np.random.default_rng(0)
 x,z=[g.ravel()+.5 for g in np.meshgrid(np.arange(12.),np.arange(8.))]
 plot=box(0,0,12,8)
 for name,true,count in [('flat',np.full(len(x),6.),1),('gable',9-.8*abs(z-4),2),('hip',9-.8*np.maximum(np.maximum(abs(z-4),abs(x-6)-2),0),4)]:
  for angle in (0,25):
   k=math.radians(angle);X,Z=x*math.cos(k)-z*math.sin(k),x*math.sin(k)+z*math.cos(k)
   shape=rotate(plot,angle,origin=(0,0))
   got=fit(shape,X,Z,true+rng.normal(0,.1,len(x)))
   assert len(got)==count,(name,angle,len(got))
   assert np.nanmax(abs(heights(got,np.c_[X,Z])-true))<.25,name
   area=sh.union_all([Polygon(r) for r,_ in got]);assert area.buffer(.01).contains(shape),name
   for a,b in zip(shape.exterior.coords,shape.exterior.coords[1:]):
    w=wall(got,a,b);assert abs(sum(t-s for s,_,t,_ in w)-1)<.01,(name,w)
 print('roof shapes ok')
