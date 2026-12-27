# Ashford Together

Explore a stylised model of Ashford High Street in Kent, walk through town and suggest changes at specific locations. The scene is an illustration with approximate buildings and streets. It is unsuitable for surveying or navigation.

## Deploy on Netlify

1. Import the GitHub repository into Netlify and choose main as the production branch.
2. Keep the repository root as the base directory. The included netlify.toml sets the build command to `npm run build`, the publish directory to `public`, and the functions directory to `netlify/functions`.
3. Deploy the project. Netlify Blobs provides the shared store. No separate database credentials are needed. Use a Git build so the function and dependencies are deployed with the browser assets.
4. Open the deployed site in two browser profiles. Post an idea, open it from the second profile, vote, add a comment and reload both profiles. Confirm the idea survives a redeploy.

## Getting around

- Explore by dragging. Pinch or scroll to zoom. Pan with two fingers, Shift-drag or right-drag.
- Walk using WASD, the keyboard arrows or the on-screen directional pad. Drag to look around. The home button resets your current view.
- Tap a surface to pin an idea. Select a marker or open Ideas to find a discussion. The list sorts by votes. Tap Vote again to remove your vote.
- The model is included in public/ashford.glb. Run `python3 town.py` only to regenerate it. Changing geometry can move landmarks relative to existing pins.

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

Text and names are public. There is no automated moderation, abuse throttling or account recovery. Before promoting this widely, add moderation, rate limits and a privacy notice. Back up the town key before manually moderating the document. For high volumes, move to paginated records in a database.
