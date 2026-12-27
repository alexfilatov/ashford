"""Run from the repository root after fetch.sh. Coordinates are metres east and south."""
import numpy as np, rasterio, pyproj, xml.etree.ElementTree as ET
import shapely as sh
from shapely.geometry import Polygon,Point,LineString,box
from shapely.ops import linemerge
from scipy.ndimage import gaussian_filter
from pathlib import Path
import json
folder=Path('survey/input')
pyproj.datadir.append_data_dir(str(folder.resolve()))
T=pyproj.Transformer.from_crs(4326,27700,always_xy=True)
base=[601030,142805]
def project(lon,lat):
 x,y=T.transform(float(lon),float(lat))
 return round(x-base[0],3),round(base[1]-y,3)
print(project(.872,51.149),T.get_last_used_operation().description)
def raster(name):
 with rasterio.open(folder/(name+'.tif')) as a:
  assert a.shape==(450,700) and a.bounds.left==600650 and a.bounds.top==142990
  return a.read(1).astype(float)
ground=gaussian_filter(raster('dtm'),1.4)-55
height=raster('dsm')-55-ground
def at(grid,p):
 x,z=p
 return grid[round(z+184.5),round(x+379.5)]
root=ET.parse(folder/'ashford.osm')
def tags(e):return {i.get('k'):i.get('v') for i in e.findall('tag')}
N={e.get('id'):project(e.get('lon'),e.get('lat')) for e in root.findall('node')}
ways={e.get('id'):[N[i.get('ref')] for i in e.findall('nd')] for e in root.findall('way')}
area=box(-212,-108,212,108)
buildings={};roads=[];trees=[];things=[];shops=[];green=[]
for e in root.findall('way'):
 id=e.get('id');t=tags(e);c=ways[id]
 if len(c)<2 or not area.intersects(LineString(c)):continue
 if t.get('building') and c[0]==c[-1]:buildings[id]=Polygon(c).buffer(0)
 if t.get('highway'):roads.append((t.get('highway'),t.get('name',''),c))
 if t.get('landuse') in ['grass','cemetery'] or t.get('leisure') in ['park','garden'] or t.get('amenity')=='grave_yard':green.append(c)
for e in root.findall('relation'):
 if not tags(e).get('building'):continue
 lines=[ways[m.get('ref')] for m in e.findall('member') if m.get('role')=='outer' and m.get('ref') in ways]
 if lines:
  for line in sh.get_parts(linemerge(lines)):
   if line.is_closed:buildings['r'+e.get('id')]=Polygon(line).buffer(0)
for e in root.findall('node'):
 p=N[e.get('id')];t=tags(e)
 if not area.contains(Point(p)):continue
 if t.get('natural')=='tree':
  x,z=p;h=np.percentile([at(height,(x+i,z+j)) for i in range(-2,3) for j in range(-2,3)],85)
  trees.append([p,round(float(np.clip(h,3.5,14)),1)])
 if t.get('amenity') in ['post_box','bench','fountain','bicycle_parking','waste_basket']:things.append((t['amenity'],p))
 name=t.get('name','')
 if name and ('shop' in t or 'office' in t or t.get('amenity') in ['cafe','bar','bank','pharmacy','pub','restaurant','fast_food','bureau_de_change','dentist']) and name.lower()!='vacant':
  shops.append([name,p,t.get('addr:street',''),t.get('addr:housenumber','')])
out=[]
for id,geom in buildings.items():
 for poly in sh.get_parts(geom.intersection(area)):
  if poly.area<5:continue
  poly=sh.geometry.polygon.orient(poly.simplify(.12))
  out.append([id,list(poly.exterior.coords)[:-1]])
print(len(out),len(shops),len(trees),things)
# Bilinear conversion for linking to Street View over this small extent.
ref=[]
for x,z in [(0,0),(200,0),(0,100)]:
 ref.append(T.transform(base[0]+x,base[1]-z,direction='INVERSE'))
json.dump(dict(buildings=out,shops=shops,roads=roads,trees=trees,things=things,green=green,ref=ref),open('survey/input/data.json','w'))
np.savez('survey/input/grid.npz',ground=ground,height=height)
