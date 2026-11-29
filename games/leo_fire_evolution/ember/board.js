// The world boards of Leo's Fire Evolution: one for every trail. The trails
// kept on this device, the boards, the player's name and the rankings panel
// are the site's own (js/rankings). A trail is walked under the name the
// player has on the whole site, and every finished trail goes to its board by
// itself.
import { createRankings, words, player } from '../../../js/rankings/rankings.js?v=4';
import { BOARDS } from '../../../js/rankings/boards.js?v=2';
import { points, worlds } from './worlds.js';

export const BOARD = BOARDS['leo_fire_evolution/ember'];
// The trail aliases this game has always offered. They used to be the only names; now they are ideas.
export const aliases = ['Ember Fox', 'Moss Scout', 'Moon Moth', 'Cinder Cub', 'Star Finch', 'Fern Sprite'];
export function valid(record) {
  return (
    record &&
    Number.isInteger(record.moths) &&
    record.moths >= 0 &&
    record.moths <= 3 &&
    Number.isSafeInteger(record.steps) &&
    record.steps > 0 &&
    record.steps <= 1000000 &&
    record.score === points(record.moths, record.steps) &&
    typeof record.alias === 'string' &&
    record.alias.length > 0 &&
    record.alias.length <= 16 &&
    /^[a-f0-9-]{36}$/.test(record.id) &&
    Number.isInteger(record.world) &&
    !!worlds[record.world]
  );
}

export const rules = {
  valid,
  // The boards are numbered from one; the game counts its worlds from zero.
  partOf: (record) => ({ world: record.world + 1 }),
  parts: [{ key: 'world', label: 'World', options: worlds.map((world, index) => [index + 1, world.name]) }],
  // A row keeps the fields it always had.
  wire: ({ alias, steps, moths, score }) => ({ alias, steps, moths, score }),
  read: (row, part) => ({ ...row, world: Number(part?.world) - 1 }),
  row: (record) => ({ detail: record.moths + ' of 3 moon moths, ' + record.steps + ' steps' }),
  about:
    'Each gate earns 500 points. Each moon moth adds 150. Finish in under 100 steps to earn one extra point for each step saved.',
  // The trails this edition kept on the device before. Not all of them were posted, so none is taken for a row of a board.
  adopt: (read) => read('leo-fire-evolution-ember-1:records') ?? [],
  names: aliases,
  ceiling: points(3, 1),
};
export const rankings = createRankings(BOARD, rules);
export { player };
/** The line for a trail that is on its board already, in the site's words. */
export const postedLine = () => words('en').sent;
