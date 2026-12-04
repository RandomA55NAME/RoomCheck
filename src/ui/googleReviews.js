// Google reviews for a hotel, live from Google Maps (Places API, via the
// official Maps JavaScript API loader). Needs a browser key in .env.local:
//
//   VITE_GOOGLE_MAPS_KEY=your-key
//
// .env.local is git-ignored, so the key never goes into the public repo.
// Restrict the key in Google Cloud to your site (HTTP referrers) and to the
// "Maps JavaScript API" + "Places API (New)". Without a key, or if Google
// fails, callers fall back to a plain "Open on Google Maps" link.
//
// Results are kept for this page visit only (no long-term caching), and are
// shown with Google attribution as the Places terms require.

const KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY;

let loader = null;
function loadMaps() {
  if (!KEY) return Promise.reject(new Error('no-key'));
  if (window.google?.maps?.importLibrary) return Promise.resolve();
  if (!loader) {
    loader = new Promise((resolve, reject) => {
      window.__roomcheckMapsReady = () => resolve();
      const s = document.createElement('script');
      s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(KEY)}&v=weekly&loading=async&callback=__roomcheckMapsReady`;
      s.async = true;
      s.onerror = () => {
        loader = null;
        reject(new Error('load-failed'));
      };
      document.head.appendChild(s);
    });
  }
  return loader;
}

// The text Google is searched with for a hotel.
export function googleQuery(hotel) {
  return hotel.googleQuery || `${hotel.name}, ${hotel.city || ''}`.replace(/,\s*$/, '');
}

// Fallback link: Google Maps search for the hotel (no key needed).
export function mapsSearchUrl(hotel) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(googleQuery(hotel))}`;
}

export const reviewsConfigured = !!KEY;

const visit = new Map(); // hotel key → Promise<result>, this page visit only

// → { name, rating, count, url, reviews: [{ rating, text, when, author, authorUri }] }
export function fetchHotelReviews(hotel) {
  if (visit.has(hotel.key)) return visit.get(hotel.key);
  const p = (async () => {
    await loadMaps();
    const { Place } = await window.google.maps.importLibrary('places');
    const { places } = await Place.searchByText({
      textQuery: googleQuery(hotel),
      fields: ['displayName', 'rating', 'userRatingCount', 'reviews', 'googleMapsURI'],
      maxResultCount: 1,
    });
    const pl = places && places[0];
    if (!pl) throw new Error('not-found');
    return {
      name: pl.displayName || hotel.name,
      rating: pl.rating ?? null,
      count: pl.userRatingCount ?? null,
      url: pl.googleMapsURI || mapsSearchUrl(hotel),
      reviews: (pl.reviews || []).map((r) => ({
        rating: r.rating ?? null,
        text: typeof r.text === 'string' ? r.text : r.text?.text || '',
        when: r.relativePublishTimeDescription || '',
        author: r.authorAttribution?.displayName || 'Google user',
        authorUri: r.authorAttribution?.uri || '',
      })),
    };
  })();
  p.catch(() => visit.delete(hotel.key)); // allow a retry after a failure
  visit.set(hotel.key, p);
  return p;
}
