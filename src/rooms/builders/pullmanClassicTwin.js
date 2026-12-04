// Pullman Paris Tour Eiffel — Classic Twin, Garden View.
// Hotel-published facts: 26 m², two single beds, garden view, maximum 2 guests.
// The hotel does not publish the room's exact width × length, ceiling height,
// or bed measurements. The 3.70 × 7.03 m footprint (= 26.01 m²), 2.6 m
// ceiling and 1.0 × 2.0 m beds are model estimates, not measured hotel plans.
//
// The hotel shows the same room photos for its twin categories, so this room
// uses the Superior Twin's plan (see pullmanSupTwin.js): window on the end
// wall, headboards on a side wall, desk + TV opposite. Only the window view
// differs (garden), set by the room's windowView in data/rooms.js.

import { buildPullmanTwin } from './pullmanSupTwin.js';

export function buildPullmanClassicTwin() {
  return buildPullmanTwin({
    key: 'pullmanClassicTwin',
    name: 'Classic Twin · Garden View',
    spotLabel: 'Bedroom · Garden View',
    eiffelPhotos: false, // the Eiffel-view window photo belongs to the Superior room
  });
}
