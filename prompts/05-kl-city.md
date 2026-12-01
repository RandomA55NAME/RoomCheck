# Step 05: Kl City

**When:** Tue 2 Dec

**Reference screenshot:** `reference/02-kuala-lumpur-city.jpg`. To show it to ILMUcode, switch to ilmu-glm-5.3-flash, attach it, and say "Make it look like this". Then switch back.

Copy everything in the box into ILMUcode (model: ilmu-glm-5.3):

```text
Build the Kuala Lumpur city stage (see reference/02-kuala-lumpur-city.jpg and 04-kuala-lumpur-night.jpg).

First, src/city/cityMaterial.js: a function cityMat(color, options) that returns a MeshStandardMaterial patched with onBeforeCompile. Using the world position and world normal of each wall pixel (works with InstancedMesh too), draw a window grid: cells 3.2 m wide × 3.6 m tall, glass only above 5 m height, dark blue-grey glass by day. At night (a shared uNight uniform set by the day/night hooks) about half the windows, picked by a hash of the cell, glow warm yellow as emissive. Option win:0 turns windows off (for malls).

Then src/city/kl.js, using positions converted from lat/lon with the formula in notes/data.md:
- Light ground, 140 m road grid (20 m roads), sky-blue background + fog by day, dark blue at night.
- About 800 instanced box buildings in 8 soft grey/cream colours, taller towards the Twin Towers, kept away from the hotels, landmarks, park and Jalan Bukit Bintang.
- KLCC Park (green area ~460 × 430 m at 3.1545, 101.7140) with an oval lake and ~450 instanced trees.
- Stylised Petronas Twin Towers (3.1579, 101.7116): two stacked-cylinder towers with spires and a skybridge, slightly glowing at night. KL Tower (3.1528, 101.7038). Convention Centre (3.1522, 101.7101). Pavilion KL (3.1490, 101.7134).
- Jalan Bukit Bintang as a diagonal road through the JW Marriott.
- JW Marriott: cream stone podium + tower with a green pyramid roof, rotated to face Bukit Bintang, with the gold "The Starhill" block beside it.
- Marriott Executive Apartments: slim bronze-glass tower (rounded rectangle ~40 × 30 m, ~140 m tall) with a gold crown.
- Street lights along the roads that only show at night.
- HTML labels for the landmarks and a white pin label above each hotel ("JW Marriott KL · 3 room types in 3D").
- OrbitControls with damping, min distance 90, max 3200, can't go below the ground. Opening flight: start high above, glide down to a view where both hotels are visible.

Check: both hotels are visible and night lights up the windows. Then push it to GitHub.
```

When it works and you've checked it in the browser, type: **Push it to GitHub.**
