/* Ken.AI rankings. The player's name, the lives kept on this device, the shared board and the
   rankings panel are the site's own (js/rankings); this file is the edition's one door to them.
   KENRANK.ready resolves to { rankings, player, bindNameField, newId } or, should the site's
   module fail to load, to null: the game then plays on without rankings. */
(function(){
const RULESET=1;
const valid=r=>r&&typeof r.playerName==='string'&&Number.isSafeInteger(r.score)&&r.score>=0&&r.score<=10000000&&r.ruleset===RULESET;
/* The "Best lives" this edition kept on the device before, in the shape it kept them. */
const adopt=read=>(read('kenai.v2.best')||[]).map((b,i)=>{const name=String(b.name||'Ken').slice(0,16);
  return {id:'before-'+i,ruleset:RULESET,playerName:name,life:name,score:b.score,age:b.age,cause:String(b.cause||'').slice(0,60),ambition:'',ambitionMet:false,grades:''};});
const ready=Promise.all([import('/js/rankings/rankings.js?v=1'),import('/js/rankings/boards.js?v=1')]).then(([M,B])=>({
  rankings:M.createRankings(B.BOARDS['kenai/grokbot'],{valid,adopt,
    /* `life` is the name a life was lived under. It stays on the device; a row keeps the fields it always had. */
    wire:r=>{const row=Object.assign({},r);delete row.life;return row;},
    row:r=>({detail:[r.age!=null?'lived to '+r.age:'',r.ambition?(r.ambitionMet?'✓ ':'')+r.ambition:''].filter(Boolean).join(', ')}),
    ceiling:10000000}),
  player:M.player,bindNameField:M.bindNameField,newId:M.runId,
})).catch(e=>{console.warn('Ken.AI: the rankings could not be loaded.',e);return null;});
window.KENRANK={ready,RULESET};
})();
