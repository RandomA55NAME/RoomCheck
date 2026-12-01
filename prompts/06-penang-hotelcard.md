# Step 06: Penang Hotelcard

**When:** Wed 3 Dec

**Reference screenshot:** `reference/05-penang-g-hotel.jpg`. To show it to ILMUcode, switch to ilmu-glm-5.3-flash, attach it, and say "Make it look like this". Then switch back.

Copy everything in the box into ILMUcode (model: ilmu-glm-5.3):

```text
Build the Penang city stage in src/city/penang.js (see reference/05-penang-g-hotel.jpg), reusing cityMat.

- The coast runs along the line z = −120 + 0.28·x (metres); the sea is on the north side (smaller z): shiny blue by day, very dark at night. A sand strip along the coast, then Gurney Drive road with street lights.
- Instanced condo towers along the seafront (tallest near the coast), fewer and lower inland.
- Gurney Plaza: big mall block 120 m east of the hotel. Gurney Paragon: mall block + glass tower 330 m west.
- Three soft green hill shapes far to the south labelled "Penang Hill".
- G Hotel Gurney at the centre (see public/assets/g_exterior.jpg): a low podium, two tall beige end towers (22 × 20 m, about 70 m and 74 m) with a slightly lower recessed middle block between them, window grid from cityMat, a blue pool deck on the sea side, and an orange "g" logo sign near the top of the west tower that glows at night.
- The opening camera looks at the hotel from the sea side so other towers don't hide it.

Then the hotel card (shared by both cities):
- Hovering a hotel building highlights it (warm emissive); clicking it (or its pin label) flies the camera to it and opens a right-hand card.
- Card: hero photo (the hotel's own hero photo if it has one, e.g. g_exterior.jpg, else the first room's photo; for a hotel with no rooms yet, a box saying "📍 Building & location only."), name, address, a facts line (notes/data.md), one row per room type (thumbnail, name, "37 m² · 1 King · max 3", and a badge), the booking widget (next prompt — leave a placeholder), the hotel's note from notes/data.md, and (for hotels with 2+ room types) a button "🗺 Compare all floor plans at the same scale" (built in prompt 16).
- Clicking a room row will enter that room (placeholder for now).
```

When it works and you've checked it in the browser, type: **Push it to GitHub.**
