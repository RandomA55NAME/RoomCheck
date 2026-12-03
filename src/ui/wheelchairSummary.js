// Wheelchair check for a room type without walking in: builds the room's
// plan once (cached) and runs the same 0.72 m route check as the room view.
// Returns e.g. { Bathroom: true, Bedside: false, Window: true } or null.

import { buildPlan } from '../rooms/builders/index.js';
import { wheelchairRoutes } from '../rooms/wheelchair.js';

const cache = new Map();

export function wheelchairSummary(key) {
  if (!cache.has(key)) {
    const ctx = buildPlan(key);
    cache.set(key, ctx && ctx.targets ? wheelchairRoutes(ctx) : null);
  }
  return cache.get(key);
}
