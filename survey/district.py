"""Build the wide-area index and 500 m detail tiles in the existing BNG frame."""
from pathlib import Path
import base64,json,xml.etree.ElementTree as ET
from collections import defaultdict
import numpy as np, pyproj, rasterio, shapely as sh
from shapely.geometry import Point,LineString,Polygon,box
from shapely.ops import linemerge
from scipy.ndimage import gaussian_filter,median_filter,map_coordinates
from multiprocessing import get_context
import roofs,footprints

src=Path('survey/input')
out=Path('public/tiles')
out.mkdir(exist_ok=True)
pyproj.datadir.append_data_dir(str(src.resolve()))
proj=pyproj.Transformer.from_crs(4326,27700,always_xy=True)
centre=Point(-85.25,-17.96)
disk=centre.buffer(1000,quad_segs=256)
core=box(-212,-108,212,108)
ring=disk.difference(core)
def load(name):
 with rasterio.open(src/f'wide{name}.tif') as f:
  assert f.shape==(2160,2170) and f.bounds.left==599860 and f.bounds.top==143900
  return f.read(1)
ground=gaussian_filter(load('dtm'),1.4)-55
high=median_filter(load('dsm')-55-ground,3)
def sample(grid,x,z):
 return map_coordinates(grid,[z+1094.5,x+1169.5],order=1)
def encode(a):return base64.b64encode(a.tobytes()).decode()
def write(name,data):
 (out/f'{name}.json').write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False,allow_nan=False))
# 8 m terrain grid. The extra margin permits bilinear interpolation at the rim.
z,x=np.mgrid[-1024:993:8,-1088:929:8]
terrain=encode(np.rint(sample(ground,x,z)*100).astype('<i2'))
with rasterio.open(src/'satellite.tif') as f:
 east,north=pyproj.Transformer.from_crs(27700,f.crs,always_xy=True).transform(x+601030,142805-z)
 col,row=(~f.transform)*(east,north)
 assert col.min()>0 and row.min()>0 and col.max()<260 and row.max()<260
 rgb=np.stack([map_coordinates(b,[row-.5,col-.5],order=1) for b in f.read()],axis=2)
 print('Satellite',rgb.shape,rgb.mean(),rgb.min(),rgb.max())
 satellite=encode(rgb)
root=ET.parse(src/'wider.osm')
nodes=root.findall('node')
east,north=proj.transform([float(n.get('lon')) for n in nodes],[float(n.get('lat')) for n in nodes])
points={n.get('id'):(round(a-601030,2),round(142805-b,2)) for n,a,b in zip(nodes,east,north)}
ways={w.get('id'):[points[i.get('ref')] for i in w.findall('nd')] for w in root.findall('way')}
def tags(e):return {i.get('k'):i.get('v') for i in e.findall('tag')}
def xy(g):return np.round(g.coords,2).tolist()
names={};blocks={};layers=defaultdict(list);trees=[];objects=[]
def index(t,p):
 if not disk.contains(p):return
 street=t.get('addr:street','')
 address=' '.join(filter(None,[t.get('addr:housenumber'),street,t.get('addr:postcode')]))
 name=t.get('name','') if any(k in t for k in ['railway','building','amenity','leisure','tourism','highway','shop','office','historic','place','public_transport']) else ''
 label=' · '.join(filter(None,[name,address]))
 if name=='Totally Wicked' and p.distance(Point(-181.87,-92.77))<1:label='Bronzone · 1 New Street'
 if label and len(label)<145:
  pos=[round(p.x,2),round(p.y,2)]
  if label not in names or p.distance(centre)<Point(names[label]).distance(centre):names[label]=pos

for n in nodes:
 if n.find('tag') is None:continue
 p=Point(points[n.get('id')]);t=tags(n)
 index(t,p)
 if not ring.contains(p):continue
 if t.get('natural')=='tree':
  r,c=round(p.y+1094.5),round(p.x+1169.5)
  trees.append([p.x,p.y,round(float(np.clip(np.percentile(high[r-2:r+3,c-2:c+3],85),4,22)),1)])
 if t.get('amenity') in ['bench','post_box','waste_basket','bicycle_parking']:
  objects.append([t['amenity'],p.x,p.y])
for w in root.findall('way'):
 id=w.get('id');c=ways[id]
 if len(c)<2:continue
 t=tags(w)
 closed=len(c)>3 and c[0]==c[-1]
 g=Polygon(c).buffer(0) if closed else LineString(c)
 if not disk.intersects(g):continue
 part=g.intersection(disk)
 index(t,part.representative_point() if closed else part.interpolate(.5,normalized=True))
 if closed and t.get('building') not in (None,'no','roof'):blocks[id]=g
 kind=None
 if closed:
  if t.get('landuse') in ['grass','cemetery','recreation_ground','forest','meadow','allotments'] or t.get('leisure') in ['playground','park','pitch','garden'] or t.get('natural') in ['wood','scrub','grassland']:kind='green'
  if t.get('natural')=='water':kind='water'
  if t.get('amenity')=='parking':kind='parking'
 if kind:
  for a in sh.get_parts(part):
   if a.area>5:layers[kind].append(xy(a.simplify(.35).exterior))
 kind=t.get('highway')
 if t.get('railway')=='rail':kind='rail'
 if t.get('waterway') in ['stream','river','canal']:kind=t['waterway']
 if kind and t.get('tunnel')!='yes':
  for line in sh.get_parts(LineString(c).intersection(disk)):
   if line.length>.5:layers[kind].append(xy(line.simplify(.25)))
for rel in root.findall('relation'):
 if not tags(rel).get('building'):continue
 def rings(role):
  lines=[ways[m.get('ref')] for m in rel.findall('member') if m.get('role')==role and m.get('ref') in ways]
  return [Polygon(l).buffer(0) for l in sh.get_parts(linemerge(lines)) if l.is_ring] if lines else []
 shape=sh.union_all(rings('outer')).difference(sh.union_all(rings('inner')))
 if shape.area and shape.intersects(disk):
  blocks['r'+rel.get('id')]=shape
  index(tags(rel),shape.representative_point())
  for m in rel.findall('member'):
   if m.get('role')=='outer':blocks.pop(m.get('ref'),None)

tiles=defaultdict(list);buildings=[];ids=set();jobs=[]
for id,g in blocks.items():
 for poly in sh.get_parts(g.intersection(ring)):
  if poly.area<4:continue
  poly=poly.simplify(.17)
  a,b,c,d=poly.bounds
  z,x=np.mgrid[int(np.floor(b)):int(np.ceil(d)),int(np.floor(a)):int(np.ceil(c))]+.5
  mask=sh.contains_xy(poly,x,z)
  x=x[mask];z=z[mask]
  h=sample(high,x,z)
  ok=(h>2)&(h<55)
  top=sample(ground,x,z)+h
  p=poly.representative_point()
  y=float(np.median(top[ok])) if ok.any() else float(sample(ground,np.array([p.x]),np.array([p.y]))[0])+5
  rings=[xy(l)[:-1] for l in [poly.exterior,*poly.interiors]]
  tile=f'{min(3,int((p.x+1085.25)//500))}{min(3,int((p.y+1017.96)//500))}'
  i=len(buildings)
  buildings.append([tile,round(y,2),rings])
  ids.add(id)
  tiles[tile]
  if ok.sum()<10:continue
  keep=ok & (np.abs(top-y)<25)
  jobs.append((i,tile,poly,x[keep],z[keep],top[keep]))
shapes=[g for g in blocks.values()]
tree=sh.STRtree(shapes)
work=[]
for i,tile,poly,x,z,top in jobs:
 # Eaves stay off the neighbours.
 near=[shapes[k].difference(poly) for k in tree.query(poly.buffer(1))]
 work.append((poly,x,z,top,sh.union_all(near)))
def shape(job):
 poly,x,z,top,near=job
 faces=roofs.fit(poly,x,z,top,None,near)
 rings=[xy(l)[:-1] for l in [poly.exterior,*poly.interiors]]
 r=lambda a:[round(float(k),2) for k in a]
 return ([r([k for p in ring for k in (p[0],p[0]*a+p[1]*b+c,p[1])]) for ring,(a,b,c) in faces],
  [[[round(s,3),round(h,2),round(t,3),round(H,2)] for s,h,t,H in roofs.wall(faces,p,q) if round(s,3)<round(t,3)] for ring in rings for p,q in zip(ring,ring[1:]+ring[:1])],
  [r([p[0],h,p[1],q[0],H,q[1],low]) for p,h,q,H,low in roofs.steps(faces,poly)])
with get_context('fork').Pool() as pool:
 for (i,tile,*_),row in zip(jobs,pool.map(shape,work,chunksize=8)):tiles[tile].append([i,*row])
for key,rows in tiles.items():write(key,rows)
print('buildings',len(ids),'pieces',len(buildings),'places',len(names),'trees',len(trees),'objects',len(objects),'tiles',len(tiles))
print([s for s in names if 'International' in s or 'Victoria Park' in s][:12])
write('district',dict(core=[c for id,c in footprints.corrected(json.loads(Path('survey/features.json').read_text())['buildings']) if id not in ('1138024704','1153855997')],terrain=terrain,satellite=satellite,buildings=buildings,trees=trees,objects=objects,layers=layers,names=names))
