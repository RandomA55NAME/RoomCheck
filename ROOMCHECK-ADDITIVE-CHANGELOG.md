# RoomCheck — additive homepage milestone

This update adds a separate luxury discovery page without changing the original application entry point or existing room implementation.

## New files

- `home.html` — additional homepage entry point.
- `src/roomcheck-home.js` — homepage, catalogue rendering, room decision assessment and comparison interactions.
- `src/ui/roomcheck/luxury.css` — isolated styles for the new homepage.

## How to run

1. Install dependencies in the project folder:
   `npm install`
2. Start the existing Vite development server:
   `npm run dev`
3. Open `/home.html` in the browser for the new luxury homepage.
4. Open `/` (the original `index.html`) for the original RoomCheck 3D experience.

The homepage links to the existing room experience using the original room hash routes. It imports the existing hotel, room and place data; it does not copy or change those records.

## Included in this milestone

- Luxury editorial homepage and responsive navigation.
- Search and destination filters over the existing room catalogue.
- Direct links from catalogue cards into the existing 3D room experience.
- Rule-based room decision shortlist using listed area, listed maximum guests and the room view category in the existing data.
- Side-by-side comparison of up to three rooms, with selection retained in local browser storage.

## Data and accuracy notes

- Room areas displayed are the existing `listedSize` values.
- The decision tool is a transparent rule-based guide, not an AI prediction.
- The view categories describe the existing RoomCheck model/listing notes and do not guarantee the assigned hotel's real-world view.
- Existing `size3d` values are not used as official floor-plan measurements.
- Users should review each room's warnings and confirm uncertain details directly with the hotel.

## Preservation boundary

This milestone adds files only. The existing `index.html`, `src/main.js`, `src/style.css`, `src/data/`, `src/rooms/`, `src/roomStage.js`, `src/city/`, `src/globe.js` and existing `src/ui/` modules are not modified by this milestone.
