"""Project the Bank and North Street surveys onto the core and district meshes."""
import base64
import json
from pathlib import Path

import cv2
import numpy as np
import shapely as sh

from panoramas import project

tiles = Path('public/tiles')
out = Path('public/side-streets')
out.mkdir(exist_ok=True)
district = json.loads((tiles/'district.json').read_text())
ref = np.array(json.loads(Path('survey/features.json').read_text())['ref'])
grid = np.load('survey/input/grid.npz')
terrain = np.frombuffer(base64.b64decode(district['terrain']), '<i2').reshape(253,253)
poses = {}
for path in Path('../screenshots2').glob('*.json'):
    k = int(path.name.split('_')[0])
    # Include the approaches from the bandstand and High Street.
    if k not in {59,60,61,74,75,77} and not 91 <= k <= 161:
        continue
    pose = json.loads(path.read_text())
    p = np.linalg.solve((ref[1:]-ref[0]).T, [pose['lng'],pose['lat']]-ref[0])*[200,100]
    poses[k] = p,pose,path.with_suffix('.jpg')
assert len(poses)==77
rings = [r[2][0] for r in district['buildings']] + district['core']
tree = sh.STRtree([sh.Polygon(r).buffer(-.08) for r in rings])
points = np.array([v[0] for v in poses.values()])
fine = {}
rows = []
for i,ring in enumerate(rings):
    c = np.array(ring)
    core = i >= len(district['buildings'])
    if core:
        c = c[::-1]
    if np.min(np.linalg.norm(c[:,None,:]-points,axis=2)) > 37:
        continue
    for j,a in enumerate(c):
        delta = c[(j+1)%len(c)]-a
        length = np.linalg.norm(delta)
        if length < 1.6:
            continue
        u = delta/length
        n = u[::-1]*[-1,1]
        # Split long walls at changes in viewpoint. Reject views through other buildings.
        count = int(np.ceil(length/13))
        for part in range(count):
            w = length/count
            start = a+u*part*w
            m = start+u*w/2
            if abs(m[1]-m[0]*.22)<11 and abs(n[1])>.65:
                continue
            choices = []
            for k,(p,_,_) in poses.items():
                h = (p-m)@n
                s = abs((p-m)@u)
                if not 1.9<h<21 or s>min(11,h*1.25):
                    continue
                if any(len(tree.query(sh.LineString([p,m+u*w*t]),predicate='intersects')) for t in (0,-.36,.36)):
                    continue
                choices.append((h+2*s,k))
            if not choices:
                continue
            camera = min(choices)[1]
            if core:
                x,z = np.rint(m-n*1.6+[379.5,184.5]).astype(int)
                height = np.median(grid['height'][z-1:z+2,x-1:x+2])-.55
            else:
                tile,top,_ = district['buildings'][i]
                if tile not in fine:
                    fine[tile]={r[0]:r[2] for r in json.loads((tiles/(tile+'.json')).read_text())}
                pieces = fine[tile].get(i,[])
                if j<len(pieces) and pieces[j]:
                    top=min([top]+[min(y,Y) for l,y,r,Y in pieces[j] if l<(part+1)/count and r>part/count])
                x,z = np.rint((m+[1088,1024])/8).astype(int)
                height=top-terrain[z,x]/100
            rows.append([camera,*start,*(start+w*u),round(float(np.clip(height,3.1,11.5)),2)])
rows.sort(key=lambda r:(r[0],r[1],r[2]))
# Review corrections for this survey and district export. Indices also identify
# shop treatments, so a changed building inventory requires a fresh review.
assert len(rows)==168 and rows[164][0]==156
for i,k in {15:94,23:95,18:96,19:97,61:110,66:114,67:113,68:115,165:159}.items():
    rows[i][0]=k
# Two approach angles at the north junction and three close views of the bank.
for i,k in [(167,160),(163,161),(18,98)]:
    cam,x,z,X,Z,height=rows[i]
    mid=[(x+X)/2,(z+Z)/2]
    rows.append([k,x,z,*mid,height])
    rows[i]=[cam,*mid,X,Z,height]
a,b=np.array(rings[3190][-2:])[::-1]
for k,l,r in [(61,0,.25),(60,.25,.75),(59,.75,1)]:
    rows.append([k,*(a+(b-a)*l),*(a+(b-a)*r),8.5])
# Camera 153 is inside the covered passage, looking at the two inner walls.
a,b,c,d=district['buildings'][2845][2][0]
rows.extend([[153,*b,*a,3.15],[153,*d,*c,3.15]])
# Duplicate district outlines, a bus covering the entire view and a remote sliver.
skip={3,20,22,27,30,35,38,41,48,50,57,60,62}
# At the covered passage keep the ground floor open on both approaches.
base={164:3.15,158:3.15}
for i,h in {1:6.6,5:7,7:7,9:7,51:3.4,52:3.4,73:3.5,90:4,123:7,142:4}.items():
    rows[i][-1]=h
for i in skip:
    rows[i]=None
    (out/f'{i}.jpg').unlink(missing_ok=True)
assert set(poses)=={r[0] for r in rows if r}
if __name__=="__main__":
    for k in sorted(poses):
        p,pose,path=poses[k]
        if k==153: p=np.mean([a,b,c,d],axis=0)  # centre under the arch
        if not any(r and r[0]==k for r in rows):
            continue
        image=cv2.imread(str(path))
        for i,row in enumerate(rows):
            if not row: continue
            cam,x,z,X,Z,height=row
            if cam!=k:
                continue
            t=np.linspace(0,1,round(np.hypot(X-x,Z-z)*64))[None,:]
            y=np.linspace(height,base.get(i,0),round((height-base.get(i,0))*64))[:,None]-2.55
            view=project(image,pose,(x-p[0]+t*(X-x),z-p[1]+t*(Z-z),y))
            assert cv2.imwrite(str(out/f'{i}.jpg'),view,[cv2.IMWRITE_JPEG_QUALITY,87])
    (out/'walls.json').write_text(json.dumps({i:[int(r[0]),*np.round(r[1:],3),base.get(i,0)] for i,r in enumerate(rows) if r}))
