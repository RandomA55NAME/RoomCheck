# Credits and sources

Everything RoomCheck shows that we did not make ourselves, and where it came from.
Sources were accessed 1–5 Dec 2026. All 3D rooms, furniture, cities and landmarks
are modelled in code by the team (no downloaded 3D models).

> **To fill in before submitting:** the one row marked **TO FILL** needs its source
> (website or creator) and licence, or the file should be replaced.

## Hotel listing photos

The photos belong to the hotels (or their photographers). RoomCheck shows them only
to compare each real room with its 3D model, and links back to the hotel to book.

| Files | Hotel | Source |
| --- | --- | --- |
| `jw_king_bed.jpg`, `jw_king_bath.jpg`, `jw_twin_bed.jpg`, `jw_studio.jpg` | JW Marriott Hotel Kuala Lumpur | © Marriott International. Hotel photo gallery: https://www.marriott.com/en-us/hotels/kuldt-jw-marriott-hotel-kuala-lumpur/photos/ |
| `mea_bedroom.jpg`, `mea_living.jpg`, `mea_kitchen.jpg`, `mea_bathroom.jpg` | Marriott Executive Apartments Kuala Lumpur | © Marriott International. https://www.marriott.com/en-us/hotels/kulea-marriott-executive-apartments-kuala-lumpur/overview/ |
| `g_exterior.jpg`, `g_deluxe_*.jpg`, `g_exec_*.jpg`, `g_suite1_*.jpg`, `g_esuite_*.jpg` | G Hotel Gurney, Penang | © G Hotel Gurney. Hotel's official website: https://gurney.ghotel.com.my/ |
| `pullman_sup_twin_*.jpg`, `pullman_junior_*.jpg`, `pullman_view_eiffel.jpg` | Pullman Paris Tour Eiffel | © Accor. Rooms page: https://pullman.accor.com/en/hotels/paris/7229/rooms.html and https://all.accor.com/en/hotel-7229-pullman-paris-tour-eiffel/index.shtml |

## Hotel and room details

Room sizes, beds, guest limits, floors and amenities come from each hotel's own pages
above. Where sources disagree, the room's warnings in the app say so.

| Data | Source |
| --- | --- |
| JW Marriott KL facts and room types | https://www.marriott.com/en-us/hotels/kuldt-jw-marriott-hotel-kuala-lumpur/overview/ and the hotel's rooms page https://www.marriott.com/en-us/hotels/kuldt-jw-marriott-hotel-kuala-lumpur/rooms/ |
| Marriott Executive Apartments KL | https://www.marriott.com/en-us/hotels/kulea-marriott-executive-apartments-kuala-lumpur/overview/ |
| G Hotel Gurney | https://gurney.ghotel.com.my/ ; "Sleeps 2 adults" note from Booking.com's G Hotel Gurney listing |
| Pullman Paris Tour Eiffel (430 rooms, room sizes, views, GPS 48.855976, 2.293221) | https://pullman.accor.com/en/hotels/paris/7229.html , https://pullman.accor.com/en/hotels/paris/7229/rooms.html and https://all.accor.com/en/hotel-7229-pullman-paris-tour-eiffel/index.shtml |
| Guest reviews (optional, live) | Google Maps Platform (Places API). Reviews belong to their authors and are shown with Google's attribution. Without a key, the app links to Google Maps instead. |
| City and landmark positions (KL, Penang, Paris) | Approximate GPS coordinates. The cities are stylised models, not maps. |

## Earth, window views and other images

| Files | What | Source |
| --- | --- | --- |
| `earth_satellite.jpg` | Globe texture | NASA Blue Marble: Next Generation. NASA Earth Observatory / Reto Stöckli, based on data from NASA and NOAA. Public domain (US Government work). https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/ |
| `view_gurney_city.jpg` | Gurney Drive skyline photo in the G Hotel city-view rooms | Drone photo by Owen Teoh (team member). © Owen Teoh, used with permission |
| `view_day.jpg`, `view_night.jpg` | KL window-view panoramas (night = darkened copy) | "Paul Lobe Haus" HDRI by Greg Zaal, Poly Haven. CC0 (public domain). https://polyhaven.com/a/paul_lobe_haus |
| `view_sea_day.jpg`, `view_sea_night.jpg` | Sea window-view panoramas | Made by the team (generated in code) |
| `view_paris_day.jpg`, `view_paris_night.jpg` | Paris window views | Made by the team (generated in code) |
| `view_garden_day.jpg`, `view_garden_night.jpg` | Garden window views (night = darkened copy) | **TO FILL** (Valerie: the 360° garden photo's website / creator and licence) |
| `earth.jpg`, `pullman_junior_suite_placeholder.jpg` | Not used by the app any more (an older world map and a placeholder) | Unused; safe to delete |

## Surface textures

All surface textures were made by the team, in one of two ways:

| Files | How they were made |
| --- | --- |
| `mea_marble.jpg`, `mea_rug.jpg`, `mea_wood.jpg`, `mea_painting.jpg` | Small crops of the Marriott Executive Apartments listing photos (the vanity marble, the blue rug, the floor and the painting in the living room), mirrored so they tile. The photos are © Marriott International (see above) |
| `jw_marble.jpg`, `jw_carpet.jpg`, `jw_woodpanel.jpg`, `jw_fabric.jpg` | Generated in code or cropped from the JW Marriott listing photos and mirrored to tile. The photos are © Marriott International (see above) |
| `gh_carpet.jpg`, `gh_birch.jpg`, `gh_geo.jpg`, `gh_damask.jpg`, `gh_tile_grey.jpg`, `gh_tile_black.jpg`, `gh_oak.jpg`, `gh_ash.jpg`, `gh_marble.jpg` | Generated in code (patterns, tiles, wood grain) to match the G Hotel listing photos |
| `pullman_carpet.jpg`, `pullman_stone.jpg`, `pullman_tile.jpg`, `pullman_floor_tile.jpg` | Generated in code to match the Pullman listing photos |

## Software, fonts and services

| What | Licence / terms |
| --- | --- |
| three.js 0.169 (3D engine, incl. OrbitControls) | MIT. https://threejs.org |
| Vite 5 (build tool) | MIT. https://vitejs.dev |
| Playfair Display (Claus Eggers Sørensen) and DM Sans (Colophon Foundry), via Google Fonts | SIL Open Font License 1.1. https://fonts.google.com |
| Google Maps Platform (Places) and Google Maps links | Google Maps Platform Terms of Service |
| Booking.com search links | Links only. No Booking.com content is copied. |
| Netlify | Hosting |
