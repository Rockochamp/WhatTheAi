/* Leo's Smash Race rankings. The races kept on this device, the world board, the racer's name
   and the rankings panel are the site's own (js/rankings); this file is the edition's one door
   to them. A racer plays under the name they have on the whole site, the game's own names are
   offered with it, and every finished race goes to the board by itself.
   LEORANK.ready resolves to { rankings, player, newId } or, should the site's module fail to
   load, to null: the game then plays on without rankings. */
(function(){
const RULESET=1;
/* The names this game has always offered. They used to be the only ones; now they are ideas. */
const NAMES=['Leo','Turbo Leo','Rocket Kid','Smash Star','Speedy','Super Pilot','Bibi Rider','Night Racer','Sky Hero'];
const valid=r=>r&&typeof r.playerName==='string'&&r.playerName.length>0&&r.playerName.length<=16&&Number.isSafeInteger(r.score)&&r.score>=0&&r.score<=1000000&&r.ruleset===RULESET;
/* A row says which racer and which track, in the game's own names for them. */
const row=r=>{const S=window.LeoSim||{};return {detail:[((S.VEHICLES||{})[r.vehicle]||{}).name,((S.TRACKS||[]).find(t=>t.id===r.track)||{}).name].filter(Boolean).join(', ')};};
const ready=Promise.all([import('/js/rankings/rankings.js?v=3'),import('/js/rankings/boards.js?v=2')]).then(([M,B])=>({
  rankings:M.createRankings(B.BOARDS['leo_smash_race/grokbot'],{valid,row,names:NAMES,ceiling:1000000}),player:M.player,newId:M.runId,
})).catch(e=>{console.warn("Leo's Smash Race: the rankings could not be loaded.",e);return null;});
window.LEORANK={ready,RULESET,NAMES};
})();
