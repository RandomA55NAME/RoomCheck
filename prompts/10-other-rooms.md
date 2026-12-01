# Step 10: Other Rooms

**When:** Fri 5 Dec

**Reference screenshot:** `reference/08-jw-superior-twin-entry.jpg`. To show it to ILMUcode, switch to ilmu-glm-5.3-flash, attach it, and say "Make it look like this". Then switch back.

Copy everything in the box into ILMUcode (model: ilmu-glm-5.3):

```text
Build the other three rooms with the room engine, exactly as in notes/room-layouts.md:
- src/rooms/builders/jwTwin.js: JW Superior Twin (window on the x = W side wall, beds' headboards on the far wall)
- src/rooms/builders/jwStudio.js: JW Studio Suite (foyer + big bathroom at the entry, bed, TV wall with desk, sofa under the window, dining table for 4)
- src/rooms/builders/mea1br.js: Marriott Executive Apartment 1 Bedroom (wood floor mea_wood.jpg, rug mea_rug.jpg, painting mea_painting.jpg, marble mea_marble.jpg, kitchen, dining with pendant lamps, bedroom and bathroom with hinged doors)

Share the entry corridor + bathroom of the King and Twin in one helper (the Twin has its door at x 3.4–4.3).

Check each room against reference/08 to 13. Make sure you can walk from the door to the bathroom, the bedside and the window in every room without getting stuck. Then push it to GitHub.
```

When it works and you've checked it in the browser, type: **Push it to GitHub.**
