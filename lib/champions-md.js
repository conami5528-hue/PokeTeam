(function(){
  var C = window.calc;
  if(!C || !C.Generations){ return; }
  var MD = window.CHAMPIONS_MD = {
    reg: 'M-D',
    since: '2026-12-02',
    species: ["Grumpig","Flygon","Zangoose","Seviper","Kecleon","Regirock","Regice","Registeel","Latias","Latias-Mega","Latios","Latios-Mega","Porygon-Z","Heatran","Heatran-Mega","Regigigas","Cryogonal","Cobalion","Terrakion","Virizion","Greninja-Bond","Regieleki","Regidrago","Grafaiai","Flamigo","Dondozo","Tatsugiri","Tatsugiri-Droopy","Tatsugiri-Stretchy","Tatsugiri-Curly-Mega","Tatsugiri-Droopy-Mega","Tatsugiri-Stretchy-Mega"],
    items: ["Choice Band","Choice Specs","Assault Vest","Weakness Policy","Mirror Herb","Flame Orb","Toxic Orb","Adrenaline Orb","Heatranite","Latiasite","Latiosite","Tatsugirinite"]
  };
  var EXTRA = {
    species: ["grumpig","flygon","zangoose","seviper","kecleon","regirock","regice","registeel","latias","latiasmega","latios","latiosmega","porygonz","heatran","heatranmega","regigigas","cryogonal","cobalion","terrakion","virizion","greninjabond","regieleki","regidrago","grafaiai","flamigo","dondozo","tatsugiri","tatsugiridroopy","tatsugiristretchy","tatsugiricurlymega","tatsugiridroopymega","tatsugiristretchymega"],
    moves: ["conversion","conversion2","crushgrip","doodle","dragonenergy","lusterpurge","magmastorm","mistball","orderup","thundercage"],
    abilities: ["battlebond","colorchange","commander","costar","download","dragonsmaw","slowstart","stormdrain","toxicboost","transistor","watercompaction","waterveil"],
    items: ["choiceband","choicespecs","assaultvest","weaknesspolicy","mirrorherb","flameorb","toxicorb","adrenalineorb","heatranite","latiasite","latiosite","tatsugirinite"]
  };
  var ABIL_FIX = {"heatranmega":{"0":"Water Compaction"},"tatsugiricurlymega":{"0":"Special Order"},"tatsugiridroopymega":{"0":"Special Order"},"tatsugiristretchymega":{"0":"Special Order"}};
  Object.keys(EXTRA).forEach(function(kind){
    var g0 = C.Generations.get(0)[kind], g9 = C.Generations.get(9)[kind];
    var proto = Object.getPrototypeOf(g0);
    if(proto.__mdPatched){ return; }
    var origGet = proto.get, origIter = proto[Symbol.iterator], add = {};
    EXTRA[kind].forEach(function(id){
      var x = origGet.call(g9, id);
      if(x && kind === 'species' && ABIL_FIX[id]){ x = Object.assign(Object.create(Object.getPrototypeOf(x)), x, {abilities: ABIL_FIX[id]}); }
      if(x){ add[id] = x; }
    });
    proto.get = function(id){
      var r = origGet.call(this, id);
      return r === undefined && this.gen === g0.gen && add[id] ? add[id] : r;
    };
    proto[Symbol.iterator] = function(){
      var self = this, out = Array.from(origIter.call(this));
      if(this.gen === g0.gen){ Object.keys(add).forEach(function(id){ if(!origGet.call(self, id)){ out.push(add[id]); } }); }
      return out[Symbol.iterator]();
    };
    proto.__mdPatched = true;
  });
  MD.added = { species: EXTRA.species.length, moves: EXTRA.moves.length, abilities: EXTRA.abilities.length, items: EXTRA.items.length };
  var origCalc = C.calculate;
  if(origCalc.__md){ return; }
  var PK = C.Pokemon.prototype, origClone = PK.clone;
  function applyMul(p, mul){
    Object.keys(mul).forEach(function(k){ p.rawStats[k] = Math.max(1, Math.floor(p.rawStats[k] * mul[k])); });
  }
  PK.clone = function(){
    var c = origClone.apply(this, arguments);
    if(this.__mdMul){ c.__mdMul = this.__mdMul; applyMul(c, this.__mdMul); }
    return c;
  };
  C.calculate = function(gen, attacker, defender, move, field){
    if(!gen || gen.num !== 0 || !attacker || !defender || !move){ return origCalc.apply(this, arguments); }
    var cat = move.category, type = move.type, a = attacker, d = defender, m = move, fix = [];
    var foul = move.named && move.named('Foul Play'), press = move.named && move.named('Body Press');
    var am = 1, dm = 1;
    if(cat === 'Physical' && a.hasItem('Choice Band')){ am *= 1.5; fix.push('Choice Band'); }
    if(cat === 'Special' && a.hasItem('Choice Specs')){ am *= 1.5; fix.push('Choice Specs'); }
    if(type === 'Electric' && a.hasAbility('Transistor')){ am *= 5325 / 4096; fix.push('Transistor'); }
    if(type === 'Dragon' && a.hasAbility("Dragon's Maw")){ am *= 1.5; fix.push("Dragon's Maw"); }
    if(cat === 'Physical' && a.hasAbility('Toxic Boost') && (a.hasStatus('psn') || a.hasStatus('tox'))){ am *= 1.5; fix.push('Toxic Boost'); }
    if(cat === 'Physical' && a.hasAbility('Slow Start') && a.abilityOn){ am *= 0.5; fix.push('Slow Start'); }
    var useDef = cat === 'Physical' || move.overrideDefensiveStat === 'def';
    if(!useDef && cat === 'Special' && d.hasItem('Assault Vest')){ dm *= 1.5; fix.push('Assault Vest'); }
    var bp = null;
    if(move.named && move.named('Crush Grip')){ bp = Math.max(1, Math.floor(120 * d.curHP() / d.maxHP())); }
    if(move.named && move.named('Dragon Energy')){ bp = Math.max(1, Math.floor(150 * a.curHP() / a.maxHP())); }
    if(am !== 1 && !foul){
      a = attacker.clone();
      var amul = {};
      amul[press ? 'def' : cat === 'Special' ? 'spa' : 'atk'] = am;
      a.__mdMul = amul;
      applyMul(a, amul);
    }
    if(dm !== 1){
      d = defender.clone();
      d.__mdMul = {spd: dm};
      applyMul(d, d.__mdMul);
    }
    if(bp !== null && bp !== move.bp){
      m = move.clone();
      m.overrides = Object.assign({}, m.overrides || {}, {basePower: bp});
      m.bp = bp;
      fix.push('BP ' + bp);
    }
    var r = origCalc.call(this, gen, a, d, m, field);
    if(fix.length){ r.mdFix = fix; }
    return r;
  };
  C.calculate.__md = true;
})();
