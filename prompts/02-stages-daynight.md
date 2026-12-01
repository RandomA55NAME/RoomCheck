# Step 02: Stages Daynight

**When:** Mon 1 Dec

Copy everything in the box into ILMUcode (model: ilmu-glm-5.3):

```text
In src/main.js build the stage manager for RoomCheck. Three stages: "globe", "city", "room".

- One WebGLRenderer (ACES tone mapping, soft shadows, pixel ratio max 2) shared by all stages; each stage has its own scene + camera.
- A black fade overlay (0.55 s) between stages.
- A breadcrumb bar at the top centre: "🌏 Earth › Kuala Lumpur › JW Marriott KL › Superior King". Each crumb except the last is clickable and jumps back to that stage.
- A small tween helper (duration + easing function) used for camera flights.
- A toast message box at the top for short tips.
- A small badge top-right under the day/night switch showing a note per stage (globe: "World map: Natural Earth"; city: "Stylised neighbourhood · positions approximate"; room: "Layout estimated from listing photos + listed size · not an official floor plan").

In src/ui/dayNight.js: a global day/night switch (two buttons top right "☀ Day" / "🌙 Night", and the N key). Other modules register hooks with onDayNight(fn) and get called with true/false whenever it changes.

For now each stage can show a placeholder (e.g. coloured background + its name) so I can test switching with the breadcrumbs.
```

When it works and you've checked it in the browser, type: **Push it to GitHub.**
