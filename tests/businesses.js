import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {places} from '../public/marks.js'
import {sort,street,streets,count} from '../public/business-types.js'
import {week,spell,status,at,near,mapLink} from '../public/businesses.js'
const {businesses}=JSON.parse(readFileSync('public/businesses.json'))

test('opening hours are read as OpenStreetMap writes them',()=>{
  const w=week('Mo,Tu 09:00-13:00,13:45-17:00; We-Fr 10:00-02:30, Sa 09:00-24:00; Su closed')
  assert.deepEqual(w[1],[[540,780],[825,1020]])
  assert.deepEqual(w[4],[[600,1590]])
  assert.equal(spell(w[5]),'09:00 – midnight')
  assert.equal(spell(w[6]),'Closed')
  assert.equal(week('sunrise-sunset'),null)
  assert.equal(week(undefined),null)
})
test('open and closed follow Ashford time, including after midnight and in summer',()=>{
  const w=week('Mo-Fr 09:00-17:30; Sa 11:00-02:00')
  const say=s=>status(w,new Date(s)).text
  assert.equal(say('2026-12-29T10:00Z'),'Usually open now · closes 17:30')
  assert.equal(say('2026-12-29T17:30Z'),'Usually closed now · opens tomorrow 09:00')
  assert.equal(say('2026-12-29T08:00Z'),'Usually closed now · opens 09:00')
  assert.equal(say('2027-01-03T01:00Z'),'Usually open now · closes 02:00')
  assert.equal(say('2027-01-03T12:00Z'),'Usually closed now · opens tomorrow 09:00')
  assert.equal(say('2026-07-01T16:45Z'),'Usually closed now · opens tomorrow 09:00')
})
test('every business has usable details and its own shopfront',()=>{
  assert.ok(businesses.length>125)
  assert.equal(new Set(businesses.map(b=>b.id)).size,businesses.length)
  for(const b of businesses){
    assert.ok(b.name&&b.kind&&b.about,b.id)
    assert.ok(b.osm||b.website||b.source,b.name)
    if(b.hours)assert.ok(week(b.hours),b.name+': '+b.hours)
    if(b.phone)assert.match(b.phone.replace(/\s/g,''),/^\+44\d{9,10}$/,b.name)
    for(const url of [b.website,...Object.values(b.social||{}),mapLink(b)])if(url)assert.match(new URL(url).protocol,/^https?:$/)
    for(const [x1,z1,x2,z2] of b.fronts||[])assert.equal(at(businesses,(x1+x2)/2,(z1+z2)/2),b,b.name)
  }
})
test('O₂ opens from its own shopfront',()=>{
  const shop=at(businesses,-133.7,-39.9)
  assert.equal(shop.osm,'node/12847088772')
  assert.ok(shop.phone&&shop.website&&shop.hours&&shop.social.facebook)
})
test('Bank Street and North Street shops open from their own fronts',()=>{
  const walls=JSON.parse(readFileSync('public/side-streets/walls.json'))
  for(const [wall,along,name] of [[89,.4,'Subway'],[79,.75,'Kathmandu Jewellers'],[78,.3,'Pasal'],[78,.8,'Zone One'],[157,.52,'Amici'],[123,.5,'Fusion']]){
    const [,x,z,X,Z]=walls[wall]
    assert.equal(at(businesses,x+(X-x)*along,z+(Z-z)*along)?.name,name)
  }
  // The restaurant's old address on the web now belongs to somebody else.
  assert.equal(businesses.find(b=>b.name==='Amici').website,undefined)
})
test('the statistics count every business once, on the right street',()=>{
  for(const b of businesses)assert.ok(sort(b),'No group for '+b.kind+' ('+b.name+')')
  for(const by of ['group','type'])assert.equal(count(businesses,by).flatMap(g=>g[1]).length,businesses.length)
  assert.equal(count(businesses,'group').at(-1)[0],'Everything else')
  assert.equal(streets.flatMap(s=>businesses.filter(b=>street(b)===s)).length,businesses.length)
  const where=name=>street(businesses.find(b=>b.name===name))
  for(const n of ['Nail Lounge','Chloe Nails','Wimpy','Spice of India','H & N Nails'])assert.equal(where(n),'Bank Street',n)
  for(const n of ['Goddess','Robson & Co','Wyldfire','The Consulting Gamer'])assert.equal(where(n),'North Street',n)
  for(const n of ['Lloyds Bank','Kokoro','Brit Vape','MA Beauty','Charisma','haart'])assert.equal(where(n),'High Street',n)
})
test('each shopfront side has one mark, held over the pavement',()=>{
  const [[x,z,nx,nz],...rest]=places(businesses.find(b=>b.name==='O₂'))
  assert.equal(rest.length,0)
  assert.ok(Math.hypot(x+133.7,z+39.9)<.2&&nz>.8&&Math.abs(Math.hypot(nx,nz)-1)<1e-9)
  for(const b of businesses.filter(b=>b.fronts))assert.ok(places(b).length>0&&places(b).length<4,b.name)
})

test('83–91 High Street follows the displayed joins and Kokoro turns onto Bank Street',()=>{
  const find=(x,z)=>at(businesses,x,z)?.name
  assert.equal(find(-95,-3),'Kokoro')
  for(const [x,name] of [[-100.8,'Kokoro'],[-101.3,'Pickwick'],[-104.3,'Pickwick'],[-104.8,'Holland & Barrett'],[-111.5,'Holland & Barrett'],[-112,'Brit Vape']]){
    assert.equal(find(x,-7.635+(x+92.65)*9.143/19.097),name)
  }
  assert.equal(find(-118,-19.5),'Starbucks')
})

test('lower High Street uses doorway boundaries, including the independent passage at 25A',()=>{
  for(const [x,z,name] of [
    [103,29.1,'Kevin & Pink’s Nail Bar'],[97.8,27.5,'The Fountain'],
    [93,26.1,'Valerie’s Wine Bar'],[90.2,25.37,'Cornerstone'],
    [87.6,24.6,undefined],[76.5,23.1,'Bobinski Tattoo'],[74,22.6,'Hollywood Nails']
  ])assert.equal(at(businesses,x,z)?.name,name)
})

test('46–52 High Street follows shop divisions across panorama seams',()=>{
  for(const [x,z,name] of [
    [30,-7.24,'Tops Pizza'],[31,-7.09,'Camis'],[34.3,-6.64,'Camis'],
    [35.3,-6.52,'Chocolate Box'],[38.5,-6.17,'Chocolate Box'],[40,-5.97,'McDonald’s']
  ])assert.equal(at(businesses,x,z)?.name,name)
})

test('churchyard passage and the two shops on Middle Row have distinct markers',()=>{
  for(const [x,z,name] of [
    [-7.3,20.7,'Welfare Massage Centre'],[-11,19.86,'Rosewell’s Tattoo Studio'],
    [6.1,12,'EspressBros'],[5.4,16.6,'MA Beauty'],
    [77.5,-1,'Euro Express'],[82.45,-.4,'Luxury Nails'],
    [-42.8,11.3,'Craving House'],[-47,10.1,'Your Move'],[-52,8.7,'Ability Plus']
  ])assert.equal(at(businesses,x,z)?.name,name)
})

test('walking prompts respect the direction of the Boots and County Square views',()=>{
  assert.equal(near(businesses,-6,-10.4,7,0)[0][1].name,'Boots')
  assert.equal(near(businesses,-6,-10.4,7,Math.PI)[0][1].name,'Mobile Cottage')
  assert.equal(near(businesses,-134,-35,7,Math.atan2(2,-8)).length,0)
})

test('the upstairs entrance at 36 is distinct from both shops',()=>{
  assert.equal(at(businesses,66.5,-2.3)?.id,'n324012834')
  assert.equal(at(businesses,68.8,-2.03)?.id,'unit-36')
  assert.equal(at(businesses,71,-1.7)?.id,'n13652390291')
})
