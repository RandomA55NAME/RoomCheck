# RoomCheck
<img width="2400" height="640" alt="Wordmark for the README@2x" src="https://github.com/user-attachments/assets/31d31014-f84f-40a3-b3de-1fc740da43b7" />


See the real size of a hotel room before you book.

**Live:** https://roomcheck-shvt.netlify.app

## Who it's for

Families booking hotels from photos alone — like my mum, who needs to know a room is really big enough and that my great-grandmother, who has a disability, can move around it before she books.

## What it does

Spin a 3D Earth, fly into Kuala Lumpur or Penang, pick a hotel, and walk its rooms in first person at their real size.

- **8 walkable room types** — JW Marriott KL, Marriott Executive Apartments KL and G Hotel Gurney Penang, built from listing sizes and photos. King/Twin switch, day/night lighting, city or sea view at the window.
- **Photo spots** — every listing photo lines up with the 3D room; slide between photo and 3D to see what the photo leaves out.
- **Measure, 1 m grid, "vs my room"** — check real distances, and compare the floor with your own room at home.
- **Accessibility** — view the room as a child, seated or wheelchair user; a route check shows whether a 0.72 m wheelchair can reach the bathroom, bedside and window, per room and on the hotel card.
- **StayFit Lab** — add guests, luggage and belongings (suitcases, stroller, baby cot) to the room and get a stay-fit report for arriving, working, getting ready and sleeping.
- **RoomMatch** — tell it your guests, size, bed and must-haves; it ranks the rooms and walks you into the best match.
- **Guest reviews** — Google reviews on the hotel card, with "What guests mention" chips for room size, accessibility, noise and more.
- **Also:** auto tour, minimap, all floor plans side by side at the same scale, room links (e.g. `#g-suite`), saved stays, phone layout.

Room layouts are estimates from listing photos and sizes, not official floor plans.

## Run it

```
npm install
npm run dev
```

**Optional — live Google reviews:** enable *Maps JavaScript API* and *Places API (New)* for a Google Maps browser key (restrict it to your site), then copy `.env.example` to `.env.local` and set `VITE_GOOGLE_MAPS_KEY`. Without a key, the hotel card links to the reviews on Google Maps instead. `.env.local` is git-ignored — never commit your key.

## Tech

Vite + plain JavaScript + three.js. No backend, no database. One optional API: Google Maps (Places) for reviews.

## Team & credits

Team RandomAssNAME — **Owen Teoh**  and **Valerie Khor**. Built during ILMUcode: Jom Bina (1–7 Dec 2026), built with ILMUcode.
- Full list of sources and licences: [CREDITS.md](CREDITS.md)

- Listing photos belong to the hotels (JW Marriott KL, Marriott Executive Apartments KL, G Hotel Gurney) — used only to compare against the 3D rooms.
- Earth imagery: NASA Blue Marble. 3D: three.js. Build: Vite. Hosting: Netlify. Reviews: Google Maps.
