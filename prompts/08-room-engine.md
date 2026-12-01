# Step 08: Room Engine

**When:** Thu 4 Dec

Copy everything in the box into ILMUcode (model: ilmu-glm-5.3):

```text
Build the room engine.

src/rooms/context.js: makeRoomContext(def) returns helpers bound to one room (W, L, H from rooms.js) that add meshes to a group and record obstacles (rectangles for collision) and minimap items:
- add(mesh, x, y, z, {collide, plan colour, shadow}), place(group, x, z, rotationY, options)
- floor, ceiling (plus a solid roof box above it that casts shadows, so sunlight only enters through windows), outer walls (one wall can be shortened to leave room for a side window)
- wallX / wallZ with door gaps (2.15 m high openings with a header above)
- door(alongZ, position, from, to, swingSide): a hinged door panel with a gold knob that swings open smoothly when the player is within 1.5 m and closes again
- windowZ / windowX: floor-to-ceiling glass with mullions, a sheer curtain (semi-transparent, registered so it can be hidden) and two dark drapes (which collide)
- cove(x0, x1, z0, z1): dropped ceiling border with a glowing LED strip
- light(x, y, z, dayIntensity, nightIntensity) and downlight(x, z) that react to day/night

src/rooms/furniture.js: a library of furniture built from boxes, rounded boxes and cylinders, each returning a Group with its origin at the footprint centre and the front facing +z: bed(width, length, {base, runner}) with pillows and duvet, floating nightstand, drum table lamp (glowing shade), floor lamp, armchair, ottoman, round desk with chrome X legs, office chair, sofa with cushions, round dining table with N chairs, dining chair, console with backlit LED strip, TV, wardrobe, built-in tub, freestanding oval tub, vessel-sink vanity, toilet, stool.

Shared materials: lamp shades and LED strips are emissive and glow brighter at night.

Also add skin(axis, position, from, to, yBottom, yTop, facing, textureName, tileSizeMetres): a textured plane 4 mm in front of a wall face whose texture repeat = size ÷ tile size (so mosaic and wallpaper keep their real scale), and skinRun(...) that does the same along a wall but skips door gaps.

Follow "Rules that stop flicker" at the end of notes/room-layouts.md: camera near plane 0.06, floor overlays at 8 mm with polygonOffset, wall skins with polygonOffset, glass renderOrder 1, sheers renderOrder 2, no duplicate mullions where two windows meet.
```

When it works and you've checked it in the browser, type: **Push it to GitHub.**
