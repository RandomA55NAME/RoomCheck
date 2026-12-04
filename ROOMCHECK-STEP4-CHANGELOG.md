# RoomCheck Step 4 — Smart Room Decision Assistant

## Added
- Preference-based room matching assistant, available from the luxury homepage and the globe/city/room experience through a persistent `Find my room` control.
- Filters for guest capacity, minimum listed area, bed preference, view category, and requested features (living space, kitchen, bathtub, desk, balcony).
- Room-by-room match explanations using the current room catalogue fields.
- Add-to-comparison action from decision results.
- Direct launch into the existing 3D room viewer from each result.

## Scoring and data transparency
- The percentage is the proportion of selected checks that match the available room data. It is not a hotel quality score.
- Listed area is read from `listedSize`; 3D model dimensions are not substituted for listing measurements.
- View categories are drawn from existing `windowView` and room listing text. The interface warns that this does not guarantee an assigned room's actual view.
- Requested features are matched against existing room names, beds and facts. Missing information is not presented as verified.
- Accessibility is deliberately not inferred by this assistant; users should use the existing accessibility tools and confirm requirements with the hotel.

## Preservation
- No edits to `src/data/rooms.js`, `src/rooms/builders/`, room geometry, furniture, room scale, textures, materials, or the original Three.js scene implementation.
- The existing integrated homepage/comparison implementation remains in place.
- Only new `src/ui/roomDecision.js` and additive UI changes to `src/ui/roomcheckExperience.js` and `src/ui/roomcheckExperience.css` were made in this step.

## Additive update: destination filtering for room decisions

- Added a destination-city selector to the Smart Room Decision Assistant.
- Available destinations are populated from the existing `src/data/places.js` catalogue: Kuala Lumpur, Penang · Gurney Drive, and Paris · Eiffel Tower.
- Decision results are filtered to hotels assigned to the selected destination before preference matching.
- The `Check fit` action on each homepage room card now opens the decision assistant with that room's destination preselected.
- Users can change the destination to another city or choose All cities.
- No room records, dimensions, 3D models, room builders, or existing globe/city/room stage logic were changed.
