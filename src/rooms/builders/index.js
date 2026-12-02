// Room key → builder function, shared by the room stage and the floor-plan
// comparison. Builders take { bed } for rooms with a King / Twin choice.

import { buildJwKing } from './jwKing.js';
import { buildJwTwin } from './jwTwin.js';
import { buildJwStudio } from './jwStudio.js';
import { buildMea1br } from './mea1br.js';
import { buildGhDeluxe, buildGhExec } from './ghStd.js';
import { buildGhSuite } from './ghSuite.js';
import { buildGhExecSuite } from './ghExecSuite.js';

export const BUILDERS = {
  jwKing: buildJwKing,
  jwTwin: buildJwTwin,
  jwStudio: buildJwStudio,
  mea1br: buildMea1br,
  ghDeluxe: buildGhDeluxe,
  ghExec: buildGhExec,
  ghSuite: buildGhSuite,
  ghExecSuite: buildGhExecSuite,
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
};
