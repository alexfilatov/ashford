"""Repaint pictures as oils, stroke by stroke. Writes public/oil from public/photos, plus a sky and a tile of loose brushwork."""
import glob,math,os,sys
from concurrent.futures import ProcessPoolExecutor
import cv2
import numpy as np
OUT='public/oil/'
def brushes(width,length,rng,angles=36,kinds=4):
 # Stamps of paint: how much covers the canvas, and how thick it lies in the ridges left by the bristles.
 out=[]
 w,l=max(3,round(width)),max(6,round(length))
 size=int(math.hypot(w,l))+4
 for _ in range(kinds):
  hair=cv2.GaussianBlur(rng.random((w*2,1)),(1,3),0).repeat(l*2,1)
  hair=(hair-hair.min())/(np.ptp(hair)+1e-6)
  v,u=np.mgrid[0:w*2,0:l*2]
  v=np.abs(v/(w*2-1)*2-1);u=u/(l*2-1)
  ragged=rng.random((w*2,1))*.22
  body=np.clip((1-v**4)*3,0,1)*np.clip((u-ragged*.3)*14,0,1)*np.clip((1-ragged-u)*7,0,1)
  cover=np.clip(body*(.72+.5*hair),0,1).astype('float32')
  thick=(body*(.35+.65*hair)*(.75+.5*v**2)).astype('float32')
  row=[]
  for k in range(angles):
   m=cv2.getRotationMatrix2D((l,w),-k*180/angles,.5)
   m[:,2]+=[size/2-l,size/2-w]
   row.append([cv2.warpAffine(x,m,(size,size),flags=cv2.INTER_AREA) for x in (cover,thick)])
  out.append(row)
 return out,size
def flow(grey,sigma):
 # Direction along the edges, so that strokes follow window frames, roofs and faces.
 gx,gy=[cv2.Sobel(grey,cv2.CV_32F,*d,ksize=3) for d in [(1,0),(0,1)]]
 xx,yy,xy=[cv2.GaussianBlur(k,(0,0),sigma) for k in (gx*gx,gy*gy,gx*gy)]
 return .5*np.arctan2(2*xy,xx-yy)+math.pi/2
def strokes(canvas,height,target,angle,width,length,rng,step=.55,threshold=0,vary=.05,wrap=False,strength=.95):
 h,w=target.shape[:2]
 stamps,size=brushes(width,length,rng)
 gap=max(2,width*step*1.5)
 ys,xs=np.mgrid[0:h:gap,0:w:gap]
 spots=np.stack([ys.ravel(),xs.ravel()],1)+rng.uniform(-gap/2,gap/2,(ys.size,2))
 rng.shuffle(spots)
 spots=spots.astype(int)
 spots=spots%[h,w] if wrap else np.clip(spots,0,[h-1,w-1])
 if threshold:
  miss=cv2.GaussianBlur(np.abs(canvas-target).sum(2),(0,0),max(1,width*.4))
  spots=spots[miss[spots[:,0],spots[:,1]]>threshold]
 half=size//2
 for y,x in spots:
  k=int(round((angle[y,x]+rng.normal(0,.12))/math.pi*36))%36
  cover,thick=stamps[rng.integers(4)][k]
  colour=target[y,x]*(1+rng.normal(0,vary))+rng.normal(0,vary*.22,3)
  if wrap:
   box=np.ix_(np.arange(y-half,y-half+size)%h,np.arange(x-half,x-half+size)%w)
   c,t=cover,thick
  else:
   a,b=max(0,y-half),max(0,x-half)
   A,B=min(h,y-half+size),min(w,x-half+size)
   box=(slice(a,A),slice(b,B))
   c,t=[m[a-y+half:A-y+half,b-x+half:B-x+half] for m in (cover,thick)]
  c=c*strength
  canvas[box]+=(colour-canvas[box])*c[...,None]
  height[box]+=(t*min(1.6,.5+width/14)-height[box])*c
 return canvas,height
def light(height,wrap=False):
 # A window to the upper left picks out the ridges.
 if wrap:gx,gy=[np.roll(height,-1,k)-np.roll(height,1,k) for k in (1,0)]
 else:gy,gx=np.gradient(height)[0]*2,np.gradient(height)[1]*2
 return np.clip((gx*.6+gy*.8),-1,1)
def rich(img):
 # Oils are deeper than photographs: warmer lights, cooler darks and more colour.
 grey=img.mean(2,keepdims=True)
 img=grey+(img-grey)*1.32
 img=np.clip(img,0,1)
 img=img+(img*img*(3-2*img)-img)*.35
 return np.clip(img+(grey-.45)*np.array([-.05,.0,.05]),0,1) # BGR
def paint(img,scale=2,layers=(34,17,9,5),seed=1):
 rng=np.random.default_rng(seed)
 img=cv2.resize(img,None,fx=scale,fy=scale,interpolation=cv2.INTER_CUBIC)
 img=rich(cv2.bilateralFilter(img,7,30,7).astype('float32')/255).astype('float32')
 grey=cv2.cvtColor(img,cv2.COLOR_BGR2GRAY)
 canvas=np.full_like(img,.4)*np.float32([.7,.85,1])
 height=np.zeros(img.shape[:2],'float32')
 for n,width in enumerate(layers):
  target=cv2.GaussianBlur(img,(0,0),width*.28)
  strokes(canvas,height,target,flow(grey,max(2,width*.6)),width,width*(3.2 if n<3 else 3.8),rng,threshold=0 if n<1 else [0,.10,.12,.15][n])
 return np.clip((canvas+light(height)[...,None]*.16)*255,0,255).astype('uint8')
def loose(size=1024,seed=4):
 # Red: light and dark strokes. Green: ridges. Blue: warm and cool strokes. Mid grey changes nothing.
 rng=np.random.default_rng(seed)
 def cloud(waves):
  y,x=np.mgrid[0:size,0:size]/size*2*math.pi
  return sum(np.sin(x*rng.integers(-n,n+1)+y*rng.integers(-n,n+1)+rng.uniform(0,7))/n**.5 for n in waves)
 angle=(math.pi/2+cloud([1,1,2,2])*.42).astype('float32')
 target=np.stack([np.clip(.5+rng.normal(0,.15,(size,size)),0,1),np.full((size,size),.5),np.clip(.5+rng.normal(0,.17,(size,size)),0,1)],2).astype('float32')
 canvas=np.full((size,size,3),.5,'float32');height=np.zeros((size,size),'float32')
 for width in (58,34,22):strokes(canvas,height,target,angle,width,width*3.4,rng,wrap=True,vary=.02,strength=.85)
 canvas[...,1]=np.clip(.5+light(height,True)*1.5,0,1)
 for k in (0,2):canvas[...,k]+=.5-canvas[...,k].mean()
 return np.clip(canvas[...,::-1][...,[2,1,0]]*255,0,255).astype('uint8')
def sky(w=2048,h=1024,seed=9):
 # A whole turn of the horizon, with heaped Kentish clouds. The ground hides the lower half.
 rng=np.random.default_rng(seed)
 up=np.clip(1-np.arange(h)/(h/2),0,1)[:,None]
 noise=np.zeros((h,w),'float32')
 for n in range(6):
  a,b=6*2**n,5*2**n
  cells=rng.random((b,a),dtype='float32');cells=np.concatenate([cells[:,-2:],cells,cells[:,:2]],1)
  big=cv2.resize(cells,(round(w*(a+4)/a),h),interpolation=cv2.INTER_CUBIC)
  noise+=big[:,round(w*2/a):][:,:w]*.55**n
 noise=(noise-noise.min())/np.ptp(noise)
 heap=np.clip((noise-.5+.06*np.sin(up*9))*4.2,0,1)
 lit=np.clip((noise-cv2.GaussianBlur(np.roll(noise,(22,14),(0,1)),(0,0),9))*4+.62,0,1)[...,None]
 def bgr(c):return np.float32([int(c[k:k+2],16)/255 for k in (4,2,0)])
 blue=bgr('dfe6dc')*(1-up[...,None]**.55)+bgr('5f95bd')*up[...,None]**.55
 white=bgr('a9b3c4')*(1-lit)+bgr('fff6e2')*lit
 img=(blue*(1-heap[...,None])+white*heap[...,None]).astype('float32')
 grey=cv2.cvtColor(img,cv2.COLOR_BGR2GRAY)
 canvas=img.copy();height=np.zeros((h,w),'float32')
 for width,cut in [(44,0),(26,0),(14,.07)]:strokes(canvas,height,cv2.GaussianBlur(img,(0,0),width*.25),flow(grey,width*.7),width,width*3.2,rng,wrap=True,threshold=cut,vary=.02)
 return np.clip((canvas+light(height,True)[...,None]*.1)*255,0,255).astype('uint8')
def save(name,img,quality=74):cv2.imwrite(OUT+name,img,[cv2.IMWRITE_JPEG_QUALITY,quality,cv2.IMWRITE_JPEG_OPTIMIZE,1])
def job(name):
 if name=='sky':save('sky.jpg',sky())
 elif name=='strokes':save('strokes.jpg',loose(),90)
 else:save(name+'.jpg',paint(cv2.imread(f'public/photos/{name}.jpg'),1 if name in ['2','35'] else 1.7,seed=sum(map(ord,name))))
if __name__=='__main__':
 cv2.setNumThreads(1)
 os.makedirs(OUT,exist_ok=True)
 names=sys.argv[1:] or ['sky','strokes']+[os.path.basename(f)[:-4] for f in sorted(glob.glob('public/photos/*.jpg'))]
 with ProcessPoolExecutor(6) as pool:list(pool.map(job,names))
