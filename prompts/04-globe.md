# Step 04: Globe

**When:** Tue 2 Dec

**Reference screenshot:** `reference/01-globe.jpg`. To show it to ILMUcode, switch to ilmu-glm-5.3-flash, attach it, and say "Make it look like this". Then switch back.

Copy everything in the box into ILMUcode (model: ilmu-glm-5.3):

```text
Build the globe stage in src/globe.js (see reference/01-globe.jpg for the look).

- Sphere radius 1, 128×96 segments, textured with public/assets/earth.jpg (equirectangular), MeshStandardMaterial roughness 1.
- Blue rim glow: a slightly bigger sphere (1.12) with a back-side additive shader that is strongest at the edges.
- 2,500 small white star points on a large sphere around it.
- OrbitControls: no pan, damping, zoom distance 1.12–6, slow auto-rotate that stops when the user drags.
- Hemisphere + directional light; dimmer at night (use the day/night hooks).
- One pin per place from src/data/places.js: small gold dot, a pulsing gold ring lying on the surface, and an HTML label ("Kuala Lumpur" + small line "2 hotels scanned · click to fly in"). Hide the label when the point is on the far side of the globe. Put the KL label below its point so it doesn't overlap Penang.
- Clicking a pin or label: camera flies over 2.1 s toward that point (curving out a little in the middle), then fades into the city stage.
- Left panel: title "RoomCheck 1.0", one line description, a search box with a datalist of hotel and city names, and quick buttons for each hotel. Search rules: "jw / bukit bintang / starhill" → JW; "apartment / kia peng / executive / klcc" → Marriott Executive Apartments; "gurney / g hotel / penang / george town" → G Hotel; "marriott / kuala / kl / malaysia" → Kuala Lumpur. Anything else shows a toast: "isn't scanned yet. In the full version RoomCheck would build it from its listing photos."

Check: typing "gurney" flies to Penang.
```

When it works and you've checked it in the browser, type: **Push it to GitHub.**
