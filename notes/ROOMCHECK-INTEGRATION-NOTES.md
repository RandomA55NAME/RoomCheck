# RoomCheck integrated luxury homepage and comparison

## What changed

This is the first properly integrated homepage/comparison milestone, built on the original `RoomCheck-latest(3).zip` project.

- The existing Vite entry point (`index.html`) remains the application entry point.
- The existing globe/city/room application still initializes normally behind the new luxury landing overlay.
- The landing overlay is created by the additive module `src/ui/roomcheckExperience.js` and styled by `src/ui/roomcheckExperience.css`.
- The landing page's Explore action dismisses the overlay and reveals the existing globe experience.
- The Compare Rooms actions open a working comparison dialog populated from `src/data/hotels.js` and `src/data/rooms.js`.
- The comparison supports up to three rooms, persists selected room keys in local storage, and compares listing area, RoomCheck model footprint, bed configuration, guest capacity and view category.
- Each selected room can be opened in the original 3D room stage.
- The existing hotel card gets an additional Compare Rooms action. The existing same-scale floor-plan comparison remains separate and unchanged.

## Files changed

Existing files with small integration-only additions:
- `src/main.js` — imports and initializes the new overlay; exposes `enterRoom` and current state to the additive integration callback.
- `src/ui/hotelCard.js` — accepts an optional callback and adds a separate Compare Rooms button; the existing room rows and floor-plan comparison remain unchanged.

New files:
- `src/ui/roomcheckExperience.js`
- `src/ui/roomcheckExperience.css`
- `ROOMCHECK-INTEGRATION-NOTES.md`

No existing room data, `size3d` values, room builders, furniture, textures, room-stage geometry, camera logic, walking logic, city/globe scenes or existing feature modules were changed.

## Run

```bash
npm install
npm run dev
```

Open the normal root URL printed by Vite. The luxury landing experience is now the first screen at `/`, not a separate `/home.html` page. Choose Explore hotels to reveal the original globe. Compare Rooms is available on the landing page, as a floating action after entering the globe, and from each hotel's information card.

## Validation

- JavaScript syntax checked for the modified/new modules with `node --check`.
- All room image filenames referenced by the room catalogue were checked against `public/assets`.
- Original archive files were compared against the working copy. Only the two integration files listed above differ; all other original files remain byte-for-byte identical.
- A full Vite production build could not be run because `npm ci` timed out while retrieving dependencies in this environment. Run `npm install` locally before testing the production build.
