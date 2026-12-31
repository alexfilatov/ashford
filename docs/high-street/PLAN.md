# Ashford High Street reconstruction log

[Reusable prompt](PROMPT.md) · [Work register](register.csv) · [Photo evidence](sources.csv) · [Field checklist](PHOTO-REQUESTS.md) · [Original panels](panels.csv)

## Baseline · 29 December 2026

The project directory contains 67 business records with 66 distinct High Street address strings. These are leads. Several records may describe one property, an address range or separate units. A further 13 records need a boundary or location check. The initial register also includes 16 of 97 photographed panels with no directory match. These include returns and parts of the former Odeon. The 96 review rows are not a count of premises.

## Checklist

- [x] Import directory hints and link existing photographed wall IDs.
- [x] Flag boundary cases and unassigned photo panels.
- [x] Set photo freshness rules and separate the two model reviews.
- [ ] Check both sides against independent address evidence, including missing, vacant and upstairs units.
- [x] Pilot the evidence search at Kokoro, 83 High Street. Resolve any earlier shop image against dated opening and later photos.
- [ ] Check Brit Vape, Starbucks and Holland & Barrett as one block. Resolve the missing address and shared edges.
- [ ] Check Valerie’s, County Square and the Odeon as architectural test cases.
- [ ] Finish the Today pass in street order. Record exceptions and request specific photographs where needed.
- [ ] Complete the style book pass for verified buildings.
- [ ] Review the full walk, compare screenshots, test performance and record release status.

## Keeping progress

Use todo, active, blocked, done or na in each stage. Record a dated evidence reference for any change and explain omissions. Use na only for a genuinely inapplicable check, such as the shop sign on a blank return. Keep the original hints intact. Add new rows with unique IDs for missing premises. Link returns to a principal record. Preserve the audit trail when tenants change.

Run `python3 survey/high_street_audit.py` for counts and consistency checks. Add `--sync` to append new candidates without rewriting existing rows. Review changed or obsolete entries manually. Check source dates and rights manually before signing off. The script cannot certify an image or an address.

## Dated work log

### 2026-12-29 · Baseline created

Completed the initial import and identified the following prior work. No new street photography or external address verification has been completed in this audit. All stages start at todo so prior implementation is checked again.

| Location | Already in the model | Still to verify |
|---|---|---|
| 25–27 High Street | Pediment and crest in both modes, commit 7fc2f32 | Check dimensions, rear roof, permitted texture source and both entrances |
| Starbucks and Brit Vape | Shared frontage adjustments in public/high-street-bays.js | Confirm current shop limits and independent access |
| County Square | Glazed entrance regression test in tests/frontages.js | Compare atrium and boundaries with current photos |
| Former Odeon | Continuous future frontage across panels 39 and 40 | Confirm current works and latest proposed elevation separately |

### 2026-12-29 · Kokoro · n13330925492

Address and occupant checked against K01 and K02. The existing wall image K03 still shows a letting sign. K04 gives no reliable capture date for a replacement. No model change. Both photo checks blocked. Seek a dated straight-on shop photograph and a wider shot with roofline and both neighbours. Exclude the separate Designer Outlet branch.

Next task is the Brit Vape and Starbucks boundary. Revisit Kokoro when photographs are available.

### Entry template

Date · record ID · address · stage · evidence IDs · work and files · tests and screenshot paths · remaining uncertainty · next action

### 2026-12-29 · 83–91 High Street · First reconstruction

- [x] Resolved the Kokoro image gap with two independently angled views taken by Tilman2007 on 23 May 2026. P01 also shows the window behind the High Street noticeboard. The former TO LET image remains in the base model as a fallback.
- [x] Applied K05–K06, P01 and H01 in Today at 83, 85 and 87, including the Bank Street return. Added three dormers, two stacks and a continuous tiled front slope to the shared roof. Credits and licence are in public/sources.html.
- [x] Adjusted shop markers and idea locations for the revised photo joins. The directory no longer assigns the right side of Holland & Barrett to Brit Vape. S01–S03 give a Starbucks trading address and historic building description. B01 and H01 support the Brit Vape location but do not establish lease boundaries.
- [x] Tested the visible information markers from High Street and Bank Street, compared desktop views from the front, corner and above, toggled Possible future and checked a narrow mobile viewport. The original proposed businesses remain unchanged.
- [ ] Confirm the depth of the corner recess, exact roof and stack dimensions and the side plinth concealed by a car. These are estimates. Resolve the full 89–91 elevation with a photograph taken within the last 12 months. No building has final survey sign-off yet.
- [ ] Review [the other 33 candidate photographs](photo-leads.csv) for dates, licences, occlusions and changes since capture. Start with 96–102 High Street. Reconcile the historic 83A address with entrances before adding a separate property.

Next task is the opposite side at 96–102. Keep the existing future proposals until the street-wide Today pass is complete.

### 2026-12-29 · 98–104 High Street · Opposite side

- [x] Matched the O₂, Snappy Snaps, Mobile Street and AJE1 branch addresses to May 2026 photos. The bakery at 104 was out of date. Updated the food shop description and business links.
- [x] Applied two dated images and checked a third angle. Added projecting first-floor bays and five dormers. Morning shutters are visible at 102 and 104. They are not evidence of closure.
- [ ] Verify actual eaves levels at 100–104, depth of window bays, and the historic 96/98 division. Seek open-door images of AJE1 and Mobile Street before final review.

**Running total** · 7 updated Today frontages using 6 photos. 30 further candidate photos await review. The directory contains 96 review items, including boundary checks and returns. No final building sign-off yet. Future storefront proposals have not been redesigned in this pass.

**Resume** · Review the four candidate photos of 25–27, including the side entrance and crest, then 21–23. Seek a clear recent shot of 89–91 including upper windows, both entrances and the boundary with Brit Vape. Check evidence and outstanding survey items before marking Today review complete.

[83–87 before](review/83-before.jpg) · [Today](review/83-today.jpg) · [Roof view](review/83-roofs.jpg) · [Mobile](review/83-mobile.jpg) · [Existing future proposal](review/83-future-existing.jpg) · [100–102 roof view](review/100-roofs.jpg)

Review images include the May 2026 textures from Tilman2007, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). See the [evidence register](sources.csv) for the original photos and the in-model credits for other data.

### 2026-12-29 · 21–27 and 31–31A High Street

- [x] Checked seven photographs taken on 23 May 2026. Used five for the model and two wider views to check the roofline and entrances. See [sources and capture dates](sources.csv), entries V21a through V31Ab.
- [x] Reconstructed the projecting windows, eaves, tiled slopes and chimney stacks over Kevin & Pink’s and The Fountain. Aligned Valerie’s pediment and crest with the photographic elevation in both versions. Kept the Cornerstone passage at 25A separate from the bar and the door at 27.
- [x] Replaced the equal split at 31–31A with the observed sign division, about 34% Bobinski Tattoo and 66% Hollywood Nails. Added the projecting bays and three dormers to Today.
- [x] Checked six business markers by clicking them in desktop Chrome. Inspected mobile, oblique and roof views and switched between Today and Possible future. All 48 tests and the local build passed.
- [ ] Confirm the tenant of 27. The photographed letting sign does not establish current vacancy. Measure the roof and bay depths, check the boundary at 31A and survey the passage at 25A, which is still a photo surface without a walkable courtyard.
- [ ] Revisit 31–31A in the future pass. The existing proposal still uses the old division. Carry the observed building proportions through before redesigning the shops.

**Running total** · 14 of 98 review records have Today updates using 11 photographs. This includes the separate passage at 25A. The register includes unmatched walls and boundary checks. All 14 still need final review. 23 photo leads remain unreviewed.

**Resume** · Check 46–52 against the May images and recent business pages, particularly any details behind the street lamp or flags. Seek unobstructed views of 29 and 89–91. Continue the Today survey before changing the future shopfronts.

| View | 21–27 | 31–31A |
| --- | --- | --- |
| Original | [Before](review/21-before.jpg) | [Before](review/31-before.jpg) |
| Today | [Front](review/21-today.jpg) · [Angle](review/21-angle.jpg) · [Roof](review/21-roofs.jpg) | [Front](review/31-today.jpg) · [Angle](review/31-angle.jpg) · [Roof](review/31-roofs.jpg) |
| Mobile | [21–27](review/21-mobile.jpg) | [31–31A](review/31-mobile.jpg) |
| Existing future proposal | [21–27](review/21-future-existing.jpg) | [31–31A](review/31-future-existing.jpg) |

Model views include textures adapted from Tilman2007’s May 2026 photographs, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [Original photographs and other map credits](../../public/sources.html).

### 2026-12-29 · 46–52 High Street

- [x] Compared the model with two images captured on 23 May 2026. The old textures repeated Chocolate Box across the salon and clipped the dormers. The adjoining panorama repeated the Tops Pizza logo. See [photo sources and address checks](sources.csv), H46p46 through H54lead.
- [x] Reprojected the four frontages in Today. The McDonald’s angle shows the entrance to Chocolate Box behind the lamp and flag. Retained the right-hand neighbour on the shared panel at 46. Modelled the roof slopes, eaves, three dormers and stack. Adjusted the shop selections to follow the photographed piers across the mesh edges.
- [x] Inspected desktop, mobile, both approaches, roof and version switching in local Chrome. All four business markers opened their expected entries. Build and 50 tests passed.
- [ ] Verify the name at 50. The May sign is partly hidden by a road sign. Two directories disagree and the registered office alone cannot settle this. Retained the existing Camis marker provisionally. A current oblique photo showing the full lettering would resolve it.
- [ ] Check the estimated roof heights and pier positions, especially the join at 48. A railing, a road sign and a pedestrian seen from behind remain visible in the source photos. Seek unobstructed views. Verify the neighbouring frontage at possible number 54 before modelling it in full. The letting brochure has no confirmed capture date.
- [ ] Carry the verified boundaries and roof into the future pass. The existing future proposal still uses the old divisions.

**Running total** · 18 of 98 records have Today updates, using 13 photos. All 18 await final review. 21 candidate photographs remain unreviewed.

**Resume** · Check the five views of 57–59, then 61 and 61A. Continue looking for clear recent shots of 29, 50 and 89–91.

| Location | Original | Today | Review |
| --- | --- | --- | --- |
| 46 | [Before](review/46-before.jpg) | [Front](review/46-today.jpg) | [Angle](review/46-angle.jpg) · [Roof](review/46-roofs.jpg) |
| 48–52 | [Before](review/48-before.jpg) | [Front](review/48-today.jpg) | [Angle](review/48-angle.jpg) · [Mobile](review/50-mobile.jpg) |

[Existing future proposal](review/46-future-existing.jpg) · Model views include adapted photographs by Tilman2007, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [Full credits](../../public/sources.html).

## 30 December 2026 · Both sides and adjoining passages

Reviewed all 97 original High Street panels in the running model and checked 18 additional views around junctions and side streets. [Camera positions and record links](panels.csv) refer to the original panels. Trees and adjacent walls obscure some doors. The old survey dates from August 2024 except for panel 53 from May 2025. None of those dates establishes the current shopfront.

The expanded [register](register.csv) covers 122 records. Of 88 High Street entries, 35 have Today changes and 53 still need evidence. There are also 20 boundary checks, nine unmatched walls and five linked panels. Across these groups 48 records have Today changes and 67 await evidence. Two off-street leads and five linked panels are excluded from those totals. Shared walls, returns and upstairs units mean these totals cannot be read as building counts.

Reviewed the remaining 21 photo leads and 33 additional ones. Of 70 [candidates](photo-leads.csv), 38 are used. This pass applies 23 additional photos and two existing hotel views to 30 more records. Business and listing links in [sources.csv](sources.csv) are leads only unless explicitly accepted. Some image searches returned HTTP 429. Keep those searches open. Neither an old façade nor a letting board establishes current occupancy.

- At 57–65 the model previously showed generic brick. Added the photographed elevations, timber gable and roof details. Verify the occupants of 57, 63 and 65 and the entrance to 61A. The view of 65 is oblique.
- At 67–75 corrected frontage proportions and business markers. Verify the passage at 67A and the depth of the bays at 73. Recheck the angled Your Move frontage.
- Updated 10, 16–20, 30–32 and 68, including the dormers and projecting hotel bays. A partial view of 30 leaves parts of the frontage uncertain. Retained older textures where a return was hidden or too blurred to replace.
- Checked Kings Parade and Middle Row alongside the High Street. Confirm the use of 10–12 Middle Row on site. Check split entrances at 83A and 96 and reconcile the conflicting records at 7–9 before making changes.

| Location | Previous model | Today |
| --- | --- | --- |
| 59–61 | [Before](review/centre-61-before.jpg) | [Street](review/centre-61.jpg) · [Roof](review/centre-roof.jpg) |
| 67–69 | [Before](review/centre-69-before.jpg) | [Street](review/centre-69.jpg) · [Mobile](review/centre-mobile69.jpg) |
| 73–75 | [Before](review/centre-75-before.jpg) | [Street](review/centre-75.jpg) |
| Hotels | | [County](review/centre-county.jpg) · [George](review/centre-george.jpg) |

Checked the switch to the [existing proposal](review/centre-future69.jpg) and business selection in Chrome. The build and all 52 tests passed. Model views include adapted photographs by Tilman2007, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [Full credits](../../public/sources.html).

**Outstanding work** · No final geometry or Today approvals yet. Depths, hidden roofs and joins need corroboration. Obtain permission to use recent straight-on and oblique photographs at the stops in the [field checklist](PHOTO-REQUESTS.md). Regenerate it with `python3 survey/high_street_audit.py --field-list`. Recheck occupancy and dimensions before signing off Today and starting the revised future elevations. The existing Possible future remains available.

## 30 December · Starbucks and Brit Vape, 89–91

The old panorama placed a tree, passers-by and a map board on the wall. The new Today model follows [the listed arrangement](https://historicengland.org.uk/listing/the-list/list-entry/1184508) within the existing OSM footprint. It keeps the left shop, the intervening doorway, and the two café displays flanking the second door separate. The arrival point now faces the café and offers the Starbucks information panel.

The supplied Street View panorama returned no imagery. Brit Vape and the repeated upper sash use [Tilman2007’s May 2026 view](https://commons.wikimedia.org/wiki/File:1071090_II_87,_HIGH_STREET_Ashford_20260523_0001.jpg) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The café uses adapted glazing from [Tim Sheerman-Chase’s 2023 photo](https://commons.wikimedia.org/wiki/File:85-91_High_Street,_Ashford.jpg) under [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). Door details, bay projection and lettering are approximations. Verify these, the roof and the exact split with a current unobstructed view. Possible future remains separate.

[Before](review/89-before.jpg) · [Today](review/89-today.jpg) · [Go to Starbucks](review/89-arrival.jpg)

50 records now have Today changes, including 36 High Street entries. The updated field list keeps the photographic gaps open.

### 30 December 2026 · Today street-wide geometry review

Walk and roof checks covered [97 original panels](panels.csv) mapped from 53 photo numbers. Several panels share one building and some walls span multiple units. The register tracks 88 High Street entries, including 36 previously updated, 50 partial models and two unresolved entrances. The wider register includes adjoining walls and boundary checks. Across both groups 50 Today updates await field review, 60 models remain partial and five entrances remain unconfirmed (36, 61A, 67A, 83A and 96). Seven linked or excluded records require no separate model.

[Elevation profiles](../../public/elevation-profiles.js) describe estimated recesses, arches, fascias and projections. The dedicated Starbucks block retains its own geometry. Reworked the curved colonnade at Kings Parade, Middle Row passage, Bank Street return at 54 and dormer placement at 54, Cake Box and NatWest. Fixed dark roof details including the crest at Valerie’s. Tested switching back from Possible future. That design remains separate pending verification of Today.

[1 Kings Parade](review/parade-corner.jpg) · [54 High Street](review/54-corner.jpg) · [NatWest](review/natwest.jpg)

Adapted May 2026 photography by Tilman2007 under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). See [image credits](../../public/sources.html) and [source register](sources.csv) for individual licences and architectural references.

The walk checks tested rendering. Trees, street furniture and adjoining walls obscure some angles. People, market stalls or foliage remain in older photographs, including at the former Odeon and Glass House. Earlier images of upper walls at B&M and Café Madeleine inform architecture only. The TGJones lettering is illustrative. Check the narrow return beside 2 Middle Row from the lane. Use the [field checklist](PHOTO-REQUESTS.md) to replace obstructed views and verify door positions, widths, heights and current signs before signing off a building.

### 30 December 2026 · Five landmark frontages

Walked the three arrival views and compared the six wall sections with Possible future. The work uses the existing August 2024 survey. All five records stay partial pending current photographs.

- [Former Odeon](review/Former-Odeon.jpg) · Aligned six windows and a projecting canopy across two panels. Estimated the obscured wing, canopy panels and parts of the mural from visible sections. The [council proposal](https://www.ashford.gov.uk/odeon) belongs in Possible future.
- [County Square, Nationwide and Metro Bank](review/County-Square.jpg) · The entrance is on panel 11 with Nationwide. Corrected the register, framed the full glazed atrium, modelled the angled return and joined the Metro fascia. Check door positions, sign projection and the obscured ATM.
- [The Glass House](review/The-Glass-House.jpg) · Preserved the separate right doorway. The window spacing, adjacent sash and reflection are estimates where foliage covers the upper floors. [Love Ashford](https://www.loveashford.com/business-directory/the-glasshouse/) identifies the venue at 22 High Street.

### 30 December 2026 · Retail frontages and the Bank Street corner

Compared [seven Today panels](review/retail-today.jpg) with [the same panels in Possible future](review/retail-future.jpg). The first row shows B&M, Tesco, Barclays with Iceland and Boots beauty. The second shows the Boots corner, Boots pharmacy and Sports Direct. See [photography credits](../../public/sources.html). These are separate design and survey views.

- 82–86 and 80 · Reconstructed two sets of B&M doors, estimated the logo hidden by a pole and straightened the Tesco fascia and upper window. The older upper brickwork reference remains in use.
- 66 and 64 · Preserved the Barclays lobby and cash machine beside the recessed Iceland entrance. The passage depth still needs measurement.
- 56 · Aligned the canopy across two panels. Used Bank Street photo 4 only for the lower entrance to avoid overlapping Boots signs. Check the roof, projecting fins and doors in daylight.
- 24–28 · Estimated the obscured upper bays from one visible sash and the central balcony. The Sports Direct lettering is illustrative. Retained the left passage and GAME shutter. A winter photograph is needed to verify the layout.

Current store directories support [B&M](https://www.bmstores.co.uk/stores/ashford-park-mall-85), [Tesco](https://www.tesco.com/store-locator/ashford/tesco-express-aa6d6abd-fe95-4002-8ec7-70180d5bd7a6), [Barclays](https://www.barclays.co.uk/branch-finder/branch/ashford), [Boots](https://www.boots.com/stores/928-ashford-high-street-kent-tn24-8tb) and [Sports Direct](https://www.sportsdirect.com/stores/ashford-high-st-store-325). Iceland has a [directory lead](https://www.yell.com/biz/iceland-ashford-878070/). No new photographs met the current survey criteria. All six entries remain partial.

### 30 December 2026 · Walking checks

Deployed the landmark and retail changes in 430a355 and cbf9b32. The 97-panel desktop route found a walkable viewpoint at every stop and restored Today geometry after switching modes. The busiest sampled frame rose from 648 calls and 1,230,569 triangles to 681 calls and 1,234,633 triangles. Camera clearance and measured model accuracy still need individual checks.

The mobile review showed prompts from shops behind the walker. Restricted the nearby shop prompt to forward-facing frontages and adjusted the Boots arrival. Rechecked Boots, County Square, The Glass House and switching views at the Odeon in a 390 × 844 browser. Build and 57 automated tests passed.

### 30 December 2026 · Remaining 41 High Street records

Reviewed the remaining 41 records. All 88 now have a first geometry pass, including shared buildings. The Today column has 36 initial reconstructions awaiting field checks, 51 partial records and one blocked record. None has final sign-off. The 34 linked, unmatched and boundary records are tracked separately.

The original 37-panel square sheets have been superseded by the 31 December review. See [imagery credits](../../public/sources.html).
- Reworked the corner fascia, Lloyds entrances, timber bays, bank piers, Northdown House glazing and the DEBRA frontage. Trim depth, hidden panes and replacement lettering are estimates. Some trees, pedestrians and older shop signs remain in the source photographs.
- Added separate search and picking for the upstairs entrance at 36. Check the recess width in person. At 61/61A the listed building has a shared bow. A dedicated 61A entrance is still unconfirmed.
- At 78 the food inspection supports the fishmonger. Its sign needs a current photograph. Possible future retains the earlier Shoe Zone design pending review. Check the KFC letting conflict, the boundary at 108–110 and the doors at 43–49.
- Build and 59 tests passed. Inspected the two views separately. No new field photography qualified for sign-off. Future redesign remains pending verified Today elevations.

### 31 December 2026 · Photographic alignment

[Before](review/pre41.jpg) · [Revised Today](review/last41.jpg) · [Future comparison](review/future41.jpg) · [Additional returns](review/returns.jpg) · [Index and model dimensions](review/remaining.csv)

Each camera faces one original wall perpendicularly. A metre has the same scale horizontally and vertically within each tile. Grey margins preserve proportions. The 100 main tiles cover 97 street panels and three timber shop walls. The extra sheet covers 15 further photo meshes. Compare tile numbers using the index, especially for the timber shops. The cameras crop at original wall boundaries, so dormers, shared upper floors and roofs can extend beyond the frame. Trees were hidden for the elevation review.

- Corrected perspective weighting, aligned the photographed jambs and confined the paving slope to the plinth. Kept the upper floors, fascias and dormers level. Checked both modes, including returns. Also screened all 163 side-street source images for tilted lines. Only selected images needed individual adjustments.
- Fixed overlapping North Street textures on the Lloyds return. Reprojected the paired bays at Connells and the ATM from Tilman2007’s May 2026 views of number 75. The lane at 2 Middle Row previously repeated the High Street windows. Its brick return is estimated.
- [Historic England](https://historicengland.org.uk/listing/the-list/list-entry/1071085) groups 19 and 19A. Added the missing address and a hipped roof using the existing footprint. The ridge height and access to 19A require a field check.
- 89 High Street records now include 37 initial reconstructions, 51 partial and one blocked. Alignment checks do not verify occupancy, survey dimensions or photographic freshness. Glass reflections, foliage and street signs still obscure details including the market row at tile 65. Tile 95 shows a vehicle at the edge of a brick wall. Neither is evidence that the building leans.

For each of the 100 main tiles we measured near-horizontal line segments in the true-aspect render using OpenCV’s line segment detector. We ignored the outer six pixels and segments shorter than 21 pixels or steeper than a 1 in 4 gradient. The mean absolute angle of the length-weighted median line per tile fell from 0.76° to 0.25° (no detected lines counted as zero). This measures visible image alignment, not survey accuracy.

## 31 December 2026 · Obstruction removal and shop checks

- Applied [ten photographic repairs](REPAIRS.md) in Today. Checked the joins in straight-on views, including the doorway at 50, the upper windows at 30 and the boundary between the bank and Mann. Used neighbouring sash windows on the same NatWest wall for an obscured pair. Removed a repeated Momo Kingdom logo and moved trim off the KFC sign.
- The older photograph at 50 reads Camise Hair Salon. The May 2026 view matches the orange design but the sign is partly hidden. Confirm current trading name before changing the directory.
- Searched for newer front views of 7–9, 11, 70–72, 74–76 and 78. No dated, reusable replacement found for these units. At 7–9 the branch listing conflicts with marketing evidence. The model keeps the photographed KFC sign pending a site check. Existing signs at 70–72, 74–76 and 78 are illustrations.
- Priority field shots are the full front, fascia and adjacent entrances at those addresses. Save the capture date and permission to use each image. AI repairs do not count towards current-photo sign-off.

## St George’s Square · 31 December 2026

- Removed the clipped brick house at the northern edge of the High Street model. OSM way 1153855997 is a shelter. Both exporters now omit its solid walls and collision footprint.
- Added the First World War tank, a separate canopy, plinth, paving, seating and bollards. Projected May 2026 photographs onto Jay’s Soul Food at 12 New Street and By the Tank Café at number 8. Both views share this geometry. See [photography credits](../../public/sources.html#photography).
- Use [Tank Memorial](https://ashfordtogether.co.uk/?place=tank) and [Jay’s Soul Food](https://ashfordtogether.co.uk/?place=jays) to review the square. Outstanding field checks include the café return, tank reverse, shelter heights, furniture positions and the boundary after the car park opened.
