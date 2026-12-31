// Offsets are visual estimates in metres. Bounds are percentages measured
// from the top left of each model elevation, not percentages of a tenancy.
// Keep shared party walls and corners separate from shop divisions.
const row=(type,top,bottom,...pairs)=>{
  const features=[]
  for(let i=0;i<pairs.length;i+=2)features.push([type,pairs[i],pairs[i+1],top,bottom])
  return features
}
const windows=(...args)=>row('window',...args)
const arches=(...args)=>row('arch',...args)
const bay=(...args)=>row('bay',...args)
const fascia=(top,bottom,l=0,r=100)=>[['fascia',l,r,top,bottom]]
const ledge=(top,l=0,r=100)=>[['ledge',l,r,top,top+1.6]]
const doors=(top,...pairs)=>row('door',top,100,...pairs)
const facade=(...sets)=>sets.flat()
export const profiles={
  // Western approach and County Square
  '01-1278881115-10':facade(fascia(43,60),ledge(60),windows(73,92,16,99)),
  '01-1278881115-11':facade(fascia(43,60),windows(11,38,0,5),ledge(60),doors(72,0,42)),
  '02-1153855991-3':facade(ledge(4),windows(9,21,19,37,66,85),windows(36,54,19,38,66,85),fascia(60,67,5,85),doors(70,45,60),windows(71,89,19,38,67,80)),
  '02-1278881115-9':facade(ledge(30),windows(11,26,69,91),windows(39,56,70,91),fascia(57,68),doors(77,57,89)),
  '02-r13378414-13':facade(windows(19,43,6,27,54,73),fascia(64,71,19,75),doors(79,46,62)),
  '02-r13378414-14':facade(fascia(62,76,14,86),windows(78,97,22,71)),
  '03-1278881115-7':facade(ledge(5),windows(13,34,18,31,44,50),windows(23,42,63,75,89,95),fascia(55,70),doors(73,73,82)),
  '03-1278881115-8':facade(fascia(57,68),ledge(68),doors(76,55,77)),
  '04-r13378414-15':facade(windows(15,40,2,11,26,36,49,59,74,84,94,100),fascia(55,64),doors(75,31,68)),
  '05-1348962188-3':facade(windows(10,43,12,24,69,84),fascia(49,64),doors(66,76,96)),
  '05-1348962189-0':facade(windows(12,42,24,38),fascia(45,59),ledge(59)),
  '06-r13378414-17':facade(ledge(18),windows(27,46,3,83),fascia(48,62),doors(67,21,53)),
  '07-1348962190-0':facade(windows(13,34,4,19,53,75),fascia(39,55,0,54),fascia(39,54,54,100),doors(57,36,51,55,63)),
  '08-1348962191-0':facade(windows(5,21,23,38,70,83),windows(33,57,19,34,67,81),fascia(66,73),doors(74,6,18,48,58)),
  '09-r13378414-17':facade(ledge(18,0,64),windows(28,47,0,48),fascia(48,62,0,50),doors(68,17,43)),
  '09-r13378414-18':facade(windows(0,63,0,29,83,100),fascia(43,56,80,100),doors(68,0,27,86,100)),
  '10-1496409904-0':facade(bay(0,44,31,75),windows(4,30,38,61),ledge(43),fascia(54,66,9,96),doors(68,39,73)),
  '10-1496409904-6':facade(ledge(5),arches(24,100,16,85)),
  '11-r13378414-19':facade(windows(0,12,12,19,31,37,48,55),windows(24,43,12,19,30,37,48,55),ledge(50,0,56),fascia(56,68,2,56),doors(71,11,22,67,81),windows(3,69,61,91)),
  '12-1496409904-4':facade(bay(0,46,25,70),windows(5,31,30,54),ledge(45),fascia(55,69,4,94),doors(72,37,52)),
  // 89–91 has its own three-bay geometry in row89.js.
  '14-857781599-0':facade(bay(8,51,18,51),windows(22,45,22,47,72,87),fascia(52,62),doors(65,34,46,70,88)),
  '16-380936907-6':facade(ledge(9),windows(12,24,5,14,22,49,50,80,86,96),windows(40,51,5,14,25,35,39,48,54,63,68,78,86,96),fascia(63,77),doors(80,6,24,46,58)),
  '17-857781600-1':facade(ledge(15),windows(26,51,20,71),fascia(53,66),doors(69,51,68)),
  '18-849785172-5':facade(windows(2,16,8,17,30,39,60,69,78,86),windows(25,43,8,17,30,39,60,69,78,86),ledge(44),fascia(55,60),doors(69,33,48,60,72)),
  '19-849785172-6':facade(windows(6,20,38,64),ledge(26,28,76),windows(33,54,38,64),ledge(59),doors(70,33,65)),
  '20-857781600-1':facade(windows(23,45,14,32,66,83),ledge(15,7,36),ledge(15,58,88),fascia(50,68),doors(74,41,62)),
  '21-849785172-0':facade(windows(4,19,7,20,40,53,71,84),windows(33,53,7,21,40,54,71,84),ledge(56),windows(66,85,6,21,37,55,71,85)),
  '22-857781600-1':facade(windows(13,44,21,34,43,55,63,76),ledge(45),fascia(64,74),doors(81,40,55)),
  // Kings Parade, George Hotel and the central blocks
  '23-4533731-4':facade(windows(18,49,6,32),ledge(62),windows(74,94,4,76)),
  '24-4533731-11':facade(ledge(4),windows(14,45,15,25,43,51,59,67,75,83),fascia(57,66),doors(68,74,84)),
  '25-4533731-7':facade(windows(14,50,3,9,13,20,29,39,50,63),ledge(56),fascia(65,70),doors(75,22,29,76,85)),
  '25-857781601-1':facade(windows(11,31,11,19,24,32,37,45,60,68,72,80,84,92),fascia(37,52),ledge(54),doors(67,26,54,86,98)),
  '26-1496411217-14':facade(arches(9,29,13,23,26,36,64,74,77,87),bay(32,60,9,41,59,91),windows(35,58,12,38,62,88),fascia(60,68),doors(69,2,10,34,48)),
  '26-1496411217-15':facade(windows(19,49,6,16,21,30,37,43,56,64,70,77,80,87,93,99),fascia(57,67,0,49),fascia(57,65,49,87),doors(66,24,32,71,83,88,98)),
  '26-4533731-11':facade(windows(10,48,36,65),ledge(53),fascia(54,62,10,86),doors(65,34,48,65,79)),
  '27-4533731-7':facade(windows(5,44,15,42),ledge(51),fascia(56,67,1,75),doors(69,5,16,22,33)),
  '27-857781601-1':facade(windows(10,37,17,34,70,88),windows(58,86,17,35,70,89),ledge(49,39,60),doors(57,46,56)),
  '28-1496411217-15':facade(windows(3,21,12,29,55,72),windows(32,53,13,30,60,79),fascia(62,72),doors(74,32,42,79,88)),
  '28-4533731-11':facade(windows(10,29,19,26,84,96),windows(7,51,42,67),ledge(54),fascia(56,69),doors(71,43,57)),
  '29-4533731-7':facade(windows(0,18,6,14,71,87),windows(7,46,27,51),ledge(52),fascia(61,69),doors(73,20,36)),
  '29-857781602-1':facade(ledge(9),windows(13,57,13,24,34,45,56,66,77,87),fascia(68,75,0,53),fascia(76,84,54,100),doors(79,18,30)),
  '30-1496411217-15':facade(windows(9,18,13,29),windows(28,47,17,30),windows(8,49,59,74,88,96),fascia(52,65),doors(68,5,13,57,68)),
  '30-399511383-0':facade(windows(42,60,28,45),ledge(62),fascia(66,74,21,99),doors(78,65,76)),
  '30-4533731-11':facade(windows(4,26,24,42,87,95),windows(7,48,51,76),ledge(54),fascia(58,68),doors(71,73,82)),
  '31-4533731-7':facade(windows(7,46,45,71),ledge(54),fascia(59,70),doors(72,57,67)),
  '32-1342063787-3':facade(windows(16,29,16,27,33,44,50,61,66,77,83,92),windows(40,61,16,27,33,44,50,61,66,77,83,92),fascia(64,79),doors(81,18,29,57,68)),
  '32-399511385-0':facade(windows(21,46,9,21),bay(15,46,51,82),windows(19,44,57,73),fascia(54,64),doors(69,53,68)),
  '32-4533731-9':facade(windows(15,47,29,75),ledge(51),fascia(56,68),doors(70,47,64)),
  '32-857781603-1':facade(ledge(10),windows(16,24,15,27,40,52,72,86),bay(29,54,33,61),windows(32,50,11,27,38,56,70,88),fascia(57,71),doors(75,36,58)),
  // Boots, Middle Row and the fountain
  '33-380786336-4':facade(windows(0,15,0,19,58,76),ledge(20),windows(29,44,0,33,39,82),ledge(58),fascia(71,83)),
  '34-380786336-3':facade(windows(5,24,14,28,31,42,45,55,58,68,72,82,85,97),ledge(45),fascia(57,69,5,88),doors(72,7,24,72,86)),
  '34-380786336-4':facade(windows(5,16,8,19,34,46,63,72,88,99),ledge(20),windows(29,44,0,12,19,49,55,86),ledge(58),fascia(71,82),doors(82,16,30,47,61)),
  '34-399511386-2':facade(windows(4,19,2,11,28,44,67,83),ledge(24),windows(36,55,2,10,28,44,67,83),fascia(63,71),doors(75,8,19)),
  '34-399511386-3':facade(windows(9,26,84,96),windows(34,54,84,96),fascia(62,70,79,100),doors(74,84,98)),
  '34-399511390-2':facade(windows(3,19,6,10,25,32,57,70),windows(30,49,5,10,25,32,56,70),fascia(53,67),doors(70,23,31,66,76)),
  '35-399511378-3':facade(ledge(5),windows(14,40,9,15,24,31,40,47,57,63),fascia(43,60,0,88),doors(63,0,12,56,73)),
  '35-399511380-0':facade(windows(30,52,39,58),ledge(60),doors(63,15,94)),
  '35-399511380-1':facade(windows(18,39,10,15,19,23,28,34,45,64),ledge(50),doors(63,28,37,85,98)),
  '36-399511381-3':facade(windows(15,26,28,55),fascia(40,56,0,82),fascia(40,56,82,100),doors(61,36,55)),
  '37-1496414461-0':facade(windows(16,43,58,62,70,76,87,95),fascia(48,60,0,56),fascia(54,63,56,100),doors(69,39,46)),
  '37-399511379-0':facade(windows(14,40,22,55),fascia(45,53),doors(62,38,61)),
  '37-399511389-0':facade(windows(14,27,0,16,78,95),fascia(47,60),doors(64,40,51,77,86)),
  '38-399511377-0':facade(windows(2,19,19,32,43,48,55,62),windows(32,55,19,32,43,48,55,62),fascia(61,73,0,69),doors(76,12,23,47,57)),
  '39-356000205-3':facade(ledge(14),windows(29,55,3,14,18,28,33,42),fascia(61,73,0,47)),
  '39-546433833-0':facade(ledge(17),windows(31,49,20,32,45,57,71,83),fascia(56,69,42,100),fascia(53,64,0,42),doors(66,29,39)),
  '40-356000205-3':facade(ledge(14),windows(29,55,65,74,78,87,91,99),fascia(61,73,50,100)),
  '40-546433833-0':facade(windows(12,29,56,65,72,81),windows(38,48,56,77),fascia(52,65,0,49),fascia(56,71,49,91),doors(67,35,42,58,67)),
  '42-444769363-1':facade(windows(0,20,8,49,88,100),ledge(23),arches(48,100,8,49,87,100)),
  '42-444769364-0':facade(windows(19,36,28,72),fascia(42,56),doors(61,31,47)),
  '42-546433832-0':facade(windows(14,26,12,19,27,34,44,51),windows(37,48,12,19,27,34,44,51),fascia(65,73),doors(76,20,29,63,77)),
  '42-546433833-0':facade(windows(4,22,5,16,26,34),windows(33,47,5,16,26,34),fascia(50,59,0,40),fascia(59,69,40,100),doors(65,14,23,66,76)),
  '43-444769365-3':facade(windows(3,25,15,23,32,41,66,74,84,92),ledge(31,12,50),arches(48,89,15,24,32,43,67,75),arches(53,100,3,10,52,61,85,93)),
  '44-444769366-1':facade(windows(7,23,10,23,44,48,63,82),windows(37,59,7,25,42,47,61,83),fascia(65,76,0,48),fascia(66,72,55,90),doors(78,6,15,45,52,84,89)),
  '44-546433834-0':facade(ledge(9),fascia(51,62,0,70),doors(66,24,34,84,96)),
  // Lower High Street
  '45-1342069048-0':facade(windows(1,14,9,22,34,46,57,68,80,91),windows(29,49,9,22,34,46,57,68,80,91),fascia(53,63),doors(70,31,41,75,85)),
  '45-474390621-1':facade(windows(16,34,13,24,35,45,56,66,76,86),ledge(39),windows(53,79,9,23,32,44,55,67,76,88)),
  '45-474390623-2':facade(windows(9,28,24,39,55,67,83,94),ledge(31),windows(40,52,24,39,55,67,83,94),fascia(56,67),doors(71,40,59)),
  '46-1342069046-4':facade(windows(9,32,18,35,51,67,84,99),fascia(51,64),doors(69,47,59,84,99)),
  '46-1342069047-0':facade(windows(10,33,1,10,19,28,37,47,55,64,73,82,90,99),fascia(51,64,0,42),fascia(51,64,43,91),doors(66,4,14,57,71)),
  '47-1342069044-0':facade(bay(9,38,11,67),windows(14,33,23,55),fascia(42,59),doors(67,70,85)),
  '47-1342069045-0':facade(ledge(5),windows(16,36,10,20,40,51,75,85),fascia(39,55),doors(64,59,76)),
  '48-1342069043-0':facade(windows(0,21,20,46,65,76),fascia(32,50),doors(60,45,65)),
  '48-474390622-2':facade(windows(1,19,3,7,22,26,36,40,46,50,56,60,70,74,81,85,91,96),windows(29,50,3,7,22,26,36,40,46,50,56,60,70,74,81,85,91,96),fascia(55,66,0,29),fascia(54,66,29,62),fascia(54,66,62,100),doors(69,4,9,36,46,86,93)),
  '49-380788641-1':facade(windows(9,23,0,49,55,100),windows(39,50,0,49,55,100),fascia(64,76,0,51),doors(79,57,81)),
  '49-444573122-1':facade(ledge(10),windows(19,31,8,15,22,28,34,40,47,53,60,66,73,79,86,92),windows(43,64,8,15,22,28,34,40,47,53,60,66,73,79,86,92),ledge(67),windows(78,96,5,21,29,41,59,70,79,96),doors(78,46,54)),
  '50-380788641-1':facade(windows(9,23,0,47,52,100),windows(39,50,0,47,52,100),fascia(64,76),doors(79,43,56)),
  '51-380788640-0':facade(windows(4,20,13,20,31,38,49,56,66,73,84,91),windows(32,37,1,99),fascia(57,72),doors(75,16,31)),
  '51-380788641-1':facade(ledge(11),fascia(59,67),doors(72,0,14)),
  '52-380788641-2':facade(ledge(16),windows(10,20,74,97),windows(37,49,86,98),fascia(65,76,33,100),doors(77,58,69)),
  '53-354283637-0':facade(ledge(6)),
  '53-380788640-3':facade(windows(38,51,1,16),fascia(58,72),doors(78,19,36,72,83)),

  highst51:facade(windows(4,31,30,42,63,75),fascia(42,51),doors(53,46,56)),
  highst53:facade(windows(5,31,58,80),fascia(45,59,22,80),doors(59,18,30)),
  highst55:facade(bay(1,39,17,36),windows(4,30,19,32,50,59),fascia(40,48)),
  middlerow1:facade(windows(4,32,10,17),fascia(39,53),doors(56,70,91)),
  middlerow3side:facade(windows(9,25,42,68),windows(36,55,34,64),fascia(60,69),doors(71,31,56)),
  // These elevations cross survey panel seams. One local frame per row.
  '83–87 High Street':facade(windows(5,31,12,20,31,35,39,42,49,53,58,59),windows(4,34,67,73),windows(3,27,82,87,92,96),fascia(40,54,0,44),fascia(42,52,44,62),fascia(38,53,65,97),doors(58,2,9,45,50,83,89)),
  '31–31A High Street':facade(windows(20,46,14,21,45,52,76,84),fascia(51,62,0,34),fascia(50,62,34,100),doors(66,26,33,62,69)),
  '57–65 High Street':facade(windows(52,66,20,25,30,32,40,43),windows(16,32,51,58,61,64),windows(43,60,52,58,62,65),windows(39,60,73,81),windows(24,37,89,92,96,98),windows(48,66,89,92,96,98),fascia(72,78,33,45),fascia(66,73,45,67),fascia(66,71,67,83),fascia(69,76,83,100),doors(78,1,5,60,65,67,70,88,92)),
  '10–12 Middle Row':facade(windows(3,38,53,65,86,89,94,96),fascia(56,66),doors(69,43,49)),
}
