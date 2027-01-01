# Ashford Together

Walk through a map-based reconstruction of Ashford High Street, Kent and suggest changes at specific locations. The model covers a 1 km radius from the High Street bandstand, including the original 424 × 216 metre centre. Street layout and building footprints come from OpenStreetMap. Terrain and roof estimates use Environment Agency LiDAR. Selected walls on 63 footprints use street photography from 2017–2026. Remaining shopfronts are illustrative. Keep public/street, public/photos and public/oil alongside ashford.glbz and retain the credits and licence links in public/sources.html. See [data sources and limitations](public/sources.html).

## Deploy on Netlify

1. Import the GitHub repository into Netlify and choose main as the production branch.
2. Keep the repository root as the base directory. The included netlify.toml sets the build command to `npm run build`, the publish directory to `public`, and the functions directory to `netlify/functions`.
3. To let visitors see each other, deploy the live server with `npx wrangler@4.177.0 deploy --config live/wrangler.toml` and put its address in `LIVE` in `public/people.js`. To try it locally, run `npm run live` beside `node dev.js`, then `npm run test:live`.
4. Set ADMIN_PASSWORD (12 characters or more) in the site's environment variables. Visitors can send photos only once it is set. `node dev.js` uses a local one, written in that file.
5. Deploy the project. Netlify Blobs provides the shared store. No separate database credentials are needed. Use a Git build so the function and dependencies are deployed with the browser assets.
4. Open the deployed site in two browser profiles. Post an idea, open it from the second profile, vote, add a comment and reload both profiles. Confirm the idea survives a redeploy.

## Getting around

- Choose **1 km** to see the full area and select a labelled destination. Search by mapped address, business or street. The index is incomplete and duplicate names may resolve to the nearest match to the centre.
- Walk starts near the current target, preferring a mapped footpath. Explore returns to an aerial view above the walker. This is a visualisation, not pedestrian routing.
- Explore by dragging. Pinch or scroll to zoom. Pan with two fingers, Shift-drag or right-drag.
- Walk follows a character from behind. Use WASD or the arrows to move, Shift to run and Space to jump. On a touch screen use the stick (push it further to run) and the Jump button. Drag to look around. Scroll or use + and − to change the camera distance; all the way in is first person.
- Click the round map or press M to jump to a listed place or any point on the map. Near an idea, press E or tap its label to read it. Take me there on an idea walks you to it.
- The home button resets your current view.
- Tap a surface to pin an idea. Select a marker or open Ideas to find a discussion. The list sorts by votes. Tap Vote again to remove your vote.
- Tap a wall and choose Add a photo of this wall. Drag the corners onto the building front, set the ends and height, and send it. It appears once the owner approves it.
- The owner checks photos and removes posts at /admin.html.
- Use Go to a place to visit a landmark. Street View opens a Google panorama near your walking position or orbit target. The camera heading is approximate. Google chooses the nearest available panorama.
- Choose Original model to see pre-mapping discussions. The old site used an arbitrary layout so moving pins automatically would misrepresent their locations.

## Nearby voice

In Walk mode, make your character visible and select **Voice** then **Join voice**. Only people who also join can hear you. Up to four neighbours connect at a time. Volume is full within 3 m, fades with horizontal avatar distance and reaches zero at 12 m. Walls do not block voices. Use **Mute** to listen or **Leave** to release the microphone. Hiding another walker ends your call with them. Switching to Explore, hiding your own character, leaving the tab or losing the live connection ends voice.

Deploy the live Worker from step 3 before publishing the browser assets. Voice stays hidden until the Worker advertises support. Test in two visible browser windows over HTTPS or on localhost, using headphones. Meet at the same landmark, separate and return. Run `npm run test:live` with no other local visitors.

The Durable Object matches walkers by reported position and sends only paired browsers each other's WebRTC setup messages. Audio travels directly between browsers. The app does not record it. Other participants may discover your IP address or record audio, and positions are self-reported. Do not treat proximity as a private conversation. Cloudflare STUN assists direct connections. A TURN relay is not configured, so some restricted networks may prevent calls.

## Local preview

Use Node 22.12+ and npm.

```sh
npm ci
npm run build
npm test
node dev.js
```

Open http://127.0.0.1:8123 in a WebGL 2 browser. Local preview uses the same request handler with an in-memory store that resets on restart. Production stores a shared document in ashford-ideas. Other build contexts share ashford-preview. Writes use conditional updates and retries. The browser checks for changes every 15 seconds while visible.

## Public participation

Display names are optional and unverified. A random browser identifier allows one active vote per browser profile per idea. The service stores its hash with each vote. Clearing browser storage or switching devices allows another vote. This is informal feedback.

Text and names are public. There is no automated moderation, abuse throttling or account recovery. Before promoting this widely, add moderation, rate limits and a privacy notice. Back up the bng1 and town keys before manually moderating the document. For high volumes, move to paginated records in a database.


## Photography

The 53 Google panoramas in `../screenshots` supply 97 textures on 54 footprints. Run `python3 survey/panoramas.py` from the repository root to regenerate `public/street` from the paired JPEG and JSON files. An optional argument selects another source directory. The model build uses the generated textures directly and does not need the original panoramas. Verify permission for the Google imagery before publishing.

Each row of `survey/frontages.json` gives the OSM ID and edge index separated by a dot, panorama number, start and end along the wall (null means the end of the edge), model height, left and right sampling offsets, and bottom and top sampling heights. All distances are metres from the viewer’s left or above the pavement. The projection uses the map reference points, a 2.55 m camera height and the panorama heading, tilt and roll. It expects a 360° image with the bottom quarter of the sphere omitted. Check the crops after changing footprints or camera data. A panorama assignment replaces the Commons selection for that edge.

survey/photos.py holds the Commons wall measurements including the Commons photo, the four corners of the real frontage, its height and the OSM edges it covers, measured in metres from the viewer's left. Running it downloads missing originals to survey/input/photos, straightens them and writes one JPEG per wall to public/photos. Pass wall names to rebuild only those. Heights come from the photo's proportions and are checked against LiDAR. The photographed wall sets the eaves and the roof meets it. Gables use a skyline. Edges without a photo keep generated walls.

Check every new wall in Walk mode, including its neighbours and roof line, and add its credit to public/sources.html. Do not use Google Street View as a source: its terms do not allow it. Tree foliage is generated locally.

survey/oil.py repaints those pictures as oils, stroke by stroke, into public/oil under the same names, with a sky and a tile of loose brushwork. The page shows public/oil in place of public/photos, and public/oil.js lays the loose brushwork over everything else. Run it again after changing a Commons photograph.

## Model pipeline

The site serves the committed model, public/ashford.glbz, a gzipped GLB that the page unpacks. No Python build step or Google key is required. Rebuilding the map is optional. Use Python 3.12 and the DejaVu fonts. They are read from /usr/share/fonts/truetype/dejavu, or from the folder in the FONTS environment variable.

```sh
python3 -m pip install -r survey/requirements.txt
bash survey/fetch.sh
python3 survey/prepare.py
cp survey/input/data.json survey/features.json
python3 survey/photos.py
python3 survey/oil.py
python3 survey/paving.py
python3 survey/model.py
bash survey/fetch-wide.sh
python3 survey/satellite.py
python3 survey/district.py
```

Run `python3 survey/businesses.py` to refresh `public/businesses.json`, the details shown when a visitor taps the ⓘ above a shop in Today. It reads OpenStreetMap and then applies `survey/business-details.json`, which lists every business shown, its shopfronts, a short description and anything taken from its own website. Shops on Bank Street and North Street use `side-` walls, numbered as in `public/side-streets/walls.json`. A shop that is not on OpenStreetMap needs a `website` or a `source`, a sentence saying where the entry came from. A shopfront is a photographed wall with its left and right edges as fractions seen from the street. A `null` removes an outdated value from the map. The Businesses page counts the same list. `public/business-types.js` puts each `kind` in a type and a group, and a new `kind` has to be added there. New shops on OpenStreetMap have to be added to that file, and `checked` updated, by hand.

The fetch script downloads live data, so a later run can produce different outlines and shop names. For the committed map snapshot, copy survey/features.json back to survey/input/data.json instead of refreshing features.json. Recheck manual facade selections and walking viewpoints on every refresh.

Coordinates are in metres, with x = British National Grid easting − 601030, y = elevation above Ordnance Datum − 55, z = 142805 − northing. The bng1 key holds the mapped scene. The town key holds the previous model, generated by legacy.py. Keep these coordinate systems separate.

The district index in public/tiles/district.json contains 8 m terrain samples, satellite colours, footprints, street paths and searchable labels. Contains modified Copernicus Sentinel data 2025. The satellite script reads four TIFF blocks from the specified 25 August 2025 Sentinel-2 scene. Its ranges depend on that scene's grid. The 16 numbered 500 m tiles contain detailed roof meshes indexed against the district file. Rebuild and publish the entire directory together. The client renders simplified buildings first, downloads nearby roof tiles and fades façade details with viewing distance. The original model loads independently if the wider index is missing.

Run `survey/paving.py` after changing street furniture or kerbs. It checks tree pits, benches and bollards against the road and parking bays and generates `public/surfaces.png` and `public/grain.png`. The shader in `public/paving.js` combines the street plan with repeating herringbone brick, stone and asphalt textures. Kerbs and markings are estimates from the panoramas.

In Possible future one stone covers the whole street. `survey/floor.py` writes its two patterns to `public/floor.png`, and `public/floor.js` holds the middle line, the width of the middle band and the colours. `public/dogs.js` places the dogs, water bowls, bins and lead posts.

The fountain, 20 benches and bollards are built by `survey/street.py`. Panoramas 41–43 show a recessed tiled basin with a metal grate and no visible jet. The fountain position, seat locations and dimensions are approximate. Scene metadata carries their walking boundaries and the 56 central tree locations into the viewer. `public/trees.js` builds branching trunks and instanced leaf sprays for those trees. Low LiDAR readings under the crowns are supplemented by estimated heights from the street views. The outer district keeps its simplified trees.

The local correction in `survey/footprints.py` closes the gap between 25 and 27 High Street in the mesh, panorama projection and walking map. The original OSM outlines remain in `survey/features.json`. Panorama 43 and the LiDAR roof heights show continuous coverage here. The rear boundary is estimated.

The High Street mesh uses clipped exterior polygons and a smoothed two-metre terrain mesh. survey/roofs.py fits flat, lean-to, gabled and hipped roofs to the one-metre surface heights, for the High Street and the wider map alike, and photographed walls set the eaves. Run it on its own to check known shapes. Roof type and slope come from the survey; tiles, felt and colours are illustrative. Some courtyards, trees, canopies and narrow alleyways may be missing or distorted. Sign assignments use nearby business points. survey/model.py cuts windows, doors and shopfronts into walls without a photograph, and public/district.js draws their bricks, render and window frames. Storeys, facade materials, windows, window displays, chimneys, paving slabs, shop widths and street furniture are illustrative.

© OpenStreetMap contributors. The processed map data is distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). © Environment Agency copyright and/or database right 2022. All rights reserved. [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Contains OS data © Crown copyright and database right 2026.

### Bank Street, North Street and shopfront proposals

From this directory run `python survey/side_streets.py` with the survey dependencies,
the prepared terrain grid and the original JPEG/JSON pairs in `../screenshots2`.
Keep the district tiles and survey export in sync. The script projects cameras
91–135 and 136–161 plus six connecting views onto the footprint edges. Review
the selected walls again if the footprints or survey change. The numbered
photographs in `public/side-streets` correspond to entries in `walls.json`
(camera, left x/z, right x/z, height, clearance). Viewpoint corrections and
occlusion exclusions are in the generator. Sign positions refer to those wall IDs.

The High Street review in `public/shop-review.js` uses the mesh names from
`public/venues.js`. Unreviewed walls keep their original architecture. The six
design studies use UV corners in clockwise order from the upper left of each
proposal. Holland & Barrett uses a separate straight-on texture in the
model so the guide's foreground pedestrian remains outside the scene.
Their August 2024 Google Street View source cameras are 14 (health),
10 (bakery), 32 (optics), 42 (café), 46 (barber) and 47 (cakes).
In Possible future, `public/frontage-photos.js` maps each reviewed mesh or
side street wall ID to a JPEG in `public/frontages`. Sheets 0–9 and 13 use
three columns and four rows. Sheets 10 and 11 use four wide rows. Sheet 12
covers the complete arched elevation. Sheet 14 wraps the bakery corner. Sheets 15 and 16 cover the George Hotel and the Glass House.
The shared Starbucks and Brit Vape elevation uses panorama 13. See `public/high-street-bays.js` for the neighbouring photo joins. Tile indices start at zero. The third
value measures down from the eaves. Adjacent panels can share a crop across
a corner. Verify the join in Walk mode after changing a wall.
The future rota and service destinations are illustrative. Edit
`public/late-opening.js`, `public/destinations.js` and `public/vision.js` together.

### Upper floors in Possible future

`public/upper-floors.js` maps High Street wall names to the proposed upper floors.
Sheets 0–6 in `public/upper` each contain three columns and four rows. The
three-by-three returns sheet covers secondary elevations. Complete building
studies such as the George already include their upper floors. Click above a
shop to open the shared repair plan. The estimator in `public/restoration.js`
uses illustrative costs and does not save or submit financial information.

## Community

Open /community.html to browse without WebGL. Residents can choose a landmark or pin any location in the model. Both interfaces use the mapped ideas store and the same visitor ID. Saves stay in local storage. Sharing opens /discussion/:id with server-rendered social metadata. The discussion function bundles public/community.html.

The ten project questions in public/topics.js are editorial prompts. They start with no votes or comments. Only engagement and removal records are persisted for these prompts. Keep their IDs stable and never reuse an ID for a different question. The owner can remove them and individual comments in the existing admin page. Images in public/discussions are model views of Possible future. Resident links use a general High Street preview.

Residents can attach a two-to-five choice poll to a Community post. Poll responses are independent of idea votes and can be changed or withdrawn per browser. Only aggregate counts and that visitor’s selection are returned. These are informal responses, not verified individuals. Keep published editorial option order stable.

Businesses link to /community.html?shop=ID. New business-specific posts use directory IDs and coordinates. Older untagged pins are not assigned automatically. Followed threads and read times are stored locally. Check Community for new comments or progress updates. No emails or push messages are sent.

In /admin.html, expand Progress on a mapped idea, choose the stage and publish a dated note. Notes are public and append to the history. Check any formal decision before marking a proposal approved.

## Propose a layout

Choose Design in 3D from Community or tap open ground in the original High Street area of the mapped model. Community starts in Possible future. The ground shortcut keeps the current version. Tap the ground to move the selected object, use Add for another and select existing objects from the list. Choose Describe and post to publish the layout with an idea.

The preview is scoped to the selected thread. Positions and angles are saved in metres and degrees, with eight objects at most within an 18 metre span. The server validates dimensions, object types and spacing. The browser checks mapped obstacles during placement. This is a visual study, not a site access assessment.

## Virtual town halls

Open /?tour=walk for a self-guided five-stop walk. Use /admin.html to publish an invitation with an agenda, date and duration. Enter the start in the device time zone and check the displayed Ashford time. Upcoming walks appear in Community. Share the meeting discussion link. Cancel from the admin page to retain the discussion while withdrawing the invitation.

The timetable divides the duration equally between stops. During a live walk participants can catch up using Join group, which follows the timetable using their device clock. It does not track a host. Meeting chat uses public comments. The existing optional proximity voice service supports small groups, not a broadcast. Ending a tour closes navigation only. Use Leave in voice controls to end a call.

## Admin map improvements

See [selecting an object and running the private draft worker](docs/map-improvements.md).
