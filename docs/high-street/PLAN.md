# Ashford High Street reconstruction log

[Reusable prompt](PROMPT.md) · [Work register](register.csv) · [Photo evidence](sources.csv)

## Baseline · 29 December 2026

The project directory contains 67 business records with 66 distinct High Street address strings. These are leads. Several records may describe one property, an address range or separate units. A further 13 records need a boundary or location check. The initial register also includes 16 of 97 photographed panels with no directory match. These include returns and parts of the former Odeon. The 96 review rows are not a count of premises.

## Checklist

- [x] Import directory hints and link existing photographed wall IDs.
- [x] Flag boundary cases and unassigned photo panels.
- [x] Set photo freshness rules and separate the two model reviews.
- [ ] Check both sides against independent address evidence, including missing, vacant and upstairs units.
- [ ] Pilot the evidence search at Kokoro, 83 High Street. Resolve any earlier shop image against dated opening and later photos.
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
