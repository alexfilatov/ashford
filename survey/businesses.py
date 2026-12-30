"""Businesses on the High Street, Bank Street and North Street, for the panel that opens from a shopfront.

Reads OpenStreetMap through Overpass and adds survey/business-details.json, which holds
the shopfront positions, short descriptions and anything taken from a business's own
website. Writes public/businesses.json. Pass a saved Overpass result to skip the download.
Needs only the standard library.
"""
import gzip,json,math,struct,sys,urllib.parse,urllib.request
from pathlib import Path

ROOT=Path(__file__).parent.parent
BOX='51.1455,0.8650,51.1515,0.8800'
KINDS='shop amenity office tourism leisure craft healthcare'.split()

def download():
    query='[out:json][timeout:40];('+''.join(f'nwr({BOX})[{k}];' for k in KINDS)+');out center tags meta;'
    # Some offices carry only a name, so ask for named points too.
    query=query.replace(');out',f'node({BOX})[name];);out')
    request=urllib.request.Request('https://overpass-api.de/api/interpreter',
        urllib.parse.urlencode({'data':query}).encode(),{'User-Agent':'town-model-survey/1.0'})
    return json.load(urllib.request.urlopen(request,timeout=60))

def walls():
    """Both ends of every photographed wall, keyed by mesh name."""
    data=gzip.decompress((ROOT/'public/ashford.glbz').read_bytes())
    size=struct.unpack_from('<I',data,12)[0]
    doc,start,found=json.loads(data[20:20+size]),28+size,{}
    for node in doc['nodes']:
        if not node.get('name','').startswith('Photo') or 'mesh' not in node: continue
        points=[]
        for primitive in doc['meshes'][node['mesh']]['primitives']:
            accessor=doc['accessors'][primitive['attributes']['POSITION']]
            view=doc['bufferViews'][accessor['bufferView']]
            offset=start+view.get('byteOffset',0)+accessor.get('byteOffset',0)
            for i in range(accessor['count']):
                x,_,z=struct.unpack_from('<3f',data,offset+i*view.get('byteStride',12))
                points.append((x,z))
        found[node['name'].removeprefix('Photo').removeprefix('street-')]=max(
            ((p,q) for p in points for q in points),key=lambda ends:math.dist(*ends))
    # Match the three displayed bays after public/high-street-bays.js
    # redistributes the original equal-width panels along this one edge.
    left=found['18-849785171-1'][1]
    right=found['14-849785171-1'][0]
    def edge(u):return tuple(a+(b-a)*u for a,b in zip(left,right))
    for photo,start,end in [(18,0,.44),(15,.44,.83),(14,.83,1)]:
        found[f'{photo}-849785171-1']=edge(end),edge(start)
    # The narrow stretch facing Middle Row has a single unphotographed
    # OSM edge underneath the new street-level survey.
    found['church-1496411217-0']=((-21.459,17.536),(1.9,22.72))
    found['middle-399511376-0']=((5.,18.5),(6.4,10.4))
    # Bank Street and North Street have their own survey, which runs from left to right.
    for i,(_,x,z,X,Z,*_) in json.loads((ROOT/'public/side-streets/walls.json').read_text()).items():
        found['side-'+i]=(X,Z),(x,z)
    return found

def main():
    osm=json.loads(Path(sys.argv[1]).read_text()) if len(sys.argv)>1 else download()
    details=json.loads((ROOT/'survey/business-details.json').read_text())
    a,b,c=json.loads((ROOT/'public/places.json').read_text())['ref']
    elements={e['type'][0]+str(e['id']):e for e in osm['elements']}
    ends,rows=walls(),[]

    def metres(lon,lat):
        p,q,r,s=(b[0]-a[0])/200,(c[0]-a[0])/100,(b[1]-a[1])/200,(c[1]-a[1])/100
        u,v,k=lon-a[0],lat-a[1],p*s-q*r
        return [round((s*u-q*v)/k,1),round((p*v-r*u)/k,1)]

    for key,extra in details['businesses'].items():
        extra=dict(extra)
        row={'id':key}
        fronts=[]
        # Left and right are fractions of the wall as seen from the street.
        for name,left,right in extra.pop('fronts',[]):
            p,q=ends[name]
            at=lambda f:[round(q[i]+f*(p[i]-q[i]),2) for i in (0,1)]
            fronts.append(at(left)+at(right))
        if key[1:].isdigit():
            if key not in elements:
                print('No longer on OpenStreetMap:',key,extra.get('name'))
                continue
            e=elements[key]
            t,centre=e['tags'],e.get('center',e)
            row.update(name=t['name'],point=metres(centre['lon'],centre['lat']),mapped=e['timestamp'][:7])
            number=t.get('addr:housenumber')
            if number and t.get('addr:street'): row['address']=number.replace('-','–')+' '+t['addr:street'].replace(' street',' Street')
            for field,tags in dict(phone=['phone','contact:phone'],website=['website','contact:website'],hours=['opening_hours']).items():
                value=next((t[k] for k in tags if k in t),None)
                if value: row[field]=value
            row['osm']={'n':'node','w':'way','r':'relation'}[key[0]]+'/'+key[1:]
        if fronts:
            row['fronts']=fronts
            x1,z1,x2,z2=fronts[0]
            row['point']=[round((x1+x2)/2,1),round((z1+z2)/2,1)]
        # null in the details file removes a value that is out of date on the map.
        for field,value in extra.items():
            if value is None: row.pop(field,None)
            else: row[field]=value
        rows.append(row)
    rows.sort(key=lambda r:r['point'][0])
    out={'checked':details['checked'],'mapDate':osm['osm3s']['timestamp_osm_base'][:10],'businesses':rows}
    (ROOT/'public/businesses.json').write_text(json.dumps(out,ensure_ascii=False,indent=1)+'\n')
    print(len(rows),'businesses')

if __name__=="__main__":main()
