// The world board of Leos Smash Racer: one board per course and class. The
// races kept on this device, the boards, the racer's name and the rankings
// panel are the site's own (js/rankings). A racer drives under the name they
// have on the whole site, and every finished race goes to its board by itself.
import { createRankings, words, player } from '../../../js/rankings/rankings.js?v=4';
import { BOARDS } from '../../../js/rankings/boards.js?v=2';
import { COURSES, RACERS } from './sim.js?v=2';

export const BOARD = BOARDS['leo_smash_race/sol'];
// The race names this game has always offered. They used to be the only ones; now they are ideas.
export const ALIASES = ['Dino Driver', 'Turbo Leo', 'Nitro Ninja', 'Smash Star', 'Sky Pilot', 'Boxenblitz', 'Night Racer', 'Drift Kid', 'Komet', 'Rennfuchs'];
const MODES = [['crew', 'Crew'], ['pro', 'Pro']];

/** What a board is sorted by: more points first, and between equal points the faster race. */
export function orderKey(score, time) {
  return score * 1000000 + (250000 - time);
}

export function validRecord(r) {
  return !!r && Number.isSafeInteger(r.score) && r.score >= 0 && r.score <= 200000
    && Number.isSafeInteger(r.time) && r.time >= 14000 && r.time <= 240000
    && typeof r.playerName === 'string' && r.playerName.length > 0 && r.playerName.length <= 16 && RACERS.some(racer => racer.id === r.racer)
    && COURSES.some(course => course.id === r.course) && MODES.some(([id]) => id === r.mode);
}

const clock = ms => {
  const seconds = Math.floor(ms / 1000);
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2,'0') + '.' + String(ms % 1000).padStart(3,'0');
};

export const rules = {
  lang: 'de',
  valid: validRecord,
  compare: (a, b) => orderKey(b.score, b.time) - orderKey(a.score, a.time),
  partOf: r => ({ course: r.course, mode: r.mode }),
  parts: [
    { key: 'course', label: 'Strecke', options: COURSES.map(course => [course.id, course.name]) },
    { key: 'mode', label: 'Klasse', options: MODES },
  ],
  // A row keeps the fields it always had.
  wire: r => ({ playerName: r.playerName, racer: r.racer, score: r.score, time: r.time, ruleset: 1, order: orderKey(r.score, r.time) }),
  // Rows of other rules, or whose order does not follow from their points and time, are left out.
  read: (row, part) => (row.ruleset === 1 && row.order === orderKey(row.score, row.time)
    ? { id: row.id, playerName: row.playerName, racer: row.racer, score: row.score, time: row.time, course: part?.course, mode: part?.mode }
    : null),
  row: r => ({ score: r.score.toLocaleString(words('de').locale), detail: RACERS.find(racer => racer.id === r.racer).name + ', ' + clock(r.time) }),
  names: ALIASES,
  ceiling: orderKey(200000, 14000),
};
export const rankings = createRankings(BOARD, rules);
export { player };
