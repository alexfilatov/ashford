"""Rectify the High Street panoramas onto surveyed building edges."""
import json
from pathlib import Path
import cv2
import footprints
import numpy as np

def project(image, pose, rays):
    # Local grid bearings are clockwise from grid north. Rotate into the
    # camera's right, forward and up axes, undoing pitch and roll.
    yaw,pitch,roll=np.radians([pose['heading']-2.24,pose['tilt']-90,pose['roll']])
    x,z,y=rays
    r=x*np.cos(yaw)+z*np.sin(yaw)
    f=x*np.sin(yaw)-z*np.cos(yaw)
    f,y=f*np.cos(pitch)+y*np.sin(pitch),y*np.cos(pitch)-f*np.sin(pitch)
    r,y=r*np.cos(roll)-y*np.sin(roll),y*np.cos(roll)+r*np.sin(roll)
    # These exports omit the bottom quarter of the full sphere.
    width=image.shape[1]
    scale=width/(2*np.pi)
    u=width/2+scale*np.arctan2(r,f)
    v=width/4-scale*np.arctan2(y,np.hypot(r,f))
    return cv2.remap(image,u.astype('f'),v.clip(1,image.shape[0]-2).astype('f'),
                     cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)

def frontages():
    return json.loads(Path('survey/frontages.json').read_text())

def address(edge):
    osm,index=edge.split('.')
    return osm,int(index)

def name(edge,camera):
    return f"street-{camera:02}-{edge.replace('.', '-')}"

def add_panels(photos,lengths):
    """Preserve existing photos on other walls and allow partial side views."""
    mapped={}
    for edge,k,start,end,height,*_ in frontages():
        key=address(edge)
        end=lengths[key] if end is None else end
        spans=mapped.setdefault(key,[])
        if start<(spans[-1][1] if spans else 0) or not start<end<=lengths[key]:
            raise ValueError(f'Invalid span on {edge}')
        spans.append((start,end,name(edge,k),dict(height=height),0,1))
    photos.update(mapped)

def generate(folder):
    data=json.loads(Path('survey/features.json').read_text())
    outlines=dict(footprints.corrected(data["buildings"]))
    ref=np.array(data['ref'])
    files={int(f.name.split('_')[0]):f for f in folder.glob('*.jpg')}
    rows=frontages()
    cameras={row[1] for row in rows}
    if cameras!=files.keys():
        raise ValueError(f'Unmatched cameras: {cameras.symmetric_difference(files)}')
    output=Path('public/street')
    output.mkdir(exist_ok=True)
    written=set()
    for k in sorted(cameras):
        path=files[k]
        pose=json.loads(path.with_suffix('.json').read_text())
        p=np.linalg.solve((ref[1:]-ref[0]).T,[pose['lng'],pose['lat']]-ref[0])*[200,100]
        image=cv2.imread(str(path))
        if image is None or image.shape[0]*8!=image.shape[1]*3 or pose['pano_id'] not in path.name:
            raise ValueError(f'Unexpected panorama {path}')
        for edge,camera,start,end,height,left,right,bottom,top in rows:
            if k!=camera:continue
            osm,j=address(edge)
            outline=outlines[osm]
            a=np.array(outline[(j+1)%len(outline)])
            delta=outline[j]-a
            length=np.linalg.norm(delta)
            end=end or length
            w,h=round((end-start)*64),round(height*64)
            # Corrections affect only the sampled image, never the footprint.
            s=np.linspace(start+left,end+right,w)[None,:]/length
            x,z=a-p
            y=np.linspace(top,bottom,h)[:,None]-2.55
            crop=project(image,pose,(x+s*delta[0],z+s*delta[1],y))
            target=output/(name(edge,k)+'.jpg')
            if target in written or not cv2.imwrite(str(target),crop,[cv2.IMWRITE_JPEG_QUALITY,86]):
                raise ValueError(f'Failed to write unique texture {target}')
            written.add(target)
    print(f'{len(written)} textures from {len(files)} panoramas')

if __name__=='__main__':
    import sys
    generate(Path(sys.argv[1] if len(sys.argv)>1 else '../screenshots'))
