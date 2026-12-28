"""High Street furniture, estimated in metres from panoramas 12–49."""
from math import sin,cos,pi,hypot
from random import Random

# The ground-plane projections of shots 41 and 42 put the grate east of
# the OSM marker. Lower the terrain under the dish, grading back to the DSM.
X,Z,Y=86,10,-1.43
def paving_level(x,z,y):
    d=hypot(x-X,z-Z)
    return Y-.23+(y-Y+.23)*min(1,max(0,(d-4.5)/2.1))

def fountain(solid,tube):
    rng=Random(42)
    def point(r,a,h):
        return X+r*cos(a),Y+h,Z+r*sin(a)
    def ring(r,h,R,H,palette,count=112,joint=0,offset=0):
        for i in range(count):
            a=(i+offset)*2*pi/count
            b=a+2*pi/count-joint/max(R,r)
            solid(rng.choice(palette.split()),point(r,a,h),point(r,b,h),point(R,b,H),point(R,a,H))
    # Narrow joints over a continuous bed of dark stone. The outer apron
    # covers the seam where the level bowl meets sloping brick paving.
    ring(3.16,.04,4.8,-.21,'504b45')
    for i in range(8):
        r=3.16+i*.205
        ring(r,.046-i*.03125,r+.196,.016-i*.03125,'926c5a 986e59 a47e68 896758 987763',112,.014,i%2*.5)
    ring(2.83,.028,3.19,.04,'48453f')
    ring(2.83,.04,3.19,.052,'aaa592 bdb6a4 b4ad9c 999787',48,.012)
    ring(2.77,.018,2.83,.04,'d6cdb6')
    ring(2.77,-.115,2.77,.018,'736f61')
    ring(.68,-.18,2.78,-.118,'58594e')
    for i in range(23):
        r=.7+.09*i
        tiles='5c9d9b 478b8d 639f99 406e75 87b8ac' if i<7 or i>=18 else 'b5b49c a7a594 c9c3ab bcb69e'
        if i in [7,17,22]:tiles='587571 3f5e60'
        ring(r,-.171+i*.0027,r+.084,-.168+i*.0027,tiles,round(r*70),.006)
    # Patinated cast iron wheel over the dark sump.
    tube('192f31',X,Y-.19,Z,.78,.073,n=72)
    for r,h,R,H,c in [(.71,-.1,.71,.011,'283b3d'),(.71,.011,.75,.027,'638379'),(.75,.027,.81,.009,'47635d'),(.81,.009,.82,-.165,'354441')]:
        ring(r,h,R,H,c,72)
    for i in range(20):
        a=i*pi/10
        for b,B,h,H,c in [(-.125,-.07,-.09,.01,'253e39'),(-.07,.07,.01,.01,'48786a'),(.07,.125,.01,-.09,'31534c')]:
            solid(c,point(.17,a+b,h+.045),point(.71,a+b*.36,h),point(.71,a+B*.36,H),point(.17,a+B,H+.045))
    tube('386257',X,Y-.12,Z,.22,.19,.18,36)
    tube('85978a',X,Y+.07,Z,.18,.025,.15,36)
    tube('142b2a',X,Y+.095,Z,.103,.005,n=32)

# Seat centres and orientation. The local positive depth axis faces the sitter.
benches=[
    (-114,-24.55,.31),(-109.5,-23.15,.31),(-113,-28.65,3.45),(-109,-27.35,3.45),
    (-85,-22.55,3.32),(-80.25,-17.4,1.76),(-88.15,-14.6,.38),
    (-57,5.8,.34),(-21,7.1,.2),(-18.7,-2.3,.2),
    (35,5.3,1.72),(37.8,10.7,.23),(42.2,9.7,-1.42),
    (49.8,6.6,.15),(52.9,4.6,-1.38),(56,6.9,.2),
    (80.7,10.6,-1.45),(83.1,5.95,-.63),(85.55,4.92,-.1),
    (89.4,6,.72),(91.2,8.35,1.22),(90.6,13.4,2.13),(88.25,15.15,2.69),
    (97.6,14,.2),(138,14.5,1.68),(142.1,14.9,-1.47)]
bollards=[(78,16),(80.5,16.4),(83,16.8),(85.5,17.25),(89,18),(92,18.65),(94.6,19.25)]

def furniture(solid,tube,ground):
    iron='263034'
    # Match leg lengths to the actual two-metre terrain triangles, including
    # the fountain apron. Sampling raw LiDAR here can leave feet suspended.
    def floor(x,z):
        a,b=x-x%2,z-z%2
        u,v=(x-a)/2,(z-b)/2
        def height(i,j):
            return paving_level(i,j,ground(i,j))
        y=height(a,b)*(1-max(u,v))+height(a+2,b+2)*min(u,v)
        y+=height(a+2,b)*(u-v) if u>v else height(a,b+2)*(v-u)
        d=hypot(x-X,z-Z)
        return max(y,Y+.052-.153*(d-3.16)) if 3.16<=d<4.8 else y
    for x,z in bollards:
        y=floor(x,z)
        for r,h,H,R in [(.096,-.08,.08,.09),(.07,.08,.79,.055),(.086,.79,.83,.08),(.08,.83,.88,.1),(.1,.88,.92,.045)]:
            tube(iron,x,y+h,z,r,H-h,R,12)
    for x,z,a in benches:
        y=floor(x,z)
        def pt(u,v,w):
            return x+u*cos(a)-w*sin(a),y+v,z+u*sin(a)+w*cos(a)
        def rail(c,u,v,w,width,height,depth,tilt=0):
            def corner(i,j,k):
                return pt(u+i*width/2,v+(j*height*cos(tilt)+k*depth*sin(tilt))/2,w+(k*depth*cos(tilt)-j*height*sin(tilt))/2)
            bot,top=[[corner(i,j,k) for i,k in [(-1,-1),(1,-1),(1,1),(-1,1)]] for j in [-1,1]]
            solid(c,*top[::-1]);solid(c,*bot)
            for i in range(4):solid(c,bot[i-1],top[i-1],top[i],bot[i])
        for i,c in enumerate(['69432c','85573c','956549','754930','875738']):
            rail(c,0,.46+.004*(i-2)**2,-.185+i*.096,1.86,.04,.084)
            rail(c,0,.553+i*.089,-.217-.016*i,1.86,.077,.035,.18)
        rail(iron,0,.31,0,1.64,.047,.045)
        for u in [-.82,.82]:
            for w in [-.18,.18]:
                X0,_,Z0=pt(u,0,w)
                low=floor(X0,Z0)-.06
                tube(iron,X0,low,Z0,.043,y+.435-low,.03,8)
                tube(iron,X0,low,Z0,.06,.095,n=8)
            rail(iron,u,.42,0,.067,.065,.49)
            rail(iron,u,.7,-.288,.05,.59,.05,.18)
            rail(iron,u,.68,-.015,.058,.046,.53)
            rail(iron,u,.567,.207,.046,.21,.046)
            for v,w in [(.7,.228),(.98,-.34)]:
                px,py,pz=pt(u,v,w)
                tube(iron,px,py-.037,pz,.046,.066,.029,10)
