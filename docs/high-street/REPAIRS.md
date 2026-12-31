# Today photo repairs · 31 December 2026

The built-in OpenAI image generator reconstructed hidden pixels from existing photographs. Originals remain unchanged. These working images include details outside the selected areas. Only the parts selected by the model should be reviewed. No generated date, small print, opening hours or occupancy is evidence.

| Working image | Original in public/ | Applied in Today |
| --- | --- | --- |
| market | row46/52.jpg | Narrow sections across the bollard at Tops Pizza and the signpost at the salon. The sign and door use photographs from photos/highst48.jpg. |
| nails | church-row/33.jpg | Upper storeys of Euro Express and Luxury Nails. Shop signs retained from the survey. |
| wallis | parade/26.jpg | Upper floors and bin area at the John Wallis. Original letting sign and entrance retained. |
| cex | street/street-14-857781599-0.jpg | CeX front including bay and shutters. |
| barber | street/street-39-546433833-0.jpg | Upper wall and the area behind the van. Original Soundcraft shop retained. |
| mann | street/street-37-1496414461-0.jpg | Mann and ground floor of HSBC. Existing upper bank model retained. |
| diner | street/street-48-474390622-2.jpg | Upper sash windows only. The central blind recess uses the survey at 16. |
| kaspa | street/street-52-380788641-2.jpg | Concrete panels and shop. Repeated the right display to exclude invented directions. |
| kamsons | street/street-12-1496409904-4.jpg | Projecting bay and sign only. Surveyed entrance retained. |
| truck | street/street-53-354283637-0.jpg | Brick side wall behind the vehicle. |

Market, nails and wallis are adaptations of Tilman2007 photos under CC BY-SA 4.0. See [credits](../../public/sources.html) for originals and other imagery. [Source register](sources.csv) tracks photography separately.

## Prompts

### public/repairs/market.jpg

Edit target: photograph of Tops Pizza, orange salon and Chocolate Box. Photorealistic obstruction removal only, exactly preserve the entire original 3:2 framing, geometry, pixel alignment, facade, dormers, dirt, weathering and daylight. Erase all foreground objects including grey traffic sign and pole obscuring the middle orange salon sign, lamppost, bollards, pedestrian, McDonalds flag and freestanding signs. Complete the previously hidden glass door, wall, windows and paving seamlessly. The orange salon fascia reads Camis. Keep all other shop signs, lettering, prices, colours, doors, reflections and architecture unchanged. No renovations, no extra signs, no people. This is an inpainting repair for a precisely aligned 3D texture.

### public/repairs/truck.jpg

Edit target: the supplied photograph. Precisely preserve the complete original frame, aspect ratio, camera, perspective, geometry, colours, daylight and weathering of this real Ashford building. Photorealistic local inpainting only. Erase just the truck and person at bottom left. Extend existing uninterrupted shingle courses, red brickwork and pavement behind them. Preserve all existing copyright marks. Leave all other details unchanged. No renovations. No new people, text, or signs.

### public/repairs/cex.jpg

Edit target: the supplied photograph. Precisely preserve the complete original frame, aspect ratio, camera, perspective, geometry, colours, daylight and weathering of this real Ashford building. Photorealistic local inpainting only. Remove the tree, all leaves and branches, pedestrian and people reflected in glass in front of CeX. Preserve white projecting bay above, red shop below, door on right, sloping tiles at very top, fill gaps in red fascia reading ENTERTAINMENT CeX EXCHANGE. Leave all other details unchanged. No renovations. No new people, text, or signs.

### public/repairs/barber.jpg

Edit target: the supplied photograph. Precisely preserve the complete original frame, aspect ratio, camera, perspective, geometry, colours, daylight and weathering of this real Ashford building. Photorealistic local inpainting only. Remove foreground van and tree leaves. Behind van continue existing dark wood barber shop with a dark glass display window and glazed door, matching the existing wood fascia bearing SWEENEY’S BARBERS. Retain the adjacent Soundcraft Hifi.com shop and lettering exactly and all four upper windows and roof tiles. Straight on. Leave all other details unchanged. No renovations. No new people, text, or signs.

### public/repairs/wallis.jpg

Edit target: the supplied photograph. Precisely preserve the complete original frame, aspect ratio, camera, perspective, geometry, colours, daylight and weathering of this real Ashford building. Photorealistic local inpainting only. Remove the entire foreground tree including trunk and foliage, wheelie bins and bollards. Fill behind them with continuous original dark brown shingle wall. Three white sashes in the top row, two and a painted central portrait panel below. Keep THE JOHN WALLIS and TO LET signs and boarded ground floor exactly as photographed. Leave all other details unchanged. No renovations. No new people, text, or signs.

### public/repairs/mann.jpg

Edit target: the supplied photograph. Precisely preserve the complete original frame, aspect ratio, camera, perspective, geometry, colours, daylight and weathering of this real Ashford building. Photorealistic local inpainting only. Remove tree trunk, branches, leaves, person, bench and lamppost across two buildings. Left white HSBC UK bank with columns, right three storey brown brick MANN estate agents with navy blue fascia, white framed upper windows and property cards. Preserve the bank entrance and ATM accurately. Maintain original very wide 1475:640 aspect ratio, no pavement or sky, entire building width. Leave all other details unchanged. No renovations. No new people, text, or signs.

### public/repairs/nails.jpg

Edit target: the supplied photograph. Precisely preserve the complete original frame, aspect ratio, camera, perspective, geometry, colours, daylight and weathering of this real Ashford building. Photorealistic local inpainting only. Remove all tree branches and foliage at upper right, continue the weathered brown brick building over Luxury Nails behind leaves, with two floors of three aligned sash windows. Do not change shopfronts or the perspective. Leave all other details unchanged. No renovations. No new people, text, or signs.

### public/repairs/kamsons.jpg

Edit this input photo using local photorealistic inpainting only. Remove all foreground trees, trunks, branches and green leaves across the building, filling in only occluded parts. Preserve the entire input image frame from edge to edge, identical proportions, identical alignment and crop to serve as a facade texture. No renovation or embellishment. Keep the Kamsons Pharmacy sign verbatim, projecting white bay and glazing.

### public/repairs/kaspa.jpg

Edit this input photo using local photorealistic inpainting only. Remove all foreground trees, trunks, branches and green leaves across the building, filling in only occluded parts. Preserve the entire input image frame from edge to edge, identical proportions, identical alignment and crop to serve as a facade texture. No renovation or embellishment. Keep the shadow, concrete lines and Netpark directory, car, shop glazing, vacant ground floor unit to left, and dark pink and black KASPA’S dessert business to right. Remove the FOR SALE banner as well.

### public/repairs/diner.jpg

Edit this input photo using local photorealistic inpainting only. Remove all foreground trees, trunks, branches and green leaves across the building, filling in only occluded parts. Preserve the entire input image frame from edge to edge, identical proportions, identical alignment and crop to serve as a facade texture. No renovation or embellishment. Keep the three shop signs IMPERIAL CHINA, CANCER RESEARCH UK, Indian diner, unchanged. Preserve architecture exactly with sash windows above. Remove the street light.
