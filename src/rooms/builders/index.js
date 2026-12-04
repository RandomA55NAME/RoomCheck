// Room key → builder function, shared by the room stage and the floor-plan
// comparison. Builders take { bed } for rooms with a King / Twin choice.

import { buildJwKing } from './jwKing.js';
import { buildJwTwin } from './jwTwin.js';
import { buildJwStudio } from './jwStudio.js';
import { buildMea1br } from './mea1br.js';
import { buildGhDeluxe, buildGhExec } from './ghStd.js';
import { buildGhSuite } from './ghSuite.js';
import { buildGhExecSuite } from './ghExecSuite.js';
import { buildPullmanSupTwin } from './pullmanSupTwin.js';
import { buildPullmanClassicTwin } from './pullmanClassicTwin.js';
import { buildPullmanJuniorSuite } from './pullmanJuniorSuite.js';

export const BUILDERS = {
  jwKing: buildJwKing,
  jwTwin: buildJwTwin,
  jwStudio: buildJwStudio,
  mea1br: buildMea1br,
  ghDeluxe: buildGhDeluxe,
  ghExec: buildGhExec,
  ghSuite: buildGhSuite,
  ghExecSuite: buildGhExecSuite,
  pullmanSupTwin: buildPullmanSupTwin,
  pullmanClassicTwin: buildPullmanClassicTwin,
  pullmanJuniorSuite: buildPullmanJuniorSuite,
};

// Short links: roomcheck…/#g-suite opens straight into that room.
export const ROOM_HASH = {
  jwKing: 'jw-king',
  jwTwin: 'jw-twin',
  jwStudio: 'jw-studio',
  mea1br: 'mea-1br',
  ghDeluxe: 'g-deluxe',
  ghExec: 'g-executive',
  ghSuite: 'g-suite',
  ghExecSuite: 'g-executive-suite',
  pullmanSupTwin: 'pullman-superior-twin',
  pullmanClassicTwin: 'pullman-classic-twin-garden-view',
  pullmanJuniorSuite: 'pullman-junior-suite-king-sofa-bed',
};

// Built room contexts used only for their plan data (floor-plan comparison,
// wheelchair check on the hotel card). Built once per room type, never shown.
const planCache = new Map();
export function buildPlan(key) {
  if (!planCache.has(key)) planCache.set(key, BUILDERS[key] ? BUILDERS[key]({}) : null);
  return planCache.get(key);
}
