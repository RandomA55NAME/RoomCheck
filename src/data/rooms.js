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
    ],
    photos: ['jw_king_bed.jpg', 'jw_king_bath.jpg'],
    windowView: 'city', // view_day / view_night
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
    ],
    photos: ['jw_twin_bed.jpg', 'jw_king_bath.jpg'], // same bathroom design
    windowView: 'city',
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
    warnings: [],
    photos: ['jw_studio.jpg'],
    windowView: 'city',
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
    warnings: [],
    photos: ['mea_bedroom.jpg', 'mea_living.jpg', 'mea_kitchen.jpg', 'mea_bathroom.jpg'],
    windowView: 'city',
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
    warnings: [],
    photos: ['g_deluxe_twin2.jpg', 'g_deluxe_bath.jpg', 'g_deluxe_twin.jpg'], // mirror-image room: show flipped
    windowView: 'city',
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
    warnings: [],
    photos: ['g_suite1_bed.jpg', 'g_suite1_living.jpg', 'g_suite1_bathview.jpg', 'g_suite1_bath.jpg'],
    windowView: 'city',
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
];
