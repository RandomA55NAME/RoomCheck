// Room types: exact listed sizes, 3D dimensions, beds, facts, warnings and photos
// from the booking listings. size3d is [width, length, height] in metres.

export const rooms = [
  {
    key: 'jwKing',
    name: 'Superior King',
    listedSize: '37 m²',
    size3d: [4.3, 8.6, 2.75],
    beds: '1 King (1.93 × 2.03 m)',
    maxGuests: 3,
    facts: [
      '37 m² / 398 sq ft',
      'Max 3 guests, no rollaway beds, 1 crib',
      'Marble bathroom, separate bathtub & shower',
      'Wi-Fi free, coffee/tea maker',
    ],
    warnings: [
      'Listing says both "No window" and "Windows, soundproof". Walk to the curtain wall and judge for yourself.',
      'The window view is drawn from RoomCheck\u2019s own 3D KL map, from the hotel\u2019s real position, turned toward the Petronas Twin Towers. The listing does not say which way a room faces or which floor you get, so ask for a KLCC-facing high floor if the view matters.',
    ],
    photos: ['jw_king_bed.jpg', 'jw_king_bath.jpg'],
    windowView: 'kl', // live 3D KL city view (city/kl.js)
  },
  {
    key: 'jwTwin',
    name: 'Superior Twin',
    listedSize: '36 m²',
    size3d: [5.0, 7.2, 2.75],
    beds: '2 Twin (1.2 × 2.0 m each)',
    maxGuests: 2,
    facts: [
      '36 m² / 387 sq ft',
      'Max 2 guests, no rollaway beds, 1 crib',
      'Connecting rooms for some rooms',
      'Desk, safe, minibar, 24-h room service',
    ],
    warnings: [
      'Same "No window" / "Windows, soundproof" contradiction.',
      'Not mobility accessible (no accessible tub or roll-in shower).',
      'The window view is drawn from RoomCheck\u2019s own 3D KL map, from the hotel\u2019s real position, turned toward the Petronas Twin Towers. The listing does not say which way a room faces or which floor you get, so ask for a KLCC-facing high floor if the view matters.',
    ],
    photos: ['jw_twin_bed.jpg', 'jw_king_bath.jpg'], // same bathroom design
    windowView: 'kl',
  },
  {
    key: 'jwStudio',
    name: 'Studio Suite',
    listedSize: '65 m²',
    size3d: [7.4, 8.8, 2.8],
    beds: '1 King (1.93 × 2.03 m)',
    maxGuests: 3,
    facts: [
      '65 m² / 699 sq ft',
      'Max 3 guests, living & dining area',
      'Table seats 4, sofa, work desk',
      'Marble bathroom, oversized bathtub + shower',
    ],
    warnings: [
      'The window view is drawn from RoomCheck\u2019s own 3D KL map, from the hotel\u2019s real position, turned toward the Petronas Twin Towers. The listing does not say which way a room faces or which floor you get, so ask for a KLCC-facing high floor if the view matters.',
    ],
    photos: ['jw_studio.jpg'],
    windowView: 'kl',
  },
  {
    key: 'mea1br',
    name: '1 Bedroom Apartment, 1 King',
    listedSize: '65 m²',
    size3d: [7.2, 9.0, 2.8],
    beds: '1 King (1.93 × 2.03 m)',
    maxGuests: 3,
    facts: [
      '65 m² / 699 sq ft',
      'Max 3 guests, rollaway RM150/night',
      'Separate living room, dining & kitchen',
      'Floor-to-ceiling soundproof windows',
    ],
    warnings: [
      'The window view is drawn from RoomCheck\u2019s own 3D KL map, from the hotel\u2019s real position, turned toward the Petronas Twin Towers. The listing does not say which way a room faces or which floor you get, so ask for a KLCC-facing high floor if the view matters.',
    ],
    photos: ['mea_bedroom.jpg', 'mea_living.jpg', 'mea_kitchen.jpg', 'mea_bathroom.jpg'],
    windowView: 'kl',
  },
  {
    key: 'ghDeluxe',
    bedOptions: ['king', 'twin'], // the room panel switches the 3D beds
    name: 'Deluxe King or Twin',
    listedSize: '38 m²',
    size3d: [4.2, 9.0, 2.7],
    beds: '1 King (1.93 × 2.03 m) or 2 Twin (1.2 × 2.0 m) · toggle',
    maxGuests: 2,
    facts: [
      '38 m²',
      'city view',
      'Sleeps 2 adults, you choose 1 king or 2 twin beds',
      'Shower only (no bathtub), bidet, hairdryer',
      'Desk, seating area, minibar, kettle, safe',
    ],
    warnings: [
      'The window shows a real photo of the Gurney Drive skyline as an illustration of the city side. Which way your room faces and how high it is are not in the listing, so the actual view may differ.',
    ],
    photos: ['g_deluxe_twin2.jpg', 'g_deluxe_bath.jpg', 'g_deluxe_twin.jpg'], // mirror-image room: show flipped
    windowView: 'gurneyCity',
  },
  {
    key: 'ghExec',
    bedOptions: ['king', 'twin'], // the room panel switches the 3D beds
    name: 'Executive Double or Twin',
    listedSize: '38 m²',
    size3d: [4.2, 9.0, 2.7], // Deluxe plan, mirrored
    beds: '1 King or 2 Twin · toggle',
    maxGuests: 2,
    facts: [
      '38 m²',
      'sea or city view',
      'Sleeps 2 adults, 1 king or 2 twin',
      'Executive Lounge access, coffee machine',
      'Shower, desk, seating area, minibar',
    ],
    warnings: [
      'The description says "views of the sea or the city", but the room tags only say "City view". A sea view isn\u2019t guaranteed — ask when you book.',
    ],
    photos: ['g_exec_sea.jpg', 'g_exec_king.jpg', 'g_exec_desk.jpg'], // mirror-image room: show flipped
    windowView: 'sea', // view_sea_day / view_sea_night
  },
  {
    key: 'ghSuite',
    name: 'One-Bedroom Suite',
    listedSize: '67 m²',
    size3d: [7.4, 9.05, 2.8],
    beds: '1 King (1.93 × 2.03 m)',
    maxGuests: 2,
    facts: [
      '67 m²',
      'separate living room',
      'Sleeps 2 adults, 1 king',
      'Kitchenette (fridge, microwave, coffee machine, kettle)',
      'Bathtub by the window + separate shower',
      'Executive Lounge access',
    ],
    warnings: [
      'The window shows a real photo of the Gurney Drive skyline as an illustration of the city side. Which way your room faces and how high it is are not in the listing, so the actual view may differ.',
    ],
    photos: ['g_suite1_bed.jpg', 'g_suite1_living.jpg', 'g_suite1_bathview.jpg', 'g_suite1_bath.jpg'],
    windowView: 'gurneyCity',
  },
  {
    key: 'ghExecSuite',
    name: 'Executive Suite',
    listedSize: '78 m²',
    size3d: [8.0, 9.75, 2.8], // mirrored
    beds: '1 King (1.93 × 2.03 m)',
    maxGuests: 2,
    facts: [
      '78 m²',
      'separate living room',
      'Sleeps 2 adults, 1 king',
      'Sea-view desk, big sofa, coffee machine',
      'Bathtub behind a glass wall facing the bed',
      'Executive Lounge access',
    ],
    warnings: [
      'The bathroom has a glass wall facing the bed — less privacy if you share the room.',
    ],
    photos: [
      'g_esuite_bed.jpg',
      'g_esuite_bed2.jpg',
      'g_esuite_living.jpg',
      'g_esuite_desk.jpg',
      'g_esuite_bath.jpg', // photo aspect 2.17
    ],
    windowView: 'sea',
  },
  {
    key: 'pullmanSupTwin',
    name: 'Superior Room, 2 Single Beds, Eiffel Tower View, High Floor',
    listedSize: '26 m²',
    size3d: [3.7, 7.03, 2.6], // listing gives only the area; width × length is modelled (see notes/room-layouts.md)
    beds: '2 Single (twin) beds',
    maxGuests: 2,
    facts: [
      '26 m² / 279 sq ft',
      'Max 2 guests, 2 single beds',
      'High floor, Eiffel Tower view',
      'Flat-screen TV with free movies, high-speed Wi-Fi, air conditioning',
      '100% non-smoking hotel',
    ],
    warnings: [
      'Accor lists the views for this room as \u201cGarden View or Historic side view\u201d even though the room name says Eiffel Tower View. Ask the hotel to confirm the view when you book.',
      'The listing does not publish this room\u2019s width × length, the bed sizes or the ceiling height. The 3D model uses 3.70 × 7.03 m (= 26 m²), 1.0 × 2.0 m beds and a 2.6 m ceiling, so check measurements with the hotel.',
      'No balcony is listed for this room type (the Deluxe rooms have one).',
      'The window view is drawn from RoomCheck\u2019s own 3D Paris map, from the hotel\u2019s real position at a high floor, with the Eiffel Tower off to the desk side as in the listing photos. Rooms differ, so ask for a tower-facing high floor.',
    ],
    photos: [
      'pullman_sup_twin_bed.jpg',
      'pullman_sup_twin_view.jpg',
      'pullman_sup_twin_desk2.jpg',
      'pullman_sup_twin_bath.jpg',
      'pullman_view_eiffel.jpg',
    ],
    windowView: 'eiffel', // live 3D Paris from the hotel, see city/paris.js
    viewTurn: 0.4, // tower off to the desk side of the window, as in the desk photos
  },

  {
    key: 'pullmanClassicTwin',
    name: 'Classic Twin, Garden View',
    listedSize: '26 m²',
    size3d: [3.7, 7.03, 2.6], // modelled 26 m² footprint; hotel does not publish internal dimensions
    beds: '2 Single beds (estimated 1.0 × 2.0 m each)',
    maxGuests: 2,
    facts: [
      '26 m² / 280 sq ft',
      'Max 2 guests, 2 single beds',
      'Garden view · no balcony',
      'Tea/coffee, kettle, espresso machine, mini-fridge and mineral water',
      'Desk, safe, free Wi-Fi, air conditioning and rainfall-effect shower',
    ],
    warnings: [
      'The hotel publishes the 26 m² area and two-single-bed option, but not the exact room width × length, ceiling height or bed measurements. The 3D footprint (3.70 × 7.03 m) and 1.0 × 2.0 m beds are model estimates, not an official floor plan.',
      'The room is the 26 m² Classic Garden View category, not the separate 27 m² Classic Garden Balcony. The model does not include a balcony.',
      'The hotel’s text describes a rainfall-effect shower; its room gallery shows a bath with a glass shower screen. The model follows the photographed bath/shower arrangement, which may vary by assigned room.',
      'The garden panorama is an illustrative 3D background, not a verified view from a specific room. The hotel describes the view as garden-facing but does not publish a 360° view.',
    ],
    photos: [
      'pullman_sup_twin_bed.jpg',
      'pullman_sup_twin_desk.jpg',
      'pullman_sup_twin_bath.jpg',
    ],
    windowView: 'garden',
  },

  {
    key: 'pullmanJuniorSuite',
    name: 'Junior Suite, 1 King Bed with Sofa Bed',
    listedSize: '43 m²',
    size3d: [5.4, 7.97, 2.6], // listing gives only the area; width × length is modelled (see notes/room-layouts.md)
    beds: '1 King (est. 1.93 × 2.03 m) + 1 sofa bed for 2',
    maxGuests: 4,
    facts: [
      '43 m² / 462 sq ft',
      'Max 4 guests: 1 king bed + 1 sofa bed for 2 people',
      'Two separate rooms: bedroom + lounge',
      '2 TVs, mini-fridge, Nespresso machine, tea and Wi-Fi',
      'Bathroom with tub + rain shower, Clarins products, separate WC',
      'Bathrobes, slippers and safe',
    ],
    warnings: [
      'Accor\u2019s pages disagree on the size: the room list and booking page say 43 m² / 462 sq ft, but the suite\u2019s own detail page text says 35 m² (377 sq ft). The model uses 43 m². Ask the hotel to confirm before you book.',
      'The listing does not publish this suite\u2019s width × length, ceiling height, bed or sofa-bed sizes or furniture positions. The 3D footprint (5.40 × 7.97 m = 43 m²), the 1.93 × 2.03 m king bed, the 2.6 m ceiling and the layout are model estimates, not an official floor plan.',
      'The room list says \u201c1 sofa bed for 2 people\u201d, but one Accor listing shows a single sofa bed. The max of 4 guests only works if the sofa bed sleeps two, so confirm this when you book.',
      'The listing does not say which view this suite has. (The separate Junior Suite with Eiffel Tower view is a different room category.) The window shows an illustrative Paris panorama, so ask the hotel what you will actually see.',
      'Accor\u2019s listing for this suite carries an \u201caccessible room\u201d tag but does not say what is adapted. The photos show a walk-in shower with grab bars, but the WC is separate and small. In the model the king bed has about 1 m of floor on the window side (as in the bed & window photo) and about 0.6 m by the bathroom glass, so a wheelchair transfer works only from the window side. Ask the hotel before booking if you need step-free access.',
      'The 3D layout follows the six listing photos: the bathroom opens off the bedroom (walk-in shower, double vanity, frosted-blind glass panel), the lounge has a desk + TV and a light-blue sofa bed, and the bedroom has a wall TV and an armchair by the window. Accor publishes no floor plan, so the entry hall, WC, wardrobe and room dimensions are estimates (the hall is kept compact so the lounge and bedroom get the space the photos show).',
      'The bathroom photos show a walk-in shower with grab bars and a double vanity but no tub, while Accor\u2019s text says tub + rain shower. The model follows the photos (walk-in shower, no tub), so ask the hotel which one your room has. The photo labelled \u201colder decor\u201d shows a different furnishing (sofa under the window), so it has no 3D spot.',
    ],
    photos: [
      'pullman_junior_desk_bedroom.jpg',
      'pullman_junior_bedroom_bath.jpg',
      'pullman_junior_bedroom_lounge.jpg',
      'pullman_junior_bed_window.jpg',
      'pullman_junior_bath.jpg',
      'pullman_junior_lounge_sofa.jpg',
    ],
    windowView: 'paris', // view_paris_day / view_paris_night
  },
];
