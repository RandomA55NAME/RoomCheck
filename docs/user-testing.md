# Real-user testing

On **5 Dec 2026** our parents (Valerie's parents and De Xuen's parents) tried
the live site (https://roomcheck-final.netlify.app) on their own devices, with
no help beyond "see if you can find a room and walk around it". Faces are left
out of the photos on purpose, because this repo is public. All testers agreed
to take part and to be photographed.

| Tester | Device | What they tried |
| --- | --- | --- |
| A | Laptop | The homepage ("Know the room before you book") and the live 3D Earth, then Explore |
| B | Desktop | The Kuala Lumpur city, the hotel pins, and walking through the Marriott Executive Apartments 1-bedroom apartment |
| C | Tablet and phone | The KL city, the JW Marriott KL Studio Suite (room info, window-view note, minimap), and walking a room with the on-screen arrows on a phone |

## Photos

| | |
| --- | --- |
| ![Tester A on a laptop, homepage with the live Earth](user-testing/01-laptop-homepage.jpg) | ![Tester A on a laptop, homepage](user-testing/02-laptop-homepage-earth.jpg) |
| ![Tester B on a desktop, Kuala Lumpur city overview](user-testing/03-desktop-kl-city-overview.jpg) | ![Tester B on a desktop, KL city with hotel pins](user-testing/04-desktop-kl-city-hotels.jpg) |
| ![Tester B on a desktop, walking through the MEA apartment](user-testing/05-desktop-mea-apartment-walkthrough.jpg) | ![Tester C on a tablet, KL city](user-testing/06-tablet-kl-city.jpg) |
| ![Tester C on a tablet, JW Marriott KL Studio Suite](user-testing/07-tablet-jw-studio-suite.jpg) | ![Tester C on a phone, walking a room](user-testing/08-phone-room-walkthrough.jpg) |

## What we saw

**What they said:** they found it useful for booking, because seeing the room in
3D gives a better understanding of the space than the listing photos alone, and
they found the interface easy to use and easy to understand.

**Bugs found by watching, and fixed on 6 Dec:**

- On the **tablet**, the floating "Compare rooms" button sat on top of the room's
  minimap (photo 7). It now sits at the top right inside rooms.
- On the **phone**, the same button covered the room toolbar ("Find my room",
  StayFit Lab), and the "Layout estimated…" note overlapped the toolbar row
  (photo 8). On phones the button now hides (Compare stays in the hotel card,
  Find my room and the homepage), and the note sits below the toolbar.
- On the hosted site, Netlify's "Powered by Netlify" badge covered the corner
  of the minimap and the "Back to door" button (photos 7 and 8). The room's
  arrows and minimap now sit above it.
