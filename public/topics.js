// Editorial questions, kept separate from resident submissions and vote counts.
// Each camera also supplies the view used for the discussion's share image.
export const topics=[
  ['evening','Friday evenings','The fountain','Would you come here for dinner on a Friday?','Imagine outdoor tables near the fountain, with benches for anyone who wants to sit without buying a meal. What would bring you here after work, and what would make you stay?', [86,0,10],[75,11,89,16]],
  ['music','Culture','Bandstand','What would you like to hear at the bandstand?','Try a programme of short, free performances by local musicians. Who should play first, and what finishing time would work for nearby residents?',[-85.25,1,-17.96],[-99,-20,-85,-18]],
  ['late','Trading hours','County Square','Which shops do you wish were open after five?','A group of traders could try later hours on a few evenings each week. Tell us which shop or service you would use, on which day and at what time.',[-136,2,-27],[-129,-34,-136,-27]],
  ['access','Getting around','Lower High Street','How could a car-free High Street work for you?','Consider a pedestrian street with timed night deliveries. Where would people need accessible drop-offs, and how could businesses receive goods without blocking the route?',[128,-1,23],[139,23,104,17]],
  ['arts','Culture','Former Odeon','What should happen outside the former Odeon?','How could the forecourt welcome theatre audiences and passers-by while leaving the doors clear? Suggest something that could be tried on a single evening.',[57.6,1,19.37],[59.5,9,57.6,19.37]],
  ['trees','Green spaces','Kings Parade','Where does High Street need more shade?','Think of a hot day on your usual walk. Where would a tree or a seat in the shade make the biggest difference? Tell us about any entrances or views to protect.',[-55,1,-16],[-62,-19,-34,-12]],
  ['fronts','Buildings','Holland & Barrett','What makes a good shop sign in Ashford?','The style book suggests quieter signs that fit the original building. Which local shop gets it right, and what would you change on this stretch?',[-105,2,-13],[-102,-21,-105,-13]],
  ['seats','Public spaces','Near Nepal Jewellers','Where would you stop for a chat?','Try public benches and chess tables alongside the cafés. Would you prefer seats facing each other, a quiet spot or a view of the street?',[67,0,5],[62,9,70,3]],
  ['heritage','Buildings','The George','Which historic frontage should we repair first?','Imagine a joint repair scheme for shopfronts and the floors above them. Which building should be the first example, and which details must stay?',[-51,3,-23],[-51,-14,-51,-23]],
  ['terraces','Friday evenings','Valerie’s','How much room should summer terraces take?','Picture small tables on both sides of the courtyard entrance. Where would you draw the boundary to keep the pavement usable for wheelchairs, pushchairs and deliveries?',[91,0,25],[93,16.4,91,25]]
].map(([slug,category,place,title,text,point,view])=>({
  shop:({fronts:'n323996837',heritage:'n324010918',terraces:'n13391446696'})[slug],
  id:'project-'+slug,project:true,name:'Ashford Together',category,place,title,text,point,view,image:'/discussions/'+slug+'.jpg'
}))
