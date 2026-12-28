# Ashford Together: Today and Future High Street

**Status:** Product and implementation proposal  
**Audience:** Ashford residents, businesses, property owners, Ashford Borough Council, Kent County Council Highways, town-centre partners and community groups  
**Scope:** An interactive, evidence-labelled vision and a place-based delivery plan for Ashford town centre

## 1. Purpose

Ashford Together already lets people explore a mapped, photo-informed High Street, meet other walkers, and pin ideas to locations. This proposal adds a clear switch between the street as documented and a possible future, then connects each proposed change to a practical plan for investigation and delivery.

The future view should help residents understand the ideas and let officials and delivery partners inspect the locations, dependencies, ownership and evidence behind them. It is a civic conversation and coordination tool. It does not itself grant consent, establish policy, promise funding, or present an unapproved design as adopted council policy.

## 2. Product principles

1. **Show the present honestly.** Keep today's version tied to dated photos, surveyed positions and known model limitations. Label estimates.
2. **Label proposals clearly.** Mark the future scene as a concept. Link every change to its rationale, status, dependencies and source.
3. **Make action visible.** Each visual intervention has a corresponding action card with an accountable lead to be agreed, relevant partners, next step, dependencies and progress state.
4. **Design for everyone.** Treat step-free movement, a continuous accessible route, seating, safe crossings, servicing, emergency access, inclusive consultation and evening safety as core design inputs.
5. **Keep identity and coherence together.** A sign and shopfront guide should set proportion, placement, materials and illumination principles while preserving individual business character.
6. **Separate suggestions from decisions.** Community votes and comments are signals for discussion, not representative polling or formal consultation results.

## 3. Experience

### 3.1 Version switch

Add a persistent two-option control at the top of the screen: **Today** and **Possible future**. Keep the same camera, location, scale and orientation when switching. Use a short crossfade and retain Walk and Explore controls.

On first choosing Possible future, show a brief, dismissible explanation: “A community design concept. Proposed changes and costs are under review.” Keep a visible **Concept** label in the future view and in any screenshots or share links.

The switch changes the scene and its related action data together. It must not mix current buildings with future signs or future tables with current approvals without clearly identifying the mixture as a preview.

### 3.2 Future scene

For the initial concept, retain the existing terrain, street alignment and current building massing. Add changes as separate, reversible scene layers:

- A coherent shopfront and sign treatment, shown as a design direction rather than a binding standard.
- Selected cafés and restaurants with removable pavement tables, chairs, parasols only where appropriate, and a clear pedestrian route.
- A plausible evening lighting state with warm shop windows and street lighting. Preserve visibility and avoid implying that decorative lights replace adequate public lighting.
- A continuous pedestrianised High Street with no ordinary through traffic. Treat servicing as a defined exception to investigate, with delivery access during agreed night-time windows and separate arrangements for emergency, accessible and statutory access. Do not imply that a traffic order or operating regime has already been approved.
- A modest number of people seated, walking and meeting. Show activity concentrated at suitable frontages and public spaces rather than filling every shop or pavement.
- Optional ambient sound as a separate opt-in. Avoid music that implies an approved venue or event. Keep speech understandable and respect the existing voice chat controls.
- Small, locatable public-realm improvements such as trees, benches, bins and cycle parking where a surveyed space can support them.

Do not invent a changed building façade or business identity as a committed scheme. Each mockup should be labelled illustrative and linked to the design principles it demonstrates.

### 3.3 Action cards

Selecting a future intervention opens an action card. The card should include:

| Field | Content |
|---|---|
| Proposed change | Plain-language description and why this location was selected |
| Place | Building frontage, pavement segment, crossing, square or other mapped feature |
| Status | Idea, needs evidence, under discussion, feasibility, proposed trial, funded, in delivery, complete, paused |
| Lead and partners | Named organisation or “to be agreed”; likely teams and affected parties |
| Next step | One verifiable action, owner and target date when agreed |
| Dependencies | Land ownership, highway status, access, utilities, servicing, planning/listed-building requirements, licensing or funding to check |
| Evidence | Photos/date, measurements, accessibility review, business input, resident input, comparable costs and links |
| Success measures | Specific measures and when/how they will be checked |
| Feedback | Existing location-based idea thread and a route for corrections |

Do not display speculative costs, named commitments or deadlines as facts. Use “estimate to be developed” and “lead to be agreed” until verified.

### 3.4 Browse and share

Add a **Plan** entry alongside the version control and Ideas. It opens a readable list grouped by intervention and status, with a map jump to each location. Filters: all, public realm, shopfronts, evening uses, access and safety, and delivery status. Every action card has a stable link that opens the selected version and location. The page remains usable without WebGL and on a narrow phone screen.

## 4. Initial Ashford action framework

The categories below frame work for investigation. They do not claim every location is suitable or that a new regulation is necessary.

### A. Pedestrianise the High Street and manage access

Assess closing the High Street to general vehicle traffic and establish whether timed night-time delivery access can work. Map the proposed limits, access points, alternative routes, loading needs, emergency access, disabled people's access, servicing impacts and interactions with bus routes and surrounding streets. Confirm the highway authority, traffic-order process, enforcement, signage, exemptions and operating costs. Test delivery windows with businesses and residents before showing them as fixed.

### B. Shopfronts and signs

Prepare a proportionate shopfront and signage design guide for discussion. Audit current frontage conditions and relevant planning designations first. Document useful principles such as fascia proportions, placement, projecting signs, window graphics, materials, colour, lighting, clutter and accessible legibility. Offer example treatments for small independent businesses and a route to advice or small grants. Have the council's planning and conservation specialists establish which guidance and controls already apply, where they apply, and what approval or adoption route a new document would need.

### C. Café and restaurant terraces

Map candidate areas frontage by frontage. Measure clear pedestrian routes and identify crossings, tactile paving, entrances, bus movements, deliveries, utilities and emergency access. Check ownership and highway classification. Distinguish private land from highway. Where a pavement licence may apply, link to the current Ashford Borough Council process and conditions. A visual terrace is a concept until the relevant landowner and authority have reviewed it.

### D. Evening activity

Work with businesses, landlords and residents to test the gap in evening offer at specific locations. Examine vacant units, lease constraints, opening patterns, customer access, transport home, safety, noise and waste collection. Explore a mix of food, cafés, cultural use and community activity. Avoid promising that visualisation alone can create operators or solve commercial viability.

### E. Public realm and comfort

Audit paving, seating, shade, planting, litter, cycle parking, lighting, crossings and servicing with accessibility input. Identify maintenance responsibility and lifecycle cost before adding assets to the concept. Map evening routes and sight lines with residents and relevant safety partners.

### F. Governance, funding and delivery

Create a delivery group with council planning, licensing, regeneration and public-realm leads; Kent County Council Highways; affected businesses and property owners; and resident/accessibility representatives. For each proposed action, agree an accountable lead, decision route, funding source to investigate, milestones, maintenance owner and a public update cadence.

## 5. Data and architecture

### 5.1 Versioned scene data

Keep the documented present as the default and as the source of truth for current geometry. Add a version manifest, for example `public/visions/manifest.json`, with a schema version, current model identifier, vision identifier, labels, disclosure text and layer URLs. Store future changes as a small set of typed records rather than duplicating the full GLB:

```json
{
  "id": "terrace-lower-high-street-01",
  "type": "terrace",
  "location": {"kind": "segment", "start": [0, 0], "end": [0, 0]},
  "status": "needs-evidence",
  "title": "Explore a small pavement terrace",
  "rationale": "Test whether seating can support evening activity here.",
  "lead": null,
  "partners": [],
  "nextStep": "Confirm highway status, ownership and clear route on site.",
  "dependencies": ["access audit", "highways review", "business interest"],
  "evidence": [],
  "successMeasures": [],
  "updatedAt": "YYYY-MM-DD"
}
```

Use actual surveyed coordinates and source references before replacing placeholders. Never publish personal contact details in scene data.

### 5.2 Scene layers

Begin with procedural, low-complexity assets and facade overlays in a dedicated future layer. Avoid modifying the current photographic textures. Reuse current building geometry where possible. Store asset credits and concept provenance with the layer. Load only the selected scene's optional assets and dispose of hidden-layer resources when appropriate.

### 5.3 Plan content

For the first release, keep action records in checked-in JSON or Markdown reviewed through the repository. This makes the plan transparent and gives it version history. Add browser editing only after agreeing named editors, review, moderation, audit history and backups. Continue using existing public idea threads for open discussion, while clearly distinguishing them from action status maintained by the project team.

## 6. Delivery plan

### Phase 0 — Agree scope and evidence

- Confirm the project area and first set of locations with local stakeholders.
- Inventory relevant current council strategies, design guidance, licensing pages, ownership and highway status.
- Walk and photograph candidate sites, including a basic accessibility and evening-use audit.
- Agree visual disclosure, governance, content review and who can mark an action as complete.

**Exit:** An evidence register, selected pilot area, named content owners and agreed review process.

### Phase 1 — Version switch and one-street prototype

- Implement the persistent Today / Possible future switch, URL state and concept disclosure.
- Build one restrained future scene for a pilot segment, using reversible layers.
- Add Plan browsing and action cards for a small set of researched interventions.
- Keep keyboard, touch, screen-reader labels, reduced-motion preferences and non-WebGL plan access in scope.

**Exit:** Stakeholders can compare the same location and trace each visual change to an action card.

### Phase 2 — Co-design and feasibility

- Review the pilot with residents, young people, disabled people, businesses, landlords and officials.
- Measure candidate terraces and clear routes on site.
- Verify design, licensing, ownership, servicing and maintenance dependencies with responsible teams.
- Revise visuals and action statuses from recorded feedback. Keep a change log.

**Exit:** Each pilot action has a verified next step, an accountable lead or explicit “to be agreed,” and a documented feasibility gap list.

### Phase 3 — Prioritised delivery programme

- Group actions into near-term low-cost trials, enabling work and longer-term capital/public-realm schemes.
- Prepare cost estimates, funding options, procurement/consent steps and maintenance plans with the relevant owners.
- Publish milestones and progress updates in the plan.
- Trial temporary, reversible interventions where appropriate and measure results before permanent works.

**Exit:** A costed and owned programme for actions that have passed feasibility, with unresolved items clearly marked.

### Phase 4 — Review impact and maintain the plan

- Track agreed measures before and after interventions.
- Publish what changed, what did not, and why.
- Revisit the concept and action plan on a scheduled basis and after material policy or project changes.

**Exit:** A current plan with evidence, named maintenance responsibility and a public review date.

## 7. Measures

Set baselines before targets. Potential measures include evening footfall by time and location, business participation and trading hours, terrace use, reported accessibility barriers, dwell time, resident and business feedback, maintenance cost, vacancy and event attendance. Interpret seasonal changes and wider economic conditions. Do not use raw idea votes as proof of representative public support.

## 8. Accessibility, safety and privacy

- Include disabled people in the site audit and design review. Verify actual clear widths and routes on site against applicable requirements; do not infer compliance from the 3D model.
- Present accessible alternatives to terraces and events. Preserve entrances, crossing points and tactile surfaces in every concept iteration.
- Treat evening lighting, noise, waste, alcohol service, cycle conflicts and safe travel as linked questions for feasibility.
- Label the map as an approximation and advise that it is not an engineering or access survey.
- Keep voice chat optional and separate from the civic plan. Never imply that avatars, comments or votes represent verified local residents.

## 9. Acceptance criteria

1. The top-level switch reads **Today** and **Possible future** and preserves viewpoint when toggled.
2. The future view always displays a clear concept label.
3. Future scene changes are individually selectable and open the corresponding action card.
4. Action cards distinguish verified facts, proposals, unknowns and decisions.
5. The plan works on phone and desktop, with keyboard navigation and a non-3D access route.
6. Scene data and plan records are versioned and have source/credit metadata.
7. No terrace is represented as approved without verified site and authority review.
8. Public feedback is linked to locations without presenting votes as formal consultation.
9. The current scene and its photographic sources remain independently accessible.

## 10. Known constraints and references

The current app has one main Three.js scene, an existing header, location-based ideas, and a Netlify/Cloudflare live service. The version control can be client-side; authoritative vision content can initially be static and reviewed in Git. The current building and paving model is approximate, and a polished future layer needs commissioned or explicitly illustrative assets.

Ashford Borough Council describes the “T” around the bandstand as a focus for independent boutique retail and eateries and describes Lower High Street public-realm opportunities in its [Town Centre Improvements information](https://www.ashford.gov.uk/your-council/council-projects/town-centre-improvements/). This design should align with, and verify against, current adopted and active plans before claiming policy alignment.

Ashford Borough Council's [pavement licensing guidance](https://www.ashford.gov.uk/licensing/other-licensing/pavement-licensing/) explains that licences relate to certain highways, while furniture on private property does not require that licence. It describes consultation with Kent County Council Highways and other consultees, and consideration of disabled people's needs and access distances. The plan should link to current requirements and have the appropriate team confirm applicability for each site.

This is product and delivery design, not planning, licensing, highway, legal, financial or accessibility approval. Relevant officers and qualified specialists should confirm those matters for each location.
