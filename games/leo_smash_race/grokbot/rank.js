/* Leo's Smash Race rankings. The races kept on this device, the world board and the rankings
   panel are the site's own (js/rankings); this file is the edition's one door to them. A name
   comes from the game's own list, and a score goes to the board only when the button is held.
   LEORANK.ready resolves to { rankings, newId, live } or, should the site's module fail to
   load, to null: the game then plays on without rankings. */
(function(){
const RULESET=1;
const NAMES=['Racer','Leo','Turbo Leo','Rocket Kid','Smash Star','Speedy','Super Pilot','Bibi Rider','Night Racer','Sky Hero'];
const valid=r=>r&&typeof r.playerName==='string'&&NAMES.includes(r.playerName)&&Number.isSafeInteger(r.score)&&r.score>=0&&r.score<=1000000&&r.ruleset===RULESET;
/* A row says which racer and which track, in the game's own names for them. */
const row=r=>{const S=window.LeoSim||{};return {detail:[((S.VEHICLES||{})[r.vehicle]||{}).name,((S.TRACKS||[]).find(t=>t.id===r.track)||{}).name].filter(Boolean).join(', ')};};
const ready=Promise.all([import('/js/rankings/rankings.js?v=1'),import('/js/rankings/boards.js?v=1')]).then(([M,B])=>({
  rankings:M.createRankings(B.BOARDS['leo_smash_race/grokbot'],{valid,row,ceiling:1000000}),newId:M.runId,live:M.isLiveSite(),
})).catch(e=>{console.warn("Leo's Smash Race: the rankings could not be loaded.",e);return null;});
window.LEORANK={ready,RULESET,NAMES};
})();
