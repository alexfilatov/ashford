import rasterio
from rasterio.windows import Window
from pyproj import Transformer
t=Transformer.from_crs(4326,32631,always_xy=True)
from subprocess import check_output
from pathlib import Path
from PIL import Image
import warnings
url='https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/31/U/CS/2025/8/S2C_31UCS_20250825_0_L2A/TCI.tif'
file=Path('survey/input/sparse.tif')
def chunk(a,b):
 data=check_output(['curl','-fsSL','--retry','2','--range',f'{a}-{b}',url])
 assert len(data)==b-a+1
 return data
file.write_bytes(chunk(0,100000))
with warnings.catch_warnings():
 warnings.simplefilter('ignore',Image.DecompressionBombWarning)
 with Image.open(file) as im:
  offsets=im.tag_v2[324];sizes=im.tag_v2[325]
  assert im.tag_v2[322]==1024
  with file.open('r+b') as out:
   for i in [26,37]:
    out.seek(offsets[i])
    out.write(chunk(offsets[i],offsets[i+1]+sizes[i+1]-1))
with rasterio.open(file) as a:
 r,c=a.index(*t.transform(.871,51.149))
 print(r,c,a.transform)
 w=Window(c-130,r-130,260,260)
 d=a.read(window=w)
 with rasterio.open('survey/input/satellite.tif','w',driver='GTiff',crs=a.crs,width=260,height=260,count=3,transform=a.window_transform(w),dtype=d.dtype) as f:f.write(d)
