# Step 12: Photo Spots Measure

**When:** Sat 6 Dec

**Reference screenshot:** `reference/14-photo-vs-3d-slider.jpg`. To show it to ILMUcode, switch to ilmu-glm-5.3-flash, attach it, and say "Make it look like this". Then switch back.

Copy everything in the box into ILMUcode (model: ilmu-glm-5.3):

```text
Photo spots and the measuring tool.

src/rooms/photoSpots.js: each listing photo has the camera position it was taken from (notes/room-layouts.md: position + look-at point or yaw/pitch, horizontal FOV, photo aspect).
- Gold round labels with the photo thumbnail float in 3D at those spots ("📷 Bedroom"). Thumbnails in the panel do the same.
- Clicking one flies the camera there over 1.1 s, sets the field of view so the 3D matches the photo's framing, and lays the real photo on top, centred, at the photo's aspect ratio.
- A bar at the bottom: "3D [slider] Photo", "Flip" and "✕". The slider fades the photo's opacity. Walking or dragging exits. See reference/14.

src/rooms/measure.js: "📏 Measure" button and the M key. Click two points on any solid surface (ignore glass and sheers); draw a white line with a white label in metres (or cm under 1 m) that follows the 3D point on screen. List measurements in the panel with "clear".

Check: measuring the king bed's width gives about 1.93 m, and at each photo spot the 3D lines up roughly with the photo. Then push it to GitHub.
```

When it works and you've checked it in the browser, type: **Push it to GitHub.**
