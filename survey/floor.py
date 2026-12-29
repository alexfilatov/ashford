"""Two calm paving patterns for Possible future, in one stone.

Writes public/floor.png, a tileable 4.8 m square of shades where 180 leaves the
stone unchanged. Red holds soft fans for the middle of the street and green holds
plain half-lapped pavers for both sides. Needs only NumPy and Pillow.
"""
import numpy as np
from PIL import Image

L,N=4.8,1200
rng=np.random.default_rng(12)
q=(np.arange(N)+.5)*L/N
u,v=np.meshgrid(q,q)

def shade(i,j,edge,amount,base=1.):
    tone=rng.normal(0,amount,(256,256)).clip(-2*amount,2*amount)
    return base*(1+tone[i%256,j%256])*np.where(edge<.004,.84,1)

def fans(r=1.2,sett=.1):
    # Overlapping scallops. The first one to claim a point lies on top.
    ring,seg,edge=np.zeros((N,N),int),np.zeros((N,N),int),np.zeros((N,N))
    free=np.ones((N,N),bool)
    for row in range(-1,6):
        for col in range(-1,4):
            du,dv=u-(2*col+row%2)*r,v-row*r
            d=np.hypot(du,dv)
            m=free&(d<r)
            free&=~m
            k=np.floor(d/sett).astype(int)
            n=np.maximum(6,np.round(2*np.pi*(k+.5)))
            t=(np.arctan2(dv,du)/(2*np.pi)%1)*n
            e=np.minimum(np.minimum(d%sett,sett-d%sett),np.minimum(t%1,1-t%1)*2*np.pi*d/n)
            ring[m],seg[m],edge[m]=k[m],(np.floor(t).astype(int)+41*(row%4)+17*(col%2))[m],e[m]
    # The outer course is a little darker, which is all that draws the fan.
    return shade(seg,ring,edge,.03,np.where(ring==round(r/sett)-1,.91,1))

def pavers(a=.2,b=.4):
    j=np.floor(v/a).astype(int)
    w=u+(j%2)*b/2
    i=np.floor(w/b).astype(int)%round(L/b)
    return shade(i,j,np.minimum(np.minimum(v%a,a-v%a),np.minimum(w%b,b-w%b)),.03)

if __name__=='__main__':
    image=np.stack([fans(),pavers(),np.ones((N,N))],2)*180
    Image.fromarray(image.clip(0,255).astype('uint8')).save('public/floor.png',optimize=True)
