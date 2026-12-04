// Hotels: shown as pins on the city map after flying in from the globe.

export const hotels = [
  {
    key: 'jw',
    name: 'JW Marriott Hotel Kuala Lumpur',
    shortName: 'JW Marriott KL',
    googleQuery: 'JW Marriott Hotel Kuala Lumpur', // Google reviews lookup
    address: '183 Jalan Bukit Bintang · next to The Starhill',
    lat: 3.14795,
    lon: 101.71382,
    roomTypes: ['jwKing', 'jwTwin', 'jwStudio'],
    officialLink:
      'https://www.marriott.com/en-us/hotels/kuldt-jw-marriott-hotel-kuala-lumpur/overview/',
    accessibilityNote:
      '♿ The listing says this room type offers no mobility-accessible rooms (no accessible tubs, no roll-in showers).',
  },
  {
    key: 'mea',
    name: 'Marriott Executive Apartments Kuala Lumpur',
    shortName: 'Marriott Exec. Apartments',
    googleQuery: 'Marriott Executive Apartments Kuala Lumpur',
    address: '17 Jalan Kia Peng · near KLCC Park',
    lat: 3.1503,
    lon: 101.7145,
    roomTypes: ['mea1br'],
    officialLink:
      'https://www.marriott.com/en-us/hotels/kulea-marriott-executive-apartments-kuala-lumpur/overview/',
  },
  {
    key: 'ghotel',
    name: 'G Hotel Gurney',
    shortName: 'G Hotel Gurney',
    googleQuery: 'G Hotel Gurney Penang',
    address: '168A Persiaran Gurney · between Gurney Plaza & Gurney Paragon',
    lat: 5.437902,
    lon: 100.310710,
    roomTypes: ['ghDeluxe', 'ghExec', 'ghSuite', 'ghExecSuite'],
    officialLink: 'https://gurney.ghotel.com.my/',
    heroPhoto: 'g_exterior.jpg',
    factsLine: '19 floors · 312 rooms · opened 2007 · faces the Strait of Malacca',
    note: "🛏 Booking.com lists every room type here as 'Sleeps 2 adults'.",
  },
  {
    key: 'pullman',
    name: 'Pullman Paris Tour Eiffel',
    shortName: 'Pullman Tour Eiffel',
    googleQuery: 'Pullman Paris Tour Eiffel',
    address: '18 Avenue de Suffren (entrance 22 Rue Jean Rey) · 350 m from the Eiffel Tower',
    lat: 48.855976,
    lon: 2.293221,
    roomTypes: ['pullmanSupTwin', 'pullmanClassicTwin', 'pullmanJuniorSuite'], // separately modelled 26 m² twin rooms + the 43 m² Junior Suite
    officialLink: 'https://pullman.accor.com/en/hotels/paris/7229.html',
    factsLine: '11 floors · 430 rooms · most with a balcony · 10 accessible rooms',
    note: '🛏 3D room models: Classic Twin · Garden View (26 m²), Superior Twin · Eiffel Tower View (26 m²) and Junior Suite · King + Sofa Bed (43 m²). Other room categories are not modelled yet.',
  },
];
