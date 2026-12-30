// Sorts the businesses for the statistics page: which street, which type, which wider group.
const groups={
  'Cafés, restaurants and takeaways':{
    Restaurants:['Restaurant','Restaurant and takeaway','Buffet restaurant','Italian restaurant','Pizza restaurant','Turkish restaurant','Chinese restaurant','Nepalese restaurant','Indian restaurant','Peri peri restaurant','Burger restaurant','Argentinian steakhouse'],
    'Cafés and desserts':['Café','Café and restaurant','Café and takeaway','Salad bar and café','Bubble tea café','Dessert parlour'],
    'Takeaways and fast food':['Takeaway','Pizza takeaway','Fast food','Grilled chicken','Sandwich shop','Sushi and hot food']
  },
  'Pubs and bars':{'Pubs and bars':['Pub','Wine bar','Café and bar','Bar and live music','Nightclub and bar','Pool hall and bar']},
  'Hair, beauty and tattoos':{
    Barbers:['Barber'],
    'Nail salons':['Nail salon','Nail and beauty salon'],
    'Hair and beauty salons':['Hair salon','Beauty salon','Hair and beauty salon','Hair clinic','Massage'],
    'Tattoo studios':['Tattoo studio']
  },
  'Food and convenience shops':{
    'Convenience and food shops':['Convenience store','Food shop','Off-licence','Newsagent and sweet shop'],
    Supermarkets:['Supermarket','Social supermarket'],
    'Bakers, cakes and fish':['Bakery','Cake shop','Fishmonger']
  },
  'Other shops':{
    'Phones and electronics':['Mobile phone shop','Phone repairs','Second-hand electronics','Hi-fi shop'],
    Jewellers:['Jeweller','Jeweller and pawnbroker'],
    'Vape shops':['Vape shop'],
    'Charity shops':['Charity shop'],
    'Discount stores':['Discount store','Discount shop'],
    'Clothes, sport, games and more':['Clothes shop and café','Sports shop','Games shop','Newsagent and stationer','Photo printing','Shop']
  },
  'Banks, estate agents and offices':{
    'Estate agents':['Estate agent'],
    'Banks and building societies':['Bank','Building society'],
    Solicitors:['Solicitors'],
    'Other offices':['Recruitment agency','Safe deposit boxes']
  },
  'Health and opticians':{
    Opticians:['Optician'],
    Pharmacies:['Pharmacy'],
    'Health shops':['Health food shop','Chinese medicine','Mobility shop']
  },
  'Everything else':{
    'Betting shops':['Betting shop'],
    'Post office':['Post office'],
    'Places to stay':['Bed and breakfast'],
    Churches:['Church']
  }
}
const sorted=new Map(Object.entries(groups).flatMap(([group,types])=>Object.entries(types).flatMap(([type,kinds])=>kinds.map(kind=>[kind,{group,type}]))))
export const sort=shop=>sorted.get(shop.kind)

export const streets=['High Street','Bank Street','North Street']
// Corners count with the street they face. Kings Parade and Middle Row are part of the High Street here.
// Without an address the position decides, in metres on the model's grid.
export function street({address='',point:[x,z]}){
  if(/Bank Street|Elwick Road|Tufton Street/.test(address))return 'Bank Street'
  if(/North Street|Chapel Mews/.test(address))return 'North Street'
  if(address)return 'High Street'
  return x<-86&&z>0?'Bank Street':x>-5&&x<45&&z<-25?'North Street':'High Street'
}

// [name, businesses] pairs, the largest first. "Everything else" always closes the list.
export function count(shops,by){
  const found=new Map()
  for(const shop of shops)found.set(sort(shop)[by],[...found.get(sort(shop)[by])||[],shop])
  return [...found].sort((a,b)=>(a[0]==='Everything else')-(b[0]==='Everything else')||b[1].length-a[1].length||a[0].localeCompare(b[0]))
}
