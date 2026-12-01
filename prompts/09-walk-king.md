# Step 09: Walk King

**When:** Thu 4 Dec

**Reference screenshot:** `reference/06-jw-superior-king-entry.jpg`. To show it to ILMUcode, switch to ilmu-glm-5.3-flash, attach it, and say "Make it look like this". Then switch back.

Copy everything in the box into ILMUcode (model: ilmu-glm-5.3):

```text
Build first-person walking in src/rooms/walk.js and the first room, JW Superior King, in src/rooms/builders/jwKing.js.

Walking:
- Camera at eye height 1.60 m, rotation order YXZ. Drag to look (pitch limited), WASD / arrow keys to walk at 1.3 m/s (Shift 2.6), arrow left/right turn.
- Collision against the room edges and every obstacle rectangle with a 0.22 m body radius; slide along walls (test x and z separately).
- Clicking the 3D view blurs any focused input/select so the keys always work. Double-clicking the floor walks there smoothly. An on-screen pad (▲ ▼ ↶ ↷) is always shown in rooms, bottom right next to the minimap.
- Cap the frame time at 0.1 s so walking speed stays steady on slow computers.
- Start at the room's start position facing into the room; "Back to door" button returns there.

Room: build the JW Superior King exactly as in notes/room-layouts.md (section "JW Superior King"). Textures: carpet = jw_carpet.jpg, bathroom = jw_marble.jpg, headboard = jw_fabric.jpg, wood panels = jw_woodpanel.jpg. Colours: warm beige walls, dark grey bed base, black armchair with a gold cushion. Compare with reference/06 and reference/07 (use the flash model for the images).

Clicking the room row "Superior King" on the hotel card enters this room. Then push it to GitHub.
```

When it works and you've checked it in the browser, type: **Push it to GitHub.**
