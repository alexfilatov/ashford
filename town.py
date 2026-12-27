from math import *
from random import choice,uniform as u,seed
import struct,json,base64
seed(14)
data=bytearray()
def face(c,*p):
 a,b,d=p[:3]; v,w=[[j-i for i,j in zip(a,k)] for k in (b,d)]
 x,y,z=[v[i-2]*w[i-1]-v[i-1]*w[i-2] for i in range(3)]
 l=hypot(x,y,z) or 1
 rgb=bytes.fromhex(c)
 for i in range(2,len(p)):
  for X,Y,Z in (a,p[i-1],p[i]):
   data.extend(struct.pack('<6f4B',X,Z,-Y,x/l,z/l,-y/l,*rgb,255))
def shape(c,x,y,h,r,H,R=None,n=10,aspect=1):
 R=r if R==None else R
 def ring(z,s):return [(x+s*cos(i*tau/n+pi/n),y+s*sin(i*tau/n+pi/n)*aspect,z) for i in range(n)]
 a,b=ring(h,r),ring(h+H,R)
 face(c,*b);face(c,*a[::-1])
 for i in range(n):face(c,a[i-1],a[i],b[i],b[i-1])
def box(c,x,y,z,w,d,h):
 a,b=[[(x+i*w/2,y+j*d/2,k) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]] for k in [z,z+h]]
 face(c,*b);face(c,*a[::-1])
 for i in range(4):face(c,a[i-1],a[i],b[i],b[i-1])
def roof(c,x,y,z,w,d,h):
 a,b,e,f=[(x+i*w/2,y+j*d/2,z) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 p,q=(a[0],y,z+h),(b[0],y,z+h)
 face(c,a,b,q,p);face(c,e,f,p,q);face(c,f,a,p);face(c,b,e,q)
iv='fff1cf';ink='263e44';gold='d7a34c';sl='505567';brick='ab5641';stone='b2a58e'
box('2b4343',0,0,-3,200,112,2.6);box(gold,0,0,-.5,200,112,.2);box('e3d3b9',0,0,-.3,200,112,.3)
box('cfae96',0,21,0,200,20,.03)
for j in [13,17,25,29]:box(iv,0,j,.03,200,.22,.02)
for j in range(-98,99,4):box('e1c5aa',j,21,.031,.1,20,.01)
box('91ac81',15,-31,0,75,44,.12)
for x in [-20,13,49]:box('e3d3b9',x,-31,.12,3,45,.03)
box('e3d3b9',15,-31,.12,76,3,.03)
def row(a,b,y,s,d=13):
 while b-a>2:
  w=u(6,11) if b-a>15 else b-a
  x=a+w/2;a+=w;Y=y-s*d/2;h=choice([7,10,10,10,13]);c=choice([brick,'bd7055','d6a279','f4dcb1','eee2cb','cb8663']);t=choice([ink,'336657','803447','273851','43667a'])
  box(c,x,Y,0,w-.04,d,h);roof(choice([sl,'87483b','9b513e','49525a']),x,Y,h,w,d+.4,u(1.6,3.3))
  box(brick,x+w*.33,Y+1,h+1,.95,1,2.7);box(iv,x+w*.33,Y+1,h+3.6,1.1,1.15,.2)
  for S,F in [(s,y),(-s,y-s*d)]:
   box(iv,x,F,h-.35,w,.35,.32)
   for z in range(4,h,3):
    n=round(w/2.6)
    for i in range(n):
     X=x+w*((i+.5)/n-.5)
     box(iv,X,F,z,1.46,.22,2.15);box('466070',X,F+S*.12,z+.13,1.21,.1,1.87)
     box(iv,X,F+S*.18,z+1.18,1.22,.05,.09);box(iv,X,F+S*.18,z+.1,.075,.05,1.9)
     box(iv,X,F,z,1.65,.55,.14)
  box(t,x,y,0,w-.1,.36,3.6)
  for i in [-1,1]:box('63818a',x+i*w*.28,y+s*.21,.38,w*.34,.08,2.31)
  box(ink,x,y+s*.22,0,1.35,.12,2.7)
  box(gold,x,y+s*.23,2.84,w-.3,.1,.08)
  if u(0,1)<.47:
   for i in range(11):box(iv if i%2 else t,x+w*((i+.5)/11-.5),y+s*.99,2.62,w/11,1.75,.19)
row(-98,-51,32,-1,19);row(-43,4,32,-1,19);row(12,96,32,-1,19)
row(-98,-70,10,1,19);row(-56,-30,10,1,17);row(-13,22,10,1,10);row(26,72,10,1,10);row(79,98,10,1)
row(-16,19,-12,-1,8);row(24,52,-12,-1,8)
row(-98,-72,-17,1);row(-98,-74,-36,1);row(-56,-29,-15,1);row(-57,-32,-35,1)
row(57,74,-10,1);row(80,98,-10,1);row(57,97,-30,1,18)
# curved market end
shape('e5cfa9',-13,5,0,5,9,n=24)
for i in range(9):
 a=pi/2+i*pi/8
 shape(iv,-13+5*cos(a),5+5*sin(a),0,.23,9)
shape(sl,-13,5,9,5.45,2,2,24)
# church
box(stone,12,-31,.1,46,16,9);roof(sl,12,-31,9,47,17,5)
for s in [-1,1]:
 box(stone,12,-31+s*10,0,12,10,11)
 for i in range(-10,36,4):
  box('c8bca5',i,-31+s*8,0,.76,1.8,8.7)
  box(ink,i+1.7,-31+s*8,3,1.7,.12,4)
  box(iv,i+1.7,-31+s*8,3,.11,.22,4)
 for i in range(3):box(ink,9+i*3,-31+s*15,3,1.5,.2,6)
box(stone,12,-31,9,11,11,19)
for z in [15,21,27.7]:box('d4c8ae',12,-31,z,11.7,11.7,.48)
for s in [-1,1]:
 for t in [-1,1]:
  X=12+5*s;Y=-31+5*t
  shape('cabda2',X,Y,11,1.3,19,n=8);shape(stone,X,Y,30,1.32,1.8,.16,8)
  for j in [1,2]:
   box(ink,12+t*j,-31+s*5.5,22,.73,.2,4.4);box(ink,12+s*5.5,-31+t*j,22,.2,.73,4.4)
 for i in range(-4,5,2):
  box(stone,12+i,-31+s*5,28,1,1,1);box(stone,12+s*5,-31+i,28,1,1,1)
# bandstand
X=-33
for r,z in [(5.6,0),(5.2,.26),(4.9,.52)]:shape(stone,X,21,z,r,.28,n=12)
for i in range(12):
 a=i*pi/6;x=X+4.45*cos(a);y=21+4.45*sin(a)
 shape(ink,x,y,.8,.12,4.4);shape(gold,x,y,4.6,.24,.48)
shape(ink,X,21,5,6,.36,n=24);shape('527778',X,21,5.36,6,2.55,1.1,24);shape(ink,X,21,7.9,1.2,1,.15);shape(gold,X,21,8.9,.13,.93)
for x,y in [(i,j) for j in [14,28] for i in [-88,-63,-8,18,47,77,92]]+[(i,-47) for i in [-14,-4,34,43]]+[(-17,-19),(43,-20),(-26,-38),(-65,-25),(53,-35)]:
 shape('67503b',x,y,0,.32,5)
 for i in range(5):shape(choice(['618651','779855','49785b','91a85a']),x+u(-1.7,1.7),y+u(-1.5,1.5),u(3,4.5),2.4,2,1.9,7);shape('769654',x,y,5,2.8,2.8,.9,8)
for x in range(-94,98,15):
 if abs(x-X)<9:continue
 shape(ink,x,26,0,.09,4);shape(iv,x,26,4,.32,.65);shape(ink,x,26,4.65,.44,.35,.06)
 box('875538',x,15,.4,2.6,.7,.17);box('875538',x,14.7,.4,2.6,.12,.68)
 for i in [-1,1]:box(ink,x+i,15,0,.16,.6,.4)
for i in range(62):
 x=u(-96,96);y=u(12,30)
 if abs(x-X)<6:continue
 shape(ink,x,y,0,.2,.75);shape(choice([brick,ink,gold,sl,iv]),x,y,.7,.31,.72,.23);shape('d49971',x,y,1.43,.2,.35,.15)
out='public/ashford.'
linear=[round(255*(i/255)**2.2) for i in range(256)]
for i in range(24,len(data),28):
 for k in range(i,i+3):data[k]=linear[data[k]]
arr=range(len(data)//28)
acc=[dict(bufferView=0,byteOffset=i*12,componentType=5126 if i<2 else 5121,count=len(arr),type='VEC3' if i<2 else 'VEC4') for i in range(3)]
acc[0].update(min=[-100.0,-3.0,-56.0],max=[100.0,31.799999237060547,56.0]);acc[2]['normalized']=True
j=json.dumps(dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(mesh=0,name='Ashford High Street')],meshes=[dict(primitives=[dict(attributes=dict(POSITION=0,NORMAL=1,COLOR_0=2),material=0)])],materials=[dict(doubleSided=True,pbrMetallicRoughness=dict(metallicFactor=0))],buffers=[dict(byteLength=len(data))],bufferViews=[dict(buffer=0,byteLength=len(data),byteStride=28)],accessors=acc)).encode()
j+=b' '*(-len(j)%4)
open(out+'glb','wb').write(struct.pack('<4sIII4s',b'glTF',2,28+len(j)+len(data),len(j),b'JSON')+j+struct.pack('<I4s',len(data),b'BIN\0')+data)
