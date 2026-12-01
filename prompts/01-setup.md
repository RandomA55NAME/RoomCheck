# Step 01: Setup

**When:** Mon 1 Dec

Copy everything in the box into ILMUcode (model: ilmu-glm-5.3):

```text
Read README.md, notes/who-its-for.md and notes/data.md in this folder.

Set up a new web project here for "RoomCheck": a web app that lets a traveller see the real size of a hotel room before booking. The user spins a 3D Earth, flies into a city, clicks a hotel, picks a room type, and walks around a 3D model of that room in first person.

Tech rules:
- Vite + plain JavaScript (ES modules). No backend, no database, no API keys.
- three.js 0.169 from npm (we will use OrbitControls, RoundedBoxGeometry and RoomEnvironment from three/addons).
- Images are already in public/assets/. Don't move or rename them.
- Add a .gitignore with node_modules, dist and extras/.

Create this structure (empty modules with a short comment saying what each will do is fine for now):
src/main.js, src/data/places.js, src/data/hotels.js, src/data/rooms.js, src/globe.js,
src/city/cityMaterial.js, src/city/kl.js, src/city/penang.js,
src/rooms/context.js, src/rooms/furniture.js, src/rooms/builders/ (one file per room later),
src/rooms/walk.js, src/rooms/photoSpots.js, src/rooms/measure.js, src/rooms/wheelchair.js, src/rooms/minimap.js,
src/ui/booking.js, src/ui/dayNight.js, src/style.css

Fill src/data/places.js, hotels.js and rooms.js with the exact values from notes/data.md (keys, names, addresses, lat/lon, sizes, beds, max guests, listing facts, warnings, photo file names, official links).

index.html: full-screen canvas, dark UI, Inter font from Google Fonts. Show a spinning three.js test cube so I can check it runs with `npm run dev`. Tell me the command to run it.
```

When it works and you've checked it in the browser, type: **Push it to GitHub.**
