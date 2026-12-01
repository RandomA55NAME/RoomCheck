# Step 15: G Hotel Gurney rooms

**When:** Sat 6 Dec (morning), before testing with your real person

**Reference screenshots:** `reference/17-g-hotel-penang.jpg`, `reference/18-g-deluxe-photo-vs-3d.jpg`, `reference/19-g-suites-photo-vs-3d.jpg`, `reference/20-g-exec-suite-night-sea.jpg`. To show one to ILMUcode, switch to ilmu-glm-5.3-flash, attach it, and say "Make it look like this". Then switch back.

Copy everything in the box into ILMUcode (model: ilmu-glm-5.3):

```text
Add the four G Hotel Gurney room types, exactly as in notes/data.md and notes/room-layouts.md (sections "G Hotel Gurney ...").

1. Data: update PLACES.penang and HOTELS.ghotel (coordinates, rooms, official link, hero g_exterior, facts, note) and add ROOMS ghDeluxe, ghExec, ghSuite, ghExecSuite with their facts, warnings, photos and views ('city' or 'sea').
2. Window views per room: keep a set of panoramas per view (city: view_day/view_night, sea: view_sea_day/view_sea_night). When entering a room, use its view as the scene background; keep lighting/reflections from the city panorama so the sea doesn't tint the room blue.
3. Mirrored rooms: a builder can set mirror = true. After building, flip the room group with scale.x = −1 (position.x = W) and flip every collision rectangle, minimap item, door position and window line the same way. Start pose, labels, wheelchair targets and tour stops for a mirrored room are derived by x → W − x.
4. Builders: src/rooms/builders/ghStd.js (Deluxe + Executive share it; Executive = oak + geometric wallpaper + cage lamp + sea view + mirrored), ghSuite.js, ghExecSuite.js (mirrored). Use the gh_* textures through wall skins with real tile sizes.
5. King/Twin: Deluxe and Executive have bedOptions ['king','twin']. The room panel shows two buttons "1 King bed" / "2 Twin beds"; switching rebuilds the room in place (keep the player where they are if the spot is free). A photo spot can say bed:'twin' and switches automatically.
6. Photo spots marked mirror:true show the photo flipped (thumbnail too) and the toast says it's a photo of a mirror-image room.
7. "Go to window" uses each room's window target (x, z, facing) instead of a hard-coded room check; the minimap draws window lines recorded by windowZ/windowX.

Check: from the door you can reach the bathroom, the bedside and the window in all four rooms as a wheelchair user, and each photo spot roughly lines up with its photo. Then push it to GitHub.
```

When it works and you've checked it in the browser, type: **Push it to GitHub.**
