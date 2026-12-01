# Step 11: Window Light Panel

**When:** Fri 5 Dec

**Reference screenshot:** `reference/15-window-view-day.jpg`. To show it to ILMUcode, switch to ilmu-glm-5.3-flash, attach it, and say "Make it look like this". Then switch back.

Copy everything in the box into ILMUcode (model: ilmu-glm-5.3):

```text
Window view, lighting and the room panel.

Window view: load public/assets/view_day.jpg and view_night.jpg as equirectangular textures and use them as the room scene's background AND environment (PMREM) so the view through the glass looks real and shiny surfaces reflect it. Switch with day/night. Day: directional sun with shadows through the windows, soft hemisphere light. Night: sun off, lamps, downlights and LED coves bright, sheers slightly darker. See reference/15 and 16.

Buttons: "🪟 Go to window" (finds the nearest free spot in front of the window, faces it, opens the sheers) and "🌤 Open sheers / 🌫 Close sheers".

Room panel on the left (scrollable, collapses to a ☰ button on phones): room name + hotel, "Listing says 37 m²" vs "3D model floor area 37.0 m² (4.3 × 8.6 m)", bed size, ceiling height, the listing facts, a green "✓ Fits your group of 2." or amber "⚠ Your group is 3, but this room takes max 2." note, the warning from data.md, photo thumbnails, a "View as" selector, buttons (Measure, Back to door, Go to window, Open sheers, Photo spots), "Compare other rooms here" buttons that switch to the other room types of the same hotel, and the compact booking widget.

Minimap bottom right: room outline, furniture rectangles in their colours, window side as a blue line, room labels (BED, BATH, DESK...), gold dots for photo spots, the player as a purple dot with a view cone. Then push it to GitHub.
```

When it works and you've checked it in the browser, type: **Push it to GitHub.**
