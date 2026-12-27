"""Wall control points in 360-wide reference pixels, clockwise from upper left.
Keys identify the OSM footprint, edge and optionally a single shop bay.
"""
import numpy as np
from PIL import Image

panels={
 ('1342069044',0):(1,47,125,302,126,302,316,44,321),
 ('444769365',3):(3,65,108,114,91,113,194,66,190),
 ('444769364',0):(3,115,90,151,77,152,199,114,195),
 ('1496414462',1):(3,151,77,305,23,312,212,152,199),
 ('399511377',0,"McDonald's"):(6,81,69,258,137,258,309,76,326),
 ('399511379',0):(9,147,78,254,75,267,244,149,243),
 ('399511389',0):(8,156,89,220,96,222,211,156,216),
 ('399511381',3):(8,55,76,155,89,155,216,53,225),
 ('399511378',3):(11,185,117,284,167,284,261,184,274),
 ('444573122',1):(82,28,59,267,23,270,207,29,195),
 ('857781601',1,'The George Hotel'):(76,47,108,274,65,277,225,46,211),
 ('857781600',1,'Cafe M'):(35,58,84,313,22,311,320,64,297),
 ('380936907',6):(41,36,80,302,24,302,292,29,276),
 ('1348962191',0):(18,184,79,311,2,331,222,184,204),
 ('1348962190',0):(18,133,120,179,104,181,204,134,200),
 ('849785170',2,'Holland & Barrett'):(115,149,89,224,109,225,191,150,203),
 ('849785170',2,'Starbucks'):(115,231,61,289,99,292,182,235,189),
 ('849785171',1,'Pickwick Pawn Brokers'):(115,6,46,139,87,141,206,8,230),
 ('399511390',0):(123,54,177,163,82,165,350,54,327),
 ('399511390',1):(123,166,81,267,108,264,341,166,349),
}
# Wrap the rounded end of Kings Parade across adjacent wall segments.
for j,(a,b) in enumerate(zip([211,182,145,114,76],[182,145,114,76,54])):
 panels['4533731',j]=(32,b,89,a,89,a,303,b,303)

def projection(panel):
 number,*coords=panel
 with Image.open(f'public/photos/{number}.jpg') as im:
  scale=np.array([360,360*im.height/im.width])
 # Inverse perspective mapping from a unit wall rectangle to the photograph.
 rows=[];values=[]
 for (u,v),(x,y) in zip([(0,0),(1,0),(1,1),(0,1)],np.reshape(coords,(4,2))/scale):
  rows.extend([[u,v,1,0,0,0,-x*u,-x*v],[0,0,0,u,v,1,-y*u,-y*v]])
  values.extend([x,y])
 matrix=np.append(np.linalg.solve(rows,values),1).reshape(3,3)
 def sample(u,v):
  x,y,w=matrix@[u,v,1]
  assert 0<=x/w<=1 and 0<=y/w<=1
  return x/w,y/w
 return 'Photo'+str(number),sample
