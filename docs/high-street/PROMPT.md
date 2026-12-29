# Reconstruct Ashford High Street, Kent

Work in the Ashford Together repository. Reconstruct the present street as accurately as the evidence allows. Then create a credible evening renovation of those same buildings. Use the Ashford style book in public/shopfronts.html. Keep working across both sides of High Street and Lower High Street, including corners, empty units, passages and entrances to upper floors. Never substitute an invented building for an unresolved address.

## Resume and account for every unit

1. Read docs/high-street/PLAN.md, register.csv and sources.csv. Run python3 survey/high_street_audit.py --sync. Resume the first unfinished task in the log. Keep earlier evidence and decisions.
2. Reconcile survey/business-details.json, public/businesses.json, public/places.json, survey/features.json, survey/frontages.json and the actual mesh. Walk both sides in order, one direction out and the other back. Independently check address lists, current business locators, OSM, local directories, planning records and street photos. Add missing units even if no business is listed. Resolve every unmatched wall and check uncovered portions of shared walls. Do not infer missing numbers from a numbering sequence.
3. Give each unit a permanent ID. Record its full verified address, postcode if known, trading name or use, relevant OSM way and wall IDs, left and right limits, entrances and both neighbours. Record ranges and letter suffixes exactly. Distinguish the building, the occupier and the photographed panel. One can have several of the others. Mark uncertain occupancy as unknown. Require evidence before declaring a vacancy.

## Find recent photographs for each address

Use live web and image searches on the date of the run. Search beyond the first result. For each unit search exact address with postcode, business name plus Ashford Kent, previous tenant, both neighbours, and the street block. Try “opening”, “new sign”, “refit”, “reopening”, “closing”, “to let” and recent local events. Seek both a clear close view of the entire shop and a pavement-to-roof view. Look for left and right approaches, side returns, roof and adjoining units.

- Start with the most recent 90 days. Check original posts by the specific branch, opening-day coverage, local photographers, dated customer photos, local news, street walks and recent community submissions. Search different sources and angles. A photograph of the shop next door may show the best roofline. Check for a different Ashford, a chain’s generic image, mirrored photos or a future rendering.
- If necessary expand to six months, then twelve. Record the search date, URLs, photographer, capture date or bounded interval, date evidence, upload date, rights and verdict in sources.csv. Record important rejected results and failed searches too. Never use upload, page update, map edit or copyright year as proof of capture. Trace reposts to the earliest appearance. Check visible signs, works and neighbouring tenants against independently dated events. If only the publication date is known, record capture as unknown.
- Seek two independent confirmations of the current occupant and visible state, including a recent dated street view. Reposts of the same photograph count once. Separate evidence of who trades here from proof of how the shop looks. Choose the newest credible image for each feature. Check for a change after it was taken. A photo taken before the latest change fails even if only a week old.
- Treat older council, heritage and estate-agent images as historical references by default. Use them for surviving architecture only when corroborated. For the current storefront require a reliable capture within 12 months and no newer contradictory evidence. Prefer the last 90 days. If confidence is insufficient, record the conflict, mark the step blocked, specify the exact missing shot and continue elsewhere. Never quietly pass an old image as current.
- Follow the project’s imagery rules in README.md and the terms of each source. Use only permitted sources for modelling and assets. Do not extract Google imagery or 3D meshes. Keep verification links separate from rights to publish. Seek original owner or community photos, appropriately licensed images and open survey data. Record attribution in public/sources.html. Do not publish identifiable bystanders or private information.

## Build Today before redesigning anything

For each building compare the live model with the references. Record discrepancies first. Use surveyed footprints, LiDAR, permitted aerial imagery, elevations and oblique views. Check dimensions against known measurements. Label estimates and hidden surfaces. Correct geometry in the existing pipeline, including roof pitches, parapets, chimneys, projecting bays, cornices, arches and recesses. Check the join with each neighbour. Do not bake prominent relief into a flat picture.

Rectify permitted photos by plane. Respect original aspect ratios, doorway positions and shop widths. Remove temporary obstructions only where other evidence shows what lies behind them. Keep real wear, current signage and materials in Today. Never use a proposed tenant or speculative restoration to fill a gap. Correct business metadata and clickable areas alongside the mesh. Keep source changes reproducible.

Review Today in the running website from across the street, both walking directions and above. Compare with dated evidence at the same angle. Check gaps, stretching, duplicated signs, roof seams, door clearance, collision and business selection. Save screenshots and record what remains uncertain. Complete the street-wide Today pass and report exceptions before starting Future. Only redesign buildings that passed Today review.

## Build Possible future

Reuse the verified envelope, structural openings, roof, boundaries and shared access. Check listing and conservation evidence. Apply the style book individually. Repair upper floors, retain sound materials and distinctive details, fit signs between uprights, light interiors and entrances gently, and place planting or seating only where space allows. Preserve the mix of uses. Label proposed changes and never imply a lease, permission or grant exists. Respect documented site-specific plans. Keep Valerie’s passage clear, County Square glazed, and the former Odeon continuous.

## Verify and hand over

Toggle both modes at identical camera positions. Check desktop and mobile. Walk the whole route both ways and inspect roofs from above. Compare loading time and texture memory against baseline. Run npm run build, npm test and the audit script. Save same-angle reference links and Today/Future screenshots for each completed building.

After each unit update register.csv, sources.csv and the dated log in PLAN.md. Record files, tests, decision, uncertainty, blocker and exact next action. Report separate counts for verified addresses, buildings, businesses and photo panels. State the oldest accepted capture and list every address needing a fresh visit. Never report the street complete while gaps remain.
