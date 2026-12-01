# Step 13: Wheelchair Mobile

**When:** Sat 6 Dec

Copy everything in the box into ILMUcode (model: ilmu-glm-5.3):

```text
"View as" and the wheelchair check in src/rooms/wheelchair.js.

- View as: Standing adult (eye 1.60 m, radius 0.22), Wheelchair user (eye 1.20 m, radius 0.36 = 0.72 m wide), Child (eye 1.05 m, radius 0.18). Changing it changes eye height and collision radius.
- For each room, flood-fill the floor on a 5 cm grid from the start position using the wheelchair radius, then check whether each target zone in notes/room-layouts.md (Bathroom, Bedside, Window) is reachable.
- In wheelchair mode the panel shows "♿ Wheelchair route from the door (0.72 m wide): Bathroom ✓ Bedside ✗ Window ✗".
- When walking as a wheelchair user is blocked in a spot where a standing person would fit, show a toast: "Blocked: a person could walk through here, but it's too narrow for a 0.72 m wheelchair."

Mobile: touch-drag to look, the on-screen pad works with touch, the room panel collapses to a "☰ Room info" button, the hotel card sits at the bottom, labels don't overlap. Test on a real phone using the live link. Then push it to GitHub.
```

When it works and you've checked it in the browser, type: **Push it to GitHub.**
