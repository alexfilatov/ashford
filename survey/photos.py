"""Straighten openly licensed photographs into measured wall textures.

Run from the repository root to rebuild public/photos from the Commons originals.
Each wall names the photograph, the four corners of the real frontage (pixels in a
1920-wide copy, clockwise from the viewer's upper left) and the metres it covers,
counted from the viewer's left end of the OSM edge. Heights come from the
photograph's own proportions, checked against LiDAR, so nothing is stretched to a roof.
"""
import json,time,sys
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request,urlopen

# Commons file names. The number is only a local label.
sources={
 7:'14-24 North Street, Ashford - 53290921067.jpg',
 9:'15a-29 High Street, Ashford - 53290930637.jpg',
 11:'18-32 North Street, Ashford - 53291805571.jpg',
 12:'1B Middle Row, Ashford.jpg',
 13:'1a-1 Middle Row, Ashford.jpg',
 14:'2 Middle Row, Ashford.jpg',
 16:'23-31 High Street, Ashford - 53292185539.jpg',
 21:'3 Middle Row, Ashford.jpg',
 24:'4-10 North Street, Ashford - 53290921232.jpg',
 25:'46 High Street, Ashford.jpg',
 26:'46-52 High Street, Ashford.jpg',
 27:'51 High Street, Ashford - 53290930022.jpg',
 30:'53-55 High Street, Ashford - 53292185009.jpg',
 36:'7 North Street, Ashford.jpg',
 38:'7-9 North Street, Ashford.jpg',
 42:'83-83A High Street, Ashford.jpg',
 43:'98-106 High Street, Ashford.jpg',
 45:'Businesses on High Street, Ashford - geograph.org.uk - 8112036.jpg',
 48:'Estate ^ Letting Agents on High Street, Ashford - geograph.org.uk - 8111481.jpg',
 59:'NatWest Bank on High Street, Ashford - geograph.org.uk - 8112029.jpg',
 80:'85-91 High Street, Ashford.jpg',
 81:'1071091 II COUNTY HOTEL, HIGH STREET Ashford 20260523 0001.jpg',
 82:'1071094 II THE GEORGE HOTEL, KINGS PARADE Ashford 20260523 0001.jpg',
 83:'Former Poundland store, 82-86, High Street - geograph.org.uk - 5568734.jpg',
 91:'54, High Street - geograph.org.uk - 6187790.jpg',
 93:'Café Madeleine, 76, High Street - geograph.org.uk - 6187804.jpg',
}
# name: photo, corners, wall height in metres, [(OSM id, edge, from, to) ...] left to right.
# Optional: skyline = photo points along a gable or parapet; patches = (x0,y0,x1,y1 -> x,y)
# copies of clean wall over foreground clutter, as fractions of the straightened wall;
# posts = (x0,x1,y0,y1) upright strips to close from both sides; fill = a second photo of the same wall for parts outside the first frame.
walls={
 'pizza':dict(photo=7,corners=[(868,492),(1868,122),(1905,1105),(885,960)],height=5.8,on=[('1162115700',0,0,11.2)]),
 'northst18':dict(photo=11,corners=[(998,255),(1845,-247),(1840,1140),(998,1030)],height=8.6,on=[('1162115699',0,0,8.7)],
  fill=(7,[(612,455),(865,318),(880,945),(615,915)]),
  posts=[(.575,.63,.63,1)]),
 'cargills':dict(photo=36,corners=[(355,1075),(1300,870),(1375,1960),(380,1840)],height=5.4,on=[('1325614971',1,0,7.3)],
  skyline=[(345,1050),(700,315),(1315,850)]),
 'northst9':dict(photo=38,corners=[(600,265),(1840,-302),(1840,1335),(615,1205)],height=8.6,on=[('1325614970',2,0,5.9),('1325614969',1,0,3.8)],
  patches=[(.55,0,1,.11,.05,0)]),
 'highst83':dict(photo=42,corners=[(775,500),(1235,607),(1235,1043),(775,1110)],height=6,on=[('849785171',1,0,8.8)],
  patches=[(.9,.72,1,1,.42,.72)]),
 'highst85':dict(photo=80,corners=[(70,232),(1205,590),(1205,1020),(70,1255)],height=5.7,on=[('849785171',1,8.8,21.2)],
  posts=[(.2,.232,0,1)]),
 'highst91':dict(photo=80,corners=[(1205,295),(1544,524),(1578,941),(1208,1019)],height=10,on=[('849785170',2,0,16.1)]),
 'o2':dict(photo=43,corners=[(985,372),(1692,5),(1772,1198),(972,1088)],height=7.9,on=[('1348962191',0,0,8)]),
 'snappysnaps':dict(photo=43,corners=[(712,655),(972,548),(965,1087),(735,1052)],height=5.9,on=[('1348962190',0,0,4.7)]),
 'cakebox':dict(photo=45,corners=[(165,143),(436,194),(434,437),(165,468)],height=5.4,on=[('1342069044',0,0,5.4)],
  posts=[(.285,.345,.47,1)]),
 'george':dict(photo=82,corners=[(246,572),(1475,355),(1485,1195),(250,1130)],height=6.9,on=[('857781601',1,9.3,23.8)]),
 'woolworths':dict(photo=83,corners=[(190,425),(1625,105),(1600,1605),(165,1505)],height=11.8,on=[('380936907',6,0,16)],
  posts=[(.055,.1,0,1)]),
 'madeleine':dict(photo=93,corners=[(309,448),(1669,117),(1659,1707),(341,1584)],height=8.6,on=[('857781600',1,12.4,21.6)]),
 'mcdonalds':dict(photo=25,corners=[(478,30),(1155,452),(1160,1062),(480,1190)],height=8.6,on=[('399511377',0,0,11.5)],
  posts=[(0,.055,0,1)]),
 'highst48':dict(photo=26,corners=[(130,362),(1420,533),(1470,1085),(125,1230)],height=7.3,on=[('399511381',3,0,7.8),('399511389',0,0,4),('399511379',0,0,3.4)],
  patches=[(0,0,.09,.27,.37,0),(0,.27,.09,.42,.2,.27)]),
 'highst54':dict(photo=91,corners=[(1034,610),(1512,866),(1506,1399),(1040,1490)],height=6.6,on=[('399511378',3,0,13.2)]),
 'highst54side':dict(photo=91,corners=[(522,730),(1032,600),(1032,1490),(522,1430)],height=6.6,on=[('399511378',0,0,6.6)],
  skyline=[(522,525),(590,425),(826,340),(1032,580)]),
 'county':dict(photo=81,corners=[(165,330),(1425,98),(1430,1110),(155,1035)],height=9.8,on=[('444573122',1,0,16.8)],
  patches=[(0,0,.47,.4,.515,0),(0,.4,.405,.6,.515,.4),(0,0,.03,.6,.56,0),(0,.58,.35,.645,.52,.58)]),
 'highst51':dict(photo=27,corners=[(540,455),(1545,-37),(1600,1345),(563,1150)],height=4.5,on=[('1489510710',2,0,6.2)]),
 'highst53':dict(photo=30,corners=[(10,220),(725,418),(735,1187),(50,1355)],height=4.5,on=[('1489510709',1,0,4)]),
 'highst55':dict(photo=30,corners=[(725,418),(1405,648),(1410,1020),(735,1195)],height=4.5,on=[('1489510708',1,0,9.3)]),
 'middlerow1':dict(photo=13,corners=[(395,632),(1010,520),(1000,1045),(388,1030)],height=5.4,on=[('399511380',2,0,9.2)]),
 'middlerow1b':dict(photo=12,corners=[(415,640),(955,455),(960,1090),(415,1035)],height=6.4,on=[('399511380',1,0,15.6)],
  skyline=[(415,640),(460,600),(500,455),(572,575),(635,555),(697,333),(808,505),(955,455)]),
 'middlerow2':dict(photo=14,corners=[(592,675),(1265,190),(1325,2140),(570,1990)],height=10.2,on=[('399511386',2,0,6.9)]),
 'middlerow3':dict(photo=21,corners=[(268,925),(872,425),(885,1905),(232,1700)],height=7.9,on=[('399511390',2,0,11.6)]),
 'middlerow3side':dict(photo=21,corners=[(885,432),(1424,576),(1408,1819),(885,1861)],height=7.9,on=[('399511390',1,0,3.7)]),
 'northst4':dict(photo=24,corners=[(832,378),(1345,165),(1393,1165),(838,1110)],height=8.6,on=[('1342063789',0,0,6.6)]),
 'natwest':dict(photo=59,corners=[(108,235),(512,262),(580,655),(105,663)],height=9.9,on=[('474390621',1,0,10.5)]),
 'valeries':dict(photo=9,corners=[(630,545),(985,400),(985,1050),(632,1015)],height=7.6,on=[('444769366',1,0,8.8)],
  patches=[(.27,.02,.48,.98,.515,.02)]),
 'highst27':dict(photo=9,corners=[(990,395),(1350,250),(1365,1062),(988,1050)],height=7.6,on=[('444769365',3,0,6.1)]),
 'cafeexpress':dict(photo=16,corners=[(388,492),(600,428),(598,1040),(392,1005)],height=7.6,on=[('444769364',0,0,5.7)]),
 'highst31':dict(photo=16,corners=[(605,465),(1640,110),(1660,1150),(600,1030)],height=7.5,on=[('1496414462',1,0,13.2)]),
}
# Kings Parade is round, so each short wall takes its own upright strip of the photograph.
# x, top and bottom of the drum at successive corners, viewer's left to right (800 px copy).
drum=[(250,97,390),(262,91,392),(282,84,395),(308,79,397),(335,77,398),(365,77,398),(395,81,396),(420,88,394),(441,97,392)]
for k,((a,t,b),(A,U,B)) in enumerate(zip(drum,drum[1:])):
 walls[f'kings{k}']=dict(photo=48,corners=[(a,t),(A,U),(A,B),(a,b)],height=7.4,on=[('4533731',[5,4,3,2,1,0,14,13][k],0,None)])
walls['kingsbay']=dict(photo=48,corners=[(442,98),(500,106),(500,384),(442,392)],height=7.2,on=[('4533731',11,0,3.6)])

PIXELS=64 # texture pixels per metre
MARGIN=.004

def solve(corners):
 """Homography from the unit wall rectangle to the photograph."""
 import numpy as np
 rows=[];values=[]
 for (u,v),(x,y) in zip([(0,0),(1,0),(1,1),(0,1)],corners):
  rows.extend([[u,v,1,0,0,0,-x*u,-x*v],[0,0,0,u,v,1,-y*u,-y*v]])
  values.extend([x,y])
 return np.append(np.linalg.solve(np.array(rows,float),values),1).reshape(3,3)

def skyline(wall):
 """Roof line as (u,v): u runs left to right, v is 0 at the eaves, 1 at the ground."""
 import numpy as np
 if 'skyline' not in wall:return [(0,0),(1,0)]
 inverse=np.linalg.inv(solve(wall['corners']))
 points=[]
 for x,y in wall['skyline']:
  a,b,w=inverse@[x,y,1]
  points.append((float(a/w),float(b/w)))
 points[0]=(0,points[0][1]);points[-1]=(1,points[-1][1])
 assert all(a<b for (a,_),(b,_) in zip(points,points[1:])),wall
 return points

def panels(lengths):
 """Group the walls by OSM edge as (from, to, name, wall, u from, u to), fitting lengths."""
 edges={}
 for name,wall in walls.items():
  spans=[(i,j,a,lengths[i,j] if b is None else min(b,lengths[i,j])) for i,j,a,b in wall['on']]
  total=sum(b-a for *_,a,b in spans);done=0
  for i,j,a,b in spans:
   edges.setdefault((i,j),[]).append((a,b,name,wall,done/total,(done+b-a)/total))
   done+=b-a
 for spans in edges.values():
  spans.sort(key=lambda s:s[0])
  assert all(p[1]<=q[0]+.01 for p,q in zip(spans,spans[1:])),spans
 return edges

def fetch(folder):
 """Download missing originals from Commons, slowly, as 1920-wide copies."""
 folder.mkdir(parents=True,exist_ok=True)
 agent={'User-Agent':'ashford-facades/1.0'}
 missing={'File:'+t:n for n,t in sources.items() if not (folder/f'{n}.jpg').exists()}
 if not missing:return
 query=urlencode(dict(action='query',format='json',prop='imageinfo',iiprop='url',iiurlwidth=1920,titles='|'.join(missing)))
 with urlopen(Request('https://commons.wikimedia.org/w/api.php?'+query,headers=agent),timeout=60) as r:pages=json.load(r)['query']['pages']
 for page in pages.values():
  time.sleep(3)
  with urlopen(Request(page['imageinfo'][0]['thumburl'],headers=agent),timeout=60) as r:data=r.read()
  (folder/f"{missing[page['title']]}.jpg").write_bytes(data)

def straighten(folder,only=()):
 import cv2,numpy as np
 for name,wall in walls.items():
  if only and name not in only:continue
  image=cv2.imread(str(folder/f"{wall['photo']}.jpg"))
  width=sum((b or 1.7)-a for *_,a,b in wall['on'])
  top=min(v for _,v in skyline(wall))-(MARGIN if 'skyline' in wall else 0)
  W=round(width*PIXELS);H=round(wall['height']*(1-top)*PIXELS)
  to_wall=np.array([[1/W,0,0],[0,(1-top)/H,top],[0,0,1]])
  M=solve(wall['corners'])@to_wall
  flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP
  out=cv2.warpPerspective(image,M,(W,H),flags=flags,borderMode=cv2.BORDER_REPLICATE)
  if 'fill' in wall:
   # Another photograph of the same wall covers what the frame cut off.
   number,corners=wall['fill']
   other=cv2.imread(str(folder/f'{number}.jpg'))
   other=cv2.warpPerspective(other,solve(corners)@to_wall,(W,H),flags=flags,borderMode=cv2.BORDER_REPLICATE)
   inside=cv2.warpPerspective(np.full(image.shape[:2],255,'uint8'),M,(W,H),flags=cv2.INTER_NEAREST|cv2.WARP_INVERSE_MAP)
   inside=cv2.blur(cv2.erode(inside,np.ones((13,13)),borderValue=255),(11,11))[...,None]/255
   seen=inside[...,0]>.99
   gain=np.median(out[:H//3][seen[:H//3]],axis=0)/np.median(other[:H//3][seen[:H//3]],axis=0)
   out=(out*inside+(other*gain).clip(0,255)*(1-inside)).astype('uint8')
  for x0,y0,x1,y1,x,y in wall.get('patches',[]):
   a,b,c,d=round(x0*W),round(y0*H),round(x1*W),round(y1*H);s,t=round(x*W),round(y*H)
   part=out[t:t+d-b,s:s+c-a].astype(float)
   mask=np.zeros((d-b,c-a));mask[3:-3,3:-3]=1
   mask=cv2.blur(mask,(5,5))[...,None]
   out[b:d,a:c]=(part*mask+out[b:d,a:c]*(1-mask)).astype('uint8')
  for x0,x1,y0,y1 in wall.get('posts',[]):
   a,b,c,d=round(x0*W),round(x1*W),round(y0*H),round(y1*H);n=b-a
   left=out[c:d,a-n:a][:,::-1] if a>=n else None
   right=out[c:d,b:b+n][:,::-1]
   ramp=np.linspace(0,1,n)[None,:,None]
   out[c:d,a:b]=right if left is None else (left*(1-ramp)+right*ramp).astype('uint8')
  cv2.imwrite(f'public/photos/{name}.jpg',out,[cv2.IMWRITE_JPEG_QUALITY,82])
  print(name,W,H)

if __name__=='__main__':
 originals=Path('survey/input/photos')
 fetch(originals)
 straighten(originals,sys.argv[1:])
