# Step 16: Extra tools (tour, size grid, vs my room, floor plans, share link)

**When:** Sat 6 Dec (afternoon)

**Reference screenshots:** `reference/21-grid-and-my-room.jpg`, `reference/22-floor-plans-same-scale.jpg`.

Copy everything in the box into ILMUcode (model: ilmu-glm-5.3):

```text
Add these tools to the room panel (buttons in the same grid as Measure / Back to door):

1. ▶ Auto tour: walk the visitor through the room's named stops (ROOMX.tour, or the minimap labels except ENTRY). For each stop find the nearest free spot (using the current viewer's body radius), find a path on a 10 cm grid (8 directions, no corner cutting), shorten it by skipping points while the straight line stays clear, then walk it at about 1.1 m/s, turning smoothly, and face the stop for ~1.4 s with a toast naming it. Any movement key, a photo spot or the button again stops the tour. If a stop can't be reached (e.g. as a wheelchair user) say so in a toast and move on.
2. 📐 1 m floor grid: thin cyan lines every metre across the floor plus labels "X m wide", "Y m long", "each square = 1 m × 1 m" that follow the 3D view.
3. 🏠 Vs my room: two inputs (width × length of your room at home, default 3.5 × 4.0, saved in localStorage inside try/catch). Draw an orange outline + light fill of that size centred on this floor, an orange dashed box on the minimap, and say "This room's floor is N× yours".
4. 🔗 Copy room link: each room has a short hash (#jw-king, #jw-twin, #jw-studio, #mea-1br, #g-deluxe, #g-executive, #g-suite, #g-executive-suite). Entering a room sets the hash; going back to a city/globe clears it; opening the site with a hash goes straight into that room. The button copies the link (or shows it in a toast if copying fails).
5. 🗺 All floor plans: a centred modal showing every room type of the hotel side by side at the SAME scale (1 m grid, furniture rectangles, blue window lines, labels, name, m², W × L). Clicking a plan enters that room. Also open it from the hotel card button.

All extras are drawn in a separate group in the room scene (not inside the room group, so mirrored rooms don't flip them) and are cleared when leaving the room.
```

When it works and you've checked it in the browser, type: **Push it to GitHub.**
