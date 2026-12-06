# RoomCheck
<img width="2400" height="640" alt="Wordmark for the README@2x" src="https://github.com/user-attachments/assets/31d31014-f84f-40a3-b3de-1fc740da43b7" />


See the real size of a hotel room before you book.

**Live:** https://roomcheck-final.netlify.app

## Who it's for

Families booking hotels from photos alone — like my mum, who needs to know a room is really big enough and that my great-grandmother, who has a disability, can move around it before she books.

## What it does

Start on the homepage, tap the live 3D Earth, fly into Kuala Lumpur, Penang or Paris, pick a hotel, and walk its rooms in first person at their real size.

- **11 walkable room types in 3 cities.** JW Marriott KL, Marriott Executive Apartments KL, G Hotel Gurney Penang and Pullman Paris Tour Eiffel, built from listing sizes and photos. King/Twin switch, day/night lighting, and a window view that matches the room: the KL skyline toward the Petronas Towers, the Gurney seafront, or the Eiffel Tower.
- **Living 3D cities.** KL, Penang and Paris with their landmarks, busy streets, traffic, and boats on the water.
- **Photo spots.** Every listing photo lines up with the 3D room; slide between photo and 3D to see what the photo leaves out.
- **Measure, 1 m grid, "vs my room".** Check real distances, and compare the floor with your own room at home.
- **Accessibility.** View the room as a child, seated or wheelchair user; a route check shows whether a 0.72 m wheelchair can reach the bathroom, bedside and window, per room and on the hotel card.
- **StayFit Lab.** Add guests, luggage and belongings (suitcases, stroller, baby cot) to the room and get a stay-fit report for arriving, working, getting ready and sleeping.
- **Find my room.** Tell it your city, guests, room size, bed, view and must-have features; it ranks the rooms and opens the best match in 3D.
- **Compare rooms.** Put up to three rooms side by side, across hotels, then open any of them in 3D.
- **Guest reviews.** Each hotel card links straight to the hotel's reviews on Google Maps.
- **Also:** auto tour, minimap, all floor plans side by side at the same scale, room links (e.g. `#g-suite`), saved stays, browser back button, and layouts for phone and tablet.

Room layouts are estimates from listing photos and sizes, not official floor plans.

**Tested with real users:** our parents tried it on a laptop, desktop, tablet and phone. See [docs/user-testing.md](docs/user-testing.md).

## Run it

```
npm install
npm run dev
```

## Tech

Vite + plain JavaScript + three.js. No backend, no database, nothing to sign up for.

## Team & credits

Team RandomAssNAME — **Owen Teoh**  and **Valerie Khor**. Built during ILMUcode: Jom Bina (1–7 Dec 2026), built with ILMUcode.

- Full list of sources and licences: [CREDITS.md](CREDITS.md)
- Listing photos belong to the hotels (JW Marriott KL, Marriott Executive Apartments KL, G Hotel Gurney, Pullman Paris Tour Eiffel / Accor), used only to compare against the 3D rooms.
- Earth imagery: NASA Blue Marble. KL window view: Poly Haven (CC0). Gurney skyline: our own drone photo.
- 3D: three.js. Build: Vite. Hosting: Netlify. Reviews: Google Maps.
