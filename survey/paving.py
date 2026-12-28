"""Draw the High Street surface plan in local metres. Run from the project root."""
import json
from math import sin,cos,pi
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import numpy as np
import cv2
import shapely as sh
import street

# Shear the 400 m corridor to follow the street, then pack two halves into
# one 4k texture. The layout and the repeating fine grain have separate scales.
S=60
def pixel(x,z):
    return round((x+200)*S),round((z-.225*x+32)*S)
def points(ps):return [pixel(*p) for p in ps]
clay='#916f60'
stone='#898682'
asphalt='#50545a'
kerb='#b4b2a9'
yellow='#d4b86b'
white='#dad8cc'
drain='#373735'
# Two edges of the moving lane, from North St through the bend to Station Rd.
# The north edge separates the carriageway from the angled bays in 39–47.
north=[(9,-10.4),(14,-8.55),(28,-5.7),(33,-4.7),(37,-2.7),(43,1.25),
 (49,5),(55,7.95),(60,9.15),(70,11.5),(78,13.05),(81,13.75),(85,15.6),
 (89,17.8),(93,19.05),(110,22.4),(118,23.9),(123,23.75),(135,22.65),
 (150,21.1),(166,19.3),(172,18.8),(177,19.9),(185,22.3),(193,24.7)]
south=[(9,-6.15),(14,-4.25),(28,-1.35),(33,.1),(37,2.48),(43,6.45),
 (49,10.2),(55,12.9),(60,14.1),(70,16.4),(78,17.95),(81,18.65),(85,20.4),
 (89,22.32),(93,23.65),(110,26.95),(118,28.4),(123,28.25),(135,27.15),
 (150,25.6),(166,23.8),(172,23.35),(177,24.4),(185,26.8),(193,29.4)]
def between(edge,x):return float(np.interp(x,*zip(*edge)))
def trace(edge,start,end,offset=0):
    return [(x,between(edge,x)+offset) for x in [start,*[x for x,z in edge if start<x<end],end]]

def plan(trees,future=False):
    im=Image.new('RGB',(400*S,56*S))
    d=ImageDraw.Draw(im)
    def line(ps,col,w):d.line(points(ps),col,round(w*S),joint='curve')
    def poly(ps,col):d.polygon(points(ps),col)
    def stripe(ps,w,col):line(ps,col,w)
    def rect(x,z,a,w,h,col):
        poly([(x+u*cos(a)-v*sin(a),z+u*sin(a)+v*cos(a)) for u,v in
              [(-w,-h),(w,-h),(w,h),(-w,h)]],col)

    # Red herringbone paving goes up to the shop thresholds. Grey sett
    # bands and drainage channels break up the pedestrian precinct.
    west=[(-182,-48),(-166,-46),(-150,-40),(-130,-33),(-118,-28.8),
          (-110,-26),(-97,-22),(-85,-18.5),(-76,-17.2)]
    east=[(-76,-17.2),(-68,-20.1),(-48,-16.2),(-29,-12.9),(-12,-10.1),(0,-9.2),(12,-7.6)]
    centre=[(x,(a+b)/2) for (x,a),(_,b) in zip(north,south)]
    stripe(west+east[1:],19,clay)
    stripe([(-80,-6),(-70,-3),(-52,1.2),(-31,6.4),(-16,7)],14,clay)
    stripe([(6,-8),(21,1),(40,8),(48,10)],20,clay)
    stripe(centre,31,clay)
    stripe(trace(west,-180,-123),2.35,stone)
    stripe(trace(west,-108,-83),4.95,stone)
    for side in [-1,1]:
        line(trace(west,-173,-126,3.45*side),drain,.12)
        line(trace(west,-109,-86,2.52*side),'#6d6459',.17)
        line(trace(east,-66,5,3.05*side),drain,.11)
    for x1,x2 in [(-64,-55),(-47,-42),(-34,-19),(-15,-6)]:
        stripe(trace(east,x1,x2,-1.9),2.1,'#868584')
    for x in [-156,-137,-104,-28,-11]:
        z=between(west if x<-70 else east,x)
        rect(x,z,.28,.51,3.6,stone)
    # Market square paving and the setback pavement behind the trees.
    poly([(23,0),(37,1),(54,11),(60,20),(31,17),(22,14)],stone)
    poly([(47,-6),(84,-2),(122,5),(145,9),(145,20),(130,21),(91,16),(72,10),(55,7)],stone)
    poly([(76,3),(89,3),(94,5),(94,19.4),(79,15)],clay)
    poly([(94,10),(122,15),(124,23),(94,19)],stone)
    # The north/south road at the end of the street.
    junction=[(201,-2),(196.8,26),(194,42)]
    traffic=[sh.LineString(junction).buffer(4.25),sh.Polygon(north+south[::-1])]
    stripe(junction,8.5,asphalt)
    poly(north+south[::-1],asphalt)
    # Recessed bays with sawtooth kerbs and white broken dividers.
    for first,count,step in [(55,6,4.0),(94,7,3.72)]:
        last=first+step*count
        edge=[]
        for i in range(count):
            x=first+i*step
            edge.extend([(x,between(north,x)-5.4),(x+step*.55,between(north,x)-3.4)])
        edge.append((last,between(north,last)-5.4))
        bay=edge+trace(north,first,last,.1)[::-1]
        traffic.append(sh.Polygon(bay))
        poly(bay,'#43464a')
        line(edge,kerb,.16)
        for i in range(count):
            x=first+i*step
            z=between(north,x)
            for t in [.12,.37,.62,.87]:
                line([(x+2.1*(1-t),z-3.4+3*t),(x+2.1*(.86-t),z-3.4+3*(t+.14))],white,.06)
            line([(x,z-.4),(x+.45,z-.69)],white,.06)
    for edge,x1,x2,side in [(south,133,174,1),(south,58,79,1),(north,124,135,-1),(south,21,35,1)]:
        outer=trace(edge,x1,x2,side*2.05)
        bay=outer+trace(edge,x1,x2)[::-1]
        traffic.append(sh.Polygon(bay))
        poly(bay,'#494b50')
        line(outer,kerb,.18)
        for x in range(x1,x2,6):
            z=between(edge,x)
            for t in [.15,1.62]:line([(x,z+t*side),(x,z+(t+.38)*side)],white,.06)
    for edge,side,sections in [(north,1,[(10,54),(79,93),(136,193)]),(south,-1,[(11,20),(36,57),(79,133),(174,193)])]:
        line(edge,drain,.32)
        line(edge,kerb,.21)
        for lo,hi in sections:
            for t in [.32,.475]:line(trace(edge,lo,hi,t*side),yellow,.063)
            x=lo
            while x<hi:
                z=between(edge,x)
                line([(x,z-.11),(x,z+.11)],'#7a766d',.05)
                x+=1.05
        for x in range(19,186,13):
            z=between(edge,x)
            a=np.arctan(between(edge,x+.5)-between(edge,x-.5))
            rect(x,z+.25*side,a,.24,.115,drain)
            for t in range(-2,3):
                rect(x+.09*t*cos(a),z+.25*side+.09*t*sin(a),a,.019,.1,'#86817a')
    for dz in [0,.32]:
        for j in range(7):
            z=24.65+j*.69
            line([(193+dz-.17*(z-24),z),(193+dz-.17*(z-23.6),z+.4)],white,.11)
    # SLOW and the red-bordered pedestrian warning at the fountain bend.
    for x in [48,87]:
        z=(between(north,x)+between(south,x))/2
        a=np.arctan(between(north,x+.5)-between(north,x-.5))
        def at(u,v):return (x+u*cos(a)-v*sin(a),z+u*sin(a)+v*cos(a))
        tri=[at(-.83,0),at(.62,-.84),at(.62,.84)]
        poly(tri,white);line(tri+[tri[0]],'#ad4b40',.13)
        # Walking figure on the warning triangle.
        line([at(-.18,.06),at(.15,.02),at(.38,-.22)],drain,.085)
        line([at(.12,.03),at(.39,.24)],drain,.079)
        line([at(.06,-.23),at(-.12,.01),at(-.01,.2),at(.14,.25)],drain,.062)
        poly([at(-.30+.084*cos(t),.075+.084*sin(t)) for t in np.arange(0,2*pi,.4)],drain)
        # Letters are painted across the lane, readable approaching from the east.
        stamp=Image.new('L',(3*S,2*S))
        ImageDraw.Draw(stamp).text((1.5*S,S),'SLOW',font=ImageFont.load_default(size=S),anchor='mm',fill=255)
        stamp=stamp.rotate(90,expand=True)
        for i in range(stamp.width):
            for j in range(stamp.height):
                if stamp.getpixel((i,j))>110:d.point(pixel(*at(1.75+(i-S)/S,(j-1.5*S)/S)),white)
    if future:
        # Pave the entire carriageway and parking, preserving the cross street.
        for shape in traffic[1:]:
            poly(list(shape.buffer(.24).exterior.coords),clay)
        stripe(centre,3.25,'#b69e83')
        stripe(centre,3.02,stone)
        stripe(centre,2.65,'#a79d8e')
        for x,z,r in [(-85.25,-17.96,5.6),(86,10,6.6)]:
            for radius,col in [(r,'#c1aa8b'),(r-.22,clay)]:
                poly([(x+radius*cos(t),z+radius*sin(t)) for t in np.arange(0,2*pi,.05)],col)
    # Validate against the same lane and parking boundaries that we draw.
    road=sh.union_all(traffic)
    for x,z,a in street.benches:
        seat=sh.LineString([(x+t*cos(a),z+t*sin(a)) for t in (-.94,.94)])
        if road.distance(seat)<.4:raise ValueError(f'Bench on road at {x}, {z}')
    for x,z in street.bollards:
        if road.distance(sh.Point(x,z))<.1:raise ValueError(f'Bollard on road at {x}, {z}')
    for x,z,*_ in trees:
        if road.distance(sh.Point(x,z))<1.32:raise ValueError(f'Tree pit on road at {x}, {z}')
        if not (-120<x<190 and -33<z<29):continue
        if -116<x<-106 and z<0:continue
        a=.2 if x<90 else -.48
        rect(x,z,a,.93,.93,'#837b6b')
        rect(x,z,a,.86,.86,'#c2b399')
        rect(x,z,a,.76,.76,'#67543c')
    return im.resize((8000,1120),Image.Resampling.BILINEAR)

def grain():
    # Tileable 4.8 m square. Red is 2:1 herringbone, green is granite
    # setts, blue is aggregate. Mipmaps keep the fine joints stable.
    rng=np.random.default_rng(44)
    n=960
    def field(k):
        return cv2.resize(rng.standard_normal((k,k)),(n,n),interpolation=cv2.INTER_CUBIC)
    grit=field(n)*12+field(280)*6+field(64)*3
    y,x=np.indices((n,n))
    def blocks(u,v,w,h,shade):
        dx=np.minimum(u,w-1-u)
        dy=np.minimum(v,h-1-v)
        d=np.minimum(dx,dy)+field(600)*.22
        return 135+shade+grit*.72-64*np.clip(1-d,0,1)+np.where((d<1.6)&(u<w-1)&(v<h-1),14,0)
    i,j=x//20,y//20
    mode=(i-j)%4
    horizontal=mode<2
    u=np.where(horizontal,x%20+20*(mode==1),y%20+20*(mode==2))
    v=np.where(horizontal,y,x)%20
    shade=rng.normal(0,14,(48,48))
    brick=blocks(u,v,40,20,shade[(j-(mode==2))%48,(i-(mode==1))%48])
    off=x+(y//30%2)*20
    stone=blocks(off%40,y%30,40,30,rng.normal(0,11,(32,24))[y//30,off//40%24])
    return np.stack([brick,stone,128+grit],axis=2).clip(0,255).astype('uint8')

if __name__=='__main__':
    trees=[street.tree_bases.get(tuple(p),p) for p,h in json.loads(Path('survey/features.json').read_text())['trees']]
    layout=np.array(plan(trees))
    Image.fromarray(np.vstack(np.hsplit(layout,2))).save('public/surfaces.png')
    Image.fromarray(grain()).save('public/grain.png')
    layout=np.array(plan(trees,True))
    Image.fromarray(np.vstack(np.hsplit(layout,2))).save('public/promenade.png')
