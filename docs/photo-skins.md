# Public photos on buildings

Agreed 27 December 2026. Visitors photograph a building and the photo becomes the skin of that wall in the 3D model, so the public improves how the town looks.

## Decided
- AI finds the corners of the frontage. Our own code does the straightening and fitting. AI never redraws a building, because it can invent signs, windows and names.
- Every photo waits for the owner's approval before the public sees it.
- Visitors can drag the corners. This is also the fallback when AI is unavailable or wrong.

## Flow
1. Walk or Explore: tap a wall, then Add a photo. The chosen wall is highlighted.
2. Take or choose a photo. The browser shrinks it, which also removes its location data.
3. AI returns the four corners, plus boxes around people and number plates.
4. The browser straightens the photo to the wall's real width, blurs those boxes and previews it on the building. The visitor adjusts the corners and sends it.
5. The visitor confirms that they took the photo and licenses it for use here. A credit name is optional.
6. The owner approves or rejects it on a private page. Approved skins load for everyone. The same page can remove ideas and comments.

## Rules
- One photo covers one wall, identified by building and edge. The newest approved photo wins; earlier ones are kept so the owner can go back.
- Only the straightened, blurred picture is stored. The original photo is not kept.
- The AI key and the owner's password are server settings, never in the page or the repository. AI calls have a daily limit for the site and one for each visitor.
- Pending photos are readable only by the owner.

## Approaches considered
- AI redraws the whole front: cleaner, but untrue to the town. Rejected.
- Visitors mark corners with no AI: cheapest, but more people give up. Kept as the fallback.

## Not included
Accounts, several photos merged on one wall, roofs, automatic approval.

## First step
Compare AI corners with the hand-marked ones in survey/photos.py before building any screens.
