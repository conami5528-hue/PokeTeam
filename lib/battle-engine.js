/* 雙打回合推演：引擎（不碰畫面）。規則照 Showdown，傷害用 @smogon/calc */
(function(root){
  function create(C, GEN, MV, zh){
    var ZM = zh.move, ZS = zh.species, ZA = zh.ability, ZI = zh.item;
    var STAT = {atk:'攻擊', def:'防禦', spa:'特攻', spd:'特防', spe:'速度', accuracy:'命中', evasion:'閃避'};
    var STATUS = {brn:'灼傷', psn:'中毒', tox:'劇毒', par:'麻痺', slp:'睡眠', frz:'冰凍'};
    var WEATHER = {Sun:'晴天', Rain:'下雨', Sand:'沙暴', Snow:'下雪'}, TERRAIN = {Electric:'電氣場地', Grassy:'青草場地', Psychic:'精神場地', Misty:'薄霧場地'};
    var WX = {sunnyday:'Sun', raindance:'Rain', sandstorm:'Sand', snow:'Snow', snowscape:'Snow', hail:'Snow'}, TX = {electricterrain:'Electric', grassyterrain:'Grassy', psychicterrain:'Psychic', mistyterrain:'Misty'};
    var ABW = {'Drizzle':'Rain', 'Drought':'Sun', 'Sand Stream':'Sand', 'Snow Warning':'Snow'}, ABT = {'Electric Surge':'Electric', 'Grassy Surge':'Grassy', 'Psychic Surge':'Psychic', 'Misty Surge':'Misty'};
    var ROCK = {Sun:'Heat Rock', Rain:'Damp Rock', Sand:'Smooth Rock', Snow:'Icy Rock'};
    var SEED = {Electric:['Electric Seed', 'def'], Grassy:['Grassy Seed', 'def'], Psychic:['Psychic Seed', 'spd'], Misty:['Misty Seed', 'spd']};
    var GUARD = {'Protect':1, 'Detect':1, "King's Shield":1, 'Spiky Shield':1, 'Baneful Bunker':1, 'Silk Trap':1, 'Burning Bulwark':1};
    var BERRY = {'Occa Berry':'Fire', 'Passho Berry':'Water', 'Wacan Berry':'Electric', 'Rindo Berry':'Grass', 'Yache Berry':'Ice', 'Chople Berry':'Fighting', 'Kebia Berry':'Poison', 'Shuca Berry':'Ground', 'Coba Berry':'Flying', 'Payapa Berry':'Psychic', 'Tanga Berry':'Bug', 'Charti Berry':'Rock', 'Kasib Berry':'Ghost', 'Haban Berry':'Dragon', 'Colbur Berry':'Dark', 'Babiri Berry':'Steel', 'Roseli Berry':'Fairy', 'Chilan Berry':'Normal'};
    var ABSORB = {'Volt Absorb':['Electric', 'heal'], 'Water Absorb':['Water', 'heal'], 'Dry Skin':['Water', 'heal'], 'Earth Eater':['Ground', 'heal'], 'Lightning Rod':['Electric', 'spa', 1], 'Storm Drain':['Water', 'spa', 1], 'Motor Drive':['Electric', 'spe', 1], 'Sap Sipper':['Grass', 'atk', 1], 'Well-Baked Body':['Fire', 'def', 2], 'Flash Fire':['Fire', 'ff']};
    var MOLD = {'Mold Breaker':1, 'Teravolt':1, 'Turboblaze':1};
    var NOFOE = {self:1, allies:1, allySide:1, allyTeam:1, adjacentAlly:1, adjacentAllyOrSelf:1, all:1, foeSide:1};
    var FX = {};
    'Helping Hand,Follow Me,Rage Powder,Taunt,Encore,Leech Seed,Yawn,Substitute,Belly Drum,Parting Shot,Skill Swap,Trick,Switcheroo,Haze,Perish Song,Recover,Heal Pulse,Life Dew,Moonlight,Morning Sun,Synthesis,Coaching,Clangorous Soul,Growth,Endure,Charge,Strength Sap,Pain Split,Topsy-Turvy,Chilly Reception,Memento,Shed Tail,Psych Up,Rest,Defog,Court Change,Baton Pass,Curse,Safeguard,Focus Energy,Dragon Cheer'.split(',').forEach(function(n){ FX[n] = 1; });
    var statCache = {};

    function sd(n){ return GEN.species.get(C.toID(n)); }
    function blankBo(){ return {atk:0, def:0, spa:0, spd:0, spe:0, accuracy:0, evasion:0}; }
    function stats(set, sp){
      var k = sp + '|' + set.na + '|' + JSON.stringify(set.ev);
      if(!statCache[k]){
        var p = new C.Pokemon(GEN, sp, {level:50, nature:set.na, evs:Object.assign({}, set.ev)});
        statCache[k] = {hp:p.maxHP(), spe:p.rawStats.spe, atk:p.rawStats.atk, wt:p.weightkg};
      }
      return statCache[k];
    }
    function mon(set, side, i){
      var mega = /-Mega/.test(set.sp), base = mega ? (sd(set.sp).baseSpecies || set.sp) : set.sp;
      return {side:side, i:i, set:set, sp:base, megaSp:mega ? set.sp : '', ab:mega ? (set.bab || zh.baseAbility(base)) : set.ab, it:set.it || '', max:stats(set, set.sp).hp, hp:stats(set, set.sp).hp,
        bo:blankBo(), st:'', sl:0, v:{}, hits:0, acted:0, stall:0, lock:''};
    }
    function init(teams, opt){
      opt = opt || {};
      var S = {mode:opt.mode || 'worst', turn:0, f:{we:opt.we || '', wt:opt.we ? 5 : 0, te:opt.te || '', tt:opt.te ? 5 : 0, tr:opt.tr || 0}, t:{}, log:[], order:[]};
      ['me', 'op'].forEach(function(k){
        S.t[k] = {mons:teams[k].map(function(s, i){ return mon(s, k, i); }), on:[], sc:{}, mega:false};
        S.t[k].on = [0, 1].map(function(i){ return S.t[k].mons[i] ? i : -1; });
        if(opt.tw && opt.tw[k]){ S.t[k].sc.tailwind = opt.tw[k]; }
      });
      enterAll(S, act(S));
      return S;
    }
    function clone(S){
      var o = {mode:S.mode, turn:S.turn, f:Object.assign({}, S.f), t:{}, log:[], order:[]};
      ['me', 'op'].forEach(function(k){
        var t = S.t[k];
        o.t[k] = {on:t.on.slice(), sc:Object.assign({}, t.sc), mega:t.mega, mons:t.mons.map(function(m){ var x = Object.assign({}, m); x.bo = Object.assign({}, m.bo); x.v = Object.assign({}, m.v); return x; })};
      });
      return o;
    }
    function foe(k){ return k === 'me' ? 'op' : 'me'; }
    function at(S, k, slot){ var t = S.t[k], i = t.on[slot]; return i >= 0 && t.mons[i] ? t.mons[i] : null; }
    function live(m){ return m && m.hp > 0 ? m : null; }
    function slotOf(S, m){ return S.t[m.side].on.indexOf(m.i); }
    function ally(S, m){ var s = slotOf(S, m); return s < 0 ? null : live(at(S, m.side, 1 - s)); }
    function act(S, k){ var o = []; (k ? [k] : ['me', 'op']).forEach(function(x){ [0, 1].forEach(function(s){ var m = live(at(S, x, s)); if(m){ o.push(m); } }); }); return o; }
    function foes(S, m){ return act(S, foe(m.side)); }
    function nm(m){ return (m.side === 'me' ? '我方' : '對手') + ZS(m.sp); }
    function say(S, k, t, x){ S.log.push(Object.assign({k:k, t:t}, x || {})); }
    function types(m){ return m.v.types || sd(m.sp).types; }
    function has(m, t){ return types(m).indexOf(t) >= 0; }
    function grounded(S, m){ return !(has(m, 'Flying') || m.ab === 'Levitate' || m.it === 'Air Balloon' || m.v.magnet); }
    function weather(S){ return act(S).some(function(m){ return m.ab === 'Cloud Nine' || m.ab === 'Air Lock'; }) ? '' : S.f.we; }
    function pc(m, n){ return Math.round(n * 1000 / m.max) / 10; }

    function speed(S, m){
      var b = m.bo.spe, v = stats(m.set, m.sp).spe, w = weather(S);
      v = b >= 0 ? Math.floor(v * (2 + b) / 2) : Math.floor(v * 2 / (2 - b));
      if(m.it === 'Choice Scarf'){ v = Math.floor(v * 1.5); }
      if((m.ab === 'Swift Swim' && w === 'Rain') || (m.ab === 'Chlorophyll' && w === 'Sun') || (m.ab === 'Sand Rush' && w === 'Sand') || (m.ab === 'Slush Rush' && w === 'Snow') || (m.ab === 'Surge Surfer' && S.f.te === 'Electric') || (m.ab === 'Unburden' && m.v.unburden)){ v *= 2; }
      if(m.ab === 'Slow Start' && m.v.slow > 0){ v = Math.floor(v / 2); }
      if(m.ab === 'Quick Feet' && m.st){ v = Math.floor(v * 1.5); }
      else if(m.st === 'par'){ v = Math.floor(v / 2); }
      if(S.t[m.side].sc.tailwind){ v *= 2; }
      return v;
    }
    function moveType(S, m, name){
      var t = MV[name].t, d = MV[name], w = weather(S);
      if(name === 'Weather Ball'){ return {Sun:'Fire', Rain:'Water', Sand:'Rock', Snow:'Ice'}[w] || 'Normal'; }
      if(name === 'Terrain Pulse' && grounded(S, m)){ return S.f.te ? {Electric:'Electric', Grassy:'Grass', Psychic:'Psychic', Misty:'Fairy'}[S.f.te] : t; }
      if(m.ab === 'Liquid Voice' && (d.f || []).indexOf('sound') >= 0){ return 'Water'; }
      if(t === 'Normal' && d.c !== 'X'){ var x = {'Pixilate':'Fairy', 'Aerilate':'Flying', 'Refrigerate':'Ice', 'Galvanize':'Electric', 'Dragonize':'Dragon'}[m.ab]; if(x){ return x; } }
      return t;
    }
    function prio(S, m, name){
      var d = MV[name], p = d.p || 0;
      if(name === 'Grassy Glide' && S.f.te === 'Grassy' && grounded(S, m)){ p += 1; }
      if(m.ab === 'Prankster' && d.c === 'X'){ p += 1; }
      if(m.ab === 'Gale Wings' && m.hp === m.max && moveType(S, m, name) === 'Flying'){ p += 1; }
      if(m.ab === 'Triage' && (d.dr || d.he || (d.f || []).indexOf('heal') >= 0)){ p += 3; }
      return p;
    }

    function useItem(S, m, why){
      say(S, 'item', nm(m) + '用掉' + ZI(m.it) + (why ? '（' + why + '）' : ''));
      m.it = ''; m.v.unburden = 1;
    }
    function heal(S, m, n, why){
      if(!live(m) || m.hp >= m.max){ return; }
      n = Math.min(m.max - m.hp, Math.max(1, Math.floor(n)));
      m.hp += n;
      say(S, 'heal', nm(m) + '回復 ' + pc(m, n) + '%（' + why + '），剩 ' + pc(m, m.hp) + '%');
    }
    function lose(S, m, n, why){
      if(!live(m)){ return; }
      if(m.ab === 'Magic Guard'){ return; }
      n = Math.min(m.hp, Math.max(1, Math.floor(n)));
      m.hp -= n;
      say(S, 'hurt', nm(m) + '扣 ' + pc(m, n) + '%（' + why + '），剩 ' + pc(m, m.hp) + '%');
      after(S, m);
    }
    function after(S, m){
      if(m.hp <= 0){
        if(!m.v.dead){ m.v.dead = 1; m.hp = 0; say(S, 'ko', nm(m) + '倒下'); }
        return;
      }
      if(m.it === 'Sitrus Berry' && m.hp * 2 <= m.max && !foes(S, m).some(function(x){ return x.ab === 'Unnerve'; })){ useItem(S, m, 'HP 剩一半以下'); heal(S, m, m.max / 4, '文柚果'); }
    }
    function boost(S, m, bo, src, why){
      if(!live(m)){ return; }
      var byFoe = src && src.side !== m.side, down = false, txt = [], hb = '';
      if(byFoe && m.v.sub && why !== 'pass'){ return; }
      Object.keys(bo).forEach(function(k){
        var n = bo[k];
        if(!n){ return; }
        if(m.ab === 'Contrary'){ n = -n; }
        if(m.ab === 'Simple'){ n *= 2; }
        if(n < 0 && byFoe){
          if(m.ab === 'Clear Body' || m.ab === 'White Smoke' || m.ab === 'Full Metal Body' || m.ab === 'Mirror Armor' || m.it === 'Clear Amulet' || (m.ab === 'Hyper Cutter' && k === 'atk') || (m.ab === 'Big Pecks' && k === 'def')){ hb = m.it === 'Clear Amulet' ? ZI(m.it) : ZA(m.ab); return; }
        }
        var b0 = m.bo[k]; m.bo[k] = Math.max(-6, Math.min(6, b0 + n));
        var r = m.bo[k] - b0;
        if(r){ txt.push(STAT[k] + (r > 0 ? '+' : '') + r); }
        if(r < 0 && byFoe){ down = true; }
      });
      if(hb){ say(S, 'info', nm(m) + '的' + hb + '擋下能力下降'); }
      if(txt.length){ say(S, 'boost', nm(m) + ' ' + txt.join('、') + (why && why !== 'pass' ? '（' + why + '）' : '')); }
      if(down){
        if(m.ab === 'Defiant'){ boost(S, m, {atk:2}, m, ZA('Defiant')); }
        if(m.ab === 'Competitive'){ boost(S, m, {spa:2}, m, ZA('Competitive')); }
      }
      if(m.it === 'White Herb' && Object.keys(m.bo).some(function(k){ return m.bo[k] < 0; })){
        Object.keys(m.bo).forEach(function(k){ if(m.bo[k] < 0){ m.bo[k] = 0; } });
        useItem(S, m, '下降的能力復原');
      }
    }
    function setStatus(S, m, st, src, why){
      if(!live(m) || m.st){ return false; }
      var t = types(m), g = grounded(S, m);
      if((st === 'brn' && has(m, 'Fire')) || (st === 'par' && has(m, 'Electric')) || (st === 'frz' && has(m, 'Ice')) || ((st === 'psn' || st === 'tox') && (t.indexOf('Poison') >= 0 || t.indexOf('Steel') >= 0) && !(src && src.ab === 'Corrosion'))
        || (g && S.f.te === 'Misty') || (g && S.f.te === 'Electric' && st === 'slp') || S.t[m.side].sc.safeguard
        || ({brn:['Water Veil', 'Thermal Exchange', 'Water Bubble'], par:['Limber'], slp:['Insomnia', 'Vital Spirit', 'Sweet Veil'], psn:['Immunity', 'Pastel Veil'], tox:['Immunity', 'Pastel Veil'], frz:['Magma Armor']}[st] || []).indexOf(m.ab) >= 0
        || m.ab === 'Purifying Salt' || m.ab === 'Comatose' || (m.ab === 'Leaf Guard' && weather(S) === 'Sun')){
        say(S, 'info', nm(m) + '不會' + STATUS[st]); return false;
      }
      m.st = st; m.sl = st === 'slp' ? 2 : 0; m.v.toxn = 0;
      say(S, 'status', nm(m) + STATUS[st] + (why ? '（' + why + '）' : ''));
      if(m.it === 'Lum Berry'){ useItem(S, m, '治好異常狀態'); m.st = ''; }
      return true;
    }
    function setWeather(S, w, m){
      if(S.f.we === w){ return; }
      S.f.we = w; S.f.wt = m && m.it === ROCK[w] ? 8 : 5;
      say(S, 'field', WEATHER[w] + '開始（' + S.f.wt + ' 回合）');
    }
    function setTerrain(S, t, m){
      if(S.f.te === t){ return; }
      S.f.te = t; S.f.tt = m && m.it === 'Terrain Extender' ? 8 : 5;
      say(S, 'field', TERRAIN[t] + '開始（' + S.f.tt + ' 回合）');
      seeds(S);
    }
    function seeds(S){
      var x = SEED[S.f.te];
      if(!x){ return; }
      act(S).forEach(function(m){ if(m.it === x[0]){ useItem(S, m); var b = {}; b[x[1]] = 1; boost(S, m, b, m, ZI(x[0])); } });
    }
    function entryAbility(S, m){
      if(!live(m)){ return; }
      if(ABW[m.ab]){ setWeather(S, ABW[m.ab], m); }
      if(ABT[m.ab]){ setTerrain(S, ABT[m.ab], m); }
      if(m.ab === 'Orichalcum Pulse'){ setWeather(S, 'Sun', m); }
      if(m.ab === 'Hadron Engine'){ setTerrain(S, 'Electric', m); }
      if(m.ab === 'Intimidate'){
        foes(S, m).forEach(function(x){
          if(x.v.sub){ return; }
          if(['Inner Focus', 'Oblivious', 'Own Tempo', 'Scrappy'].indexOf(x.ab) >= 0){ say(S, 'info', nm(x) + '的' + ZA(x.ab) + '不怕威嚇'); return; }
          if(x.ab === 'Guard Dog'){ boost(S, x, {atk:1}, x, ZA(x.ab)); return; }
          boost(S, x, {atk:-1}, m, nm(m) + '的威嚇');
          if(x.ab === 'Rattled'){ boost(S, x, {spe:1}, x, ZA(x.ab)); }
        });
      }
      if(m.ab === 'Download'){
        var d = 0, sp = 0;
        foes(S, m).forEach(function(x){ var p = poke(S, x); d += p.rawStats.def; sp += p.rawStats.spd; });
        boost(S, m, d < sp ? {atk:1} : {spa:1}, m, ZA(m.ab));
      }
      if(m.ab === 'Slow Start'){ m.v.slow = 5; say(S, 'info', nm(m) + '慢啟動：攻擊、速度減半 5 回合'); }
      if(m.ab === 'Hospitality' && ally(S, m)){ heal(S, ally(S, m), ally(S, m).max / 4, ZA(m.ab)); }
      if(m.ab === 'Intrepid Sword'){ boost(S, m, {atk:1}, m, ZA(m.ab)); }
      if(m.ab === 'Dauntless Shield'){ boost(S, m, {def:1}, m, ZA(m.ab)); }
      if(m.ab === 'Wind Rider' && S.t[m.side].sc.tailwind){ boost(S, m, {atk:1}, m, ZA(m.ab)); }
      seeds(S);
      act(S, m.side).forEach(function(x){
        var a = ally(S, x);
        if(x.ab === 'Commander' && !x.v.cmd && a && a.sp === 'Dondozo'){
          x.v.cmd = 1; say(S, 'info', nm(x) + '躲進' + ZS(a.sp) + '嘴裡（發號施令）：打不到、也不能出招');
          boost(S, a, {atk:2, def:2, spa:2, spd:2, spe:2}, a, ZA('Commander'));
        }
      });
    }
    function enterAll(S, list){
      list.slice().sort(function(a, b){ return speed(S, b) - speed(S, a); }).forEach(function(m){ entryAbility(S, m); });
    }
    function leave(S, m){
      if(m.ab === 'Regenerator' && live(m)){ m.hp = Math.min(m.max, m.hp + Math.floor(m.max / 3)); }
      if(m.ab === 'Natural Cure'){ m.st = ''; }
      m.bo = blankBo(); m.v = {}; m.hits = 0; m.acted = 0; m.stall = 0; m.lock = '';
      m.ab = /-Mega/.test(m.sp) ? sd(m.sp).abilities[0] : (m.megaSp ? (m.set.bab || zh.baseAbility(m.sp)) : m.set.ab);
    }
    function bench(S, k){ var t = S.t[k]; return t.mons.filter(function(m){ return live(m) && t.on.indexOf(m.i) < 0; }); }
    function swap(S, k, slot, to, quiet){
      var t = S.t[k], old = at(S, k, slot), nw = t.mons[to];
      if(!live(nw) || t.on.indexOf(to) >= 0){ return null; }
      var pass = old && old.v.pass;
      if(old){
        if(live(old)){ leave(S, old); }
        else{ var dd = old.v.dead; old.v = {dead:dd}; }
      }
      t.on[slot] = to;
      nw.v = {}; nw.bo = blankBo(); nw.hits = 0; nw.acted = 0; nw.stall = 0; nw.lock = ''; nw.v.justIn = 1;
      if(pass){ nw.bo = pass; }
      if(!quiet){ say(S, 'switch', (old && live(old) ? nm(old) + '換成' : '補上') + nm(nw), {who:k}); }
      return nw;
    }

    function poke(S, m){
      var o = {level:50, nature:m.set.na, ability:m.ab || undefined, item:m.it || undefined, evs:Object.assign({}, m.set.ev), boosts:{atk:m.bo.atk, def:m.bo.def, spa:m.bo.spa, spd:m.bo.spd, spe:m.bo.spe}, status:m.st || ''};
      if((m.ab === 'Slow Start' && m.v.slow > 0) || (m.ab === 'Flash Fire' && m.v.ff)){ o.abilityOn = true; }
      if(m.ab === 'Supreme Overlord'){ o.alliesFainted = Math.min(5, S.t[m.side].mons.filter(function(x){ return x.hp <= 0; }).length); }
      var p = new C.Pokemon(GEN, m.sp, o);
      p.originalCurHP = Math.max(1, m.hp);
      if(m.v.types){ p.types = m.v.types; }
      return p;
    }
    function lockTarget(x){ try{ Object.defineProperty(x, 'target', {get:function(){ return 'normal'; }, set:function(){}, configurable:true}); }catch(e){} }
    function field(S, a, d){
      var ds = S.t[d.side].sc, as = S.t[a.side].sc, on = act(S), al = ally(S, a), dl = ally(S, d);
      return new C.Field({gameType:'Doubles', weather:weather(S) || undefined, terrain:S.f.te || undefined,
        isFairyAura:on.some(function(m){ return m.ab === 'Fairy Aura'; }), isDarkAura:on.some(function(m){ return m.ab === 'Dark Aura'; }), isGravity:false,
        attackerSide:new C.Side({isHelpingHand:!!a.v.hh, isTailwind:!!as.tailwind, isBattery:!!(al && al.ab === 'Battery'), isPowerSpot:!!(al && al.ab === 'Power Spot')}),
        defenderSide:new C.Side({isReflect:!!ds.reflect, isLightScreen:!!ds.lightscreen, isAuroraVeil:!!ds.auroraveil, isTailwind:!!ds.tailwind, isFriendGuard:!!(dl && dl.ab === 'Friend Guard')})});
    }
    function hitsOf(S, a, d, name){
      var h = MV[name].mh;
      if(!Array.isArray(h)){ return h || 1; }
      if(a.ab === 'Skill Link'){ return h[1]; }
      var hi = d.side === 'me' ? S.mode === 'worst' : S.mode === 'best';
      if(S.mode === 'avg'){ return h[1] === 5 ? 3 : h[1]; }
      return hi ? h[1] : (a.it === 'Loaded Dice' ? 4 : h[0]);
    }
    /* 傷害：回傳 {lo, hi, dmg, hits, type}；不改場面 */
    function damage(S, a, d, name, ctx){
      ctx = ctx || {};
      var pa = poke(S, a), pd = poke(S, d), f = field(S, a, d), md = MV[name], hits = hitsOf(S, a, d, name), type = moveType(S, a, name);
      var one = function(bp, h){
        var o = {};
        if(h > 1 || md.mh){ o.hits = h; }
        if(bp){ o.overrides = {basePower:bp}; }
        var mv = new C.Move(GEN, name, o);
        if(ctx.single){
          var orig = mv.clone, wrapped = function(){ var x = orig.call(this); lockTarget(x); x.clone = wrapped; return x; };
          lockTarget(mv); mv.clone = wrapped;
        }
        if(ctx.charged && type === 'Electric'){ mv.bp *= 2; }
        var r = C.calculate(GEN, pa, pd, mv, f), dm = r.damage, rg = r.range(), mid;
        if(typeof dm === 'number'){ mid = dm; }
        else if(Array.isArray(dm[0])){ mid = dm.reduce(function(s, x){ return s + x[8]; }, 0); }
        else{ mid = dm.length === 16 ? dm[8] : Math.round((rg[0] + rg[1]) / 2); }
        return [rg[0], mid, rg[1]];
      };
      var r;
      if(name === 'Beat Up'){
        r = [0, 0, 0]; hits = 0;
        S.t[a.side].mons.forEach(function(m){ if(m === a || (live(m) && !m.st)){ var x = one(5 + Math.floor(sd(m.sp).baseStats.atk / 10), 1); hits++; r = r.map(function(v, i){ return v + x[i]; }); } });
      }else{
        var bp = 0;
        if(name === 'Rage Fist'){ bp = Math.min(350, 50 + 50 * a.hits); }
        if(name === 'Last Respects'){ bp = Math.min(300, 50 + 50 * S.t[a.side].mons.filter(function(x){ return x.hp <= 0; }).length); }
        if(name === 'Round' && ctx.round){ bp = 120; }
        if(name === 'Stomping Tantrum' && a.v.failed){ bp = 150; }
        if(name === 'Payback' && ctx.last){ bp = 100; }
        if((name === 'Avalanche' || name === 'Revenge') && a.v.hitBy && a.v.hitBy[d.side + d.i]){ bp = 120; }
        if(name === 'Acrobatics' && !a.it){ bp = 110; }
        r = one(bp, hits);
      }
      var want = d.side === 'me' ? (S.mode === 'worst' ? 2 : S.mode === 'best' ? 0 : 1) : (S.mode === 'worst' ? 0 : S.mode === 'best' ? 2 : 1);
      return {lo:r[0], hi:r[2], dmg:r[want], hits:hits, type:type};
    }
    function effOf(type, d, name){
      var T = GEN.types.get(C.toID(type));
      return types(d).reduce(function(m, t){ return m * (name === 'Freeze-Dry' && t === 'Water' ? 2 : T.effectiveness[t]); }, 1);
    }

    function targetsOf(S, m, name, tg){
      var g = MV[name].g, fs = foes(S, m).filter(function(x){ return !x.v.cmd; }), al = ally(S, m);
      if(name === 'Expanding Force' && S.f.te === 'Psychic' && grounded(S, m)){ g = 'allAdjacentFoes'; }
      if(g === 'allAdjacentFoes' || g === 'foeSide'){ return fs; }
      if(g === 'allAdjacent'){ return fs.concat(al ? [al] : []); }
      if(g === 'self'){ return [m]; }
      if(g === 'allies' || g === 'allyTeam' || g === 'allySide'){ return [m].concat(al ? [al] : []); }
      if(g === 'adjacentAlly'){ return al ? [al] : []; }
      if(g === 'adjacentAllyOrSelf'){ return [tg === 'a' && al ? al : m]; }
      if(g === 'all'){ return act(S); }
      if(tg === 'a'){ return al ? [al] : []; }
      var s = tg === 'f1' ? 1 : 0, x = live(at(S, foe(m.side), s));
      if(x && x.v.cmd){ x = null; }
      return x ? [x] : fs.slice(0, 1);
    }

    function hitEffects(S, m, d, name, r, dealt){
      var md = MV[name], contact = (md.f || []).indexOf('contact') >= 0 && m.ab !== 'Long Reach' && m.it !== 'Protective Pads' && !(m.it === 'Punching Glove' && (md.f || []).indexOf('punch') >= 0);
      var i, n = r.hits, phys = md.c === 'P', alive = live(d);
      if(alive){
        d.hits += n;
        d.v.hitBy = Object.assign({}, d.v.hitBy); d.v.hitBy[m.side + m.i] = 1;
        for(i = 0; i < n; i++){
          if(d.ab === 'Weak Armor' && phys){ boost(S, d, {def:-1, spe:2}, d, ZA(d.ab)); }
          if(d.ab === 'Stamina'){ boost(S, d, {def:1}, d, ZA(d.ab)); }
          if(d.ab === 'Justified' && r.type === 'Dark'){ boost(S, d, {atk:1}, d, ZA(d.ab)); }
          if(d.ab === 'Water Compaction' && r.type === 'Water'){ boost(S, d, {def:2}, d, ZA(d.ab)); }
          if(d.ab === 'Rattled' && ['Dark', 'Bug', 'Ghost'].indexOf(r.type) >= 0){ boost(S, d, {spe:1}, d, ZA(d.ab)); }
          if(d.ab === 'Steam Engine' && (r.type === 'Fire' || r.type === 'Water')){ boost(S, d, {spe:6}, d, ZA(d.ab)); }
          if(d.ab === 'Thermal Exchange' && r.type === 'Fire'){ boost(S, d, {atk:1}, d, ZA(d.ab)); }
        }
        if(d.ab === 'Berserk' && d.hp * 2 <= d.max && (d.hp + dealt) * 2 > d.max){ boost(S, d, {spa:1}, d, ZA(d.ab)); }
        if(d.ab === 'Sand Spit'){ setWeather(S, 'Sand', d); }
        if(d.it === 'Weakness Policy' && effOf(r.type, d, name) > 1){ useItem(S, d); boost(S, d, {atk:2, spa:2}, d, ZI('Weakness Policy')); }
        if(d.it === 'Air Balloon'){ useItem(S, d, '被打破'); }
        if(d.ab === 'Color Change' && !has(d, r.type)){ d.v.types = [r.type]; say(S, 'info', nm(d) + '變成' + r.type + '屬性'); }
      }
      if(d.ab === 'Cotton Down'){ act(S).forEach(function(x){ if(x !== d){ boost(S, x, {spe:-1}, d, ZA(d.ab)); } }); }
      if(contact && live(m)){
        for(i = 0; i < n; i++){
          if(d.ab === 'Rough Skin' || d.ab === 'Iron Barbs'){ lose(S, m, m.max / 8, ZA(d.ab)); }
          if(d.it === 'Rocky Helmet'){ lose(S, m, m.max / 6, ZI(d.it)); }
          if(d.ab === 'Gooey' || d.ab === 'Tangling Hair'){ boost(S, m, {spe:-1}, d, ZA(d.ab)); }
        }
      }
    }
    function volatile(S, m, d, vs, name){
      if(!live(d)){ return; }
      if(vs === 'flinch'){
        if(d.ab === 'Inner Focus'){ say(S, 'info', nm(d) + '的精神力不會畏縮'); return; }
        d.v.flinch = 1; if(d.v.moved !== S.turn){ say(S, 'status', nm(d) + '畏縮'); }
      }else if(vs === 'partiallytrapped'){ if(!d.v.trap){ d.v.trap = 4; say(S, 'status', nm(d) + '被困住，每回合扣 1/8'); } }
      else if(vs === 'saltcure'){ d.v.salt = 1; say(S, 'status', nm(d) + '鹽醃，每回合扣血'); }
      else if(vs === 'confusion'){ say(S, 'warn', nm(d) + '混亂（自己打自己的機率沒算）'); }
      else{ say(S, 'warn', ZM(name) + '的附加效果沒算'); }
    }
    function secondary(S, m, d, name){
      var md = MV[name];
      if(m.ab === 'Sheer Force' && md.se){ return; }
      (md.se || []).forEach(function(e){
        if(e.ch && e.ch < 100){ say(S, 'note', '附加效果 ' + e.ch + '% 沒算進結果'); return; }
        if(e.sb){ boost(S, m, e.sb, m, ZM(name)); }
        if(!live(d) || d.v.sub || d.ab === 'Shield Dust' || d.it === 'Covert Cloak'){ return; }
        if(e.bo){ boost(S, d, e.bo, m, ZM(name)); }
        if(e.st){ setStatus(S, d, e.st, m, ZM(name)); }
        if(e.vs){ volatile(S, m, d, e.vs, name); }
      });
      if(md.vs && live(d) && !d.v.sub){ volatile(S, m, d, md.vs, name); }
    }

    function blockCheck(S, m, d, name, pr){
      var md = MV[name], fl = md.f || [], status = md.c === 'X', isFoe = d.side !== m.side, mold = MOLD[m.ab] || md.ia;
      if(d.v.guard && fl.indexOf('protect') >= 0 && !md.br){
        var touch = fl.indexOf('contact') >= 0;
        if(touch && m.ab === 'Unseen Fist'){ return ''; }
        if(touch && !status && live(m)){
          if(d.v.guard === "King's Shield"){ boost(S, m, {atk:-1}, d, ZM("King's Shield")); }
          if(d.v.guard === 'Spiky Shield'){ lose(S, m, m.max / 8, ZM('Spiky Shield')); }
          if(d.v.guard === 'Baneful Bunker'){ setStatus(S, m, 'psn', d, ZM('Baneful Bunker')); }
        }
        return ZM(d.v.guard) + '擋下';
      }
      var sc = S.t[d.side].sc, spread = md.g === 'allAdjacentFoes' || md.g === 'allAdjacent' || (name === 'Expanding Force' && S.f.te === 'Psychic' && grounded(S, m));
      if(isFoe && sc.wideguard && spread && !md.br){ return ZM('Wide Guard') + '擋下'; }
      if(isFoe && pr > 0 && fl.indexOf('protect') >= 0 && sc.quickguard && !md.br){ return ZM('Quick Guard') + '擋下'; }
      if(isFoe && pr > 0 && !NOFOE[md.g]){
        if(S.f.te === 'Psychic' && grounded(S, d)){ return '精神場地擋掉先制招'; }
        var g = [d, ally(S, d)].filter(function(x){ return x && ['Armor Tail', 'Queenly Majesty', 'Dazzling'].indexOf(x.ab) >= 0; })[0];
        if(g && !mold){ return nm(g) + '的' + ZA(g.ab) + '擋掉先制招'; }
      }
      if(status && isFoe && m.ab === 'Prankster' && has(d, 'Dark')){ return '惡系不吃惡作劇之心的變化招'; }
      if(status && isFoe && d.ab === 'Good as Gold' && !mold){ return ZA(d.ab) + '擋下變化招'; }
      if(fl.indexOf('powder') >= 0 && d !== m && (has(d, 'Grass') || d.ab === 'Overcoat' || d.it === 'Safety Goggles')){ return '粉末類招式無效'; }
      if(!mold && fl.indexOf('sound') >= 0 && d.ab === 'Soundproof' && d !== m){ return ZA(d.ab) + '擋下'; }
      if(!mold && fl.indexOf('bullet') >= 0 && d.ab === 'Bulletproof'){ return ZA(d.ab) + '擋下'; }
      if(!mold && fl.indexOf('wind') >= 0 && d.ab === 'Wind Rider' && !status){ boost(S, d, {atk:1}, d, ZA(d.ab)); return ZA(d.ab) + '擋下'; }
      if(!isFoe && d !== m && !status && d.ab === 'Telepathy'){ return ZA(d.ab) + '躲開'; }
      return '';
    }
    function absorb(S, m, d, name){
      var x = ABSORB[d.ab];
      if(!x || d === m || MOLD[m.ab] || MV[name].ia || NOFOE[MV[name].g] || moveType(S, m, name) !== x[0]){ return false; }
      say(S, 'info', nm(d) + '的' + ZA(d.ab) + '吸收' + ZM(name));
      if(x[1] === 'heal'){ heal(S, d, d.max / 4, ZA(d.ab)); }
      else if(x[1] === 'ff'){ d.v.ff = 1; }
      else{ var b = {}; b[x[1]] = x[2]; boost(S, d, b, d, ZA(d.ab)); }
      return true;
    }

    function statusMove(S, m, d, name, tg){
      var md = MV[name], done = false, w = weather(S), al = ally(S, m), sc = S.t[m.side].sc, b, x;
      if(name === 'Tailwind'){ if(sc.tailwind){ return fail(S, m, '順風還在'); } sc.tailwind = 4; say(S, 'field', (m.side === 'me' ? '我方' : '對手') + '順風（4 回合）'); act(S, m.side).forEach(function(q){ if(q.ab === 'Wind Rider'){ boost(S, q, {atk:1}, q, ZA(q.ab)); } }); return true; }
      if(md.sc && ['reflect', 'lightscreen', 'auroraveil', 'safeguard'].indexOf(md.sc) >= 0){
        if(md.sc === 'auroraveil' && w !== 'Snow'){ return fail(S, m, '沒下雪'); }
        if(sc[md.sc]){ return fail(S, m, '已經開了'); }
        sc[md.sc] = m.it === 'Light Clay' && md.sc !== 'safeguard' ? 8 : 5; say(S, 'field', (m.side === 'me' ? '我方' : '對手') + ZM(name) + '（' + sc[md.sc] + ' 回合）'); return true;
      }
      if(name === 'Wide Guard' || name === 'Quick Guard'){ sc[C.toID(name)] = 1; say(S, 'info', (m.side === 'me' ? '我方' : '對手') + '受' + ZM(name) + '保護'); return true; }
      if(md.pw === 'trickroom'){ S.f.tr = S.f.tr ? 0 : 5; say(S, 'field', S.f.tr ? '戲法空間開始（5 回合）' : '戲法空間結束'); return true; }
      if(md.we){ x = WX[C.toID(md.we)]; if(x){ setWeather(S, x, m); done = true; } }
      if(md.te){ x = TX[C.toID(md.te)]; if(x){ setTerrain(S, x, m); done = true; } }
      if(GUARD[name] || name === 'Endure'){
        if(m.stall){ m.stall = 0; return fail(S, m, '連續守住只有 1/3 機率，當成失敗'); }
        m.v.nstall = 1;
        if(name === 'Endure'){ m.v.endure = 1; }else{ m.v.guard = name; }
        say(S, 'info', nm(m) + (name === 'Endure' ? '挺住' : '守住自己')); return true;
      }
      if(name === 'Helping Hand'){ if(!al || al.v.moved === S.turn){ return fail(S, m, '隊友沒辦法被幫助'); } al.v.hh = 1; say(S, 'info', nm(al) + '這回合傷害 1.5 倍'); return true; }
      if(name === 'Follow Me' || name === 'Rage Powder'){ m.v.follow = name; say(S, 'info', nm(m) + '引開攻擊'); return true; }
      if(name === 'Taunt'){ if(d.ab === 'Oblivious' || d.ab === 'Aroma Veil'){ return fail(S, m, ZA(d.ab)); } if(d.it === 'Mental Herb'){ useItem(S, d, '解除挑釁'); return true; } d.v.taunt = 3; say(S, 'status', nm(d) + '被挑釁，3 回合不能用變化招'); return true; }
      if(name === 'Encore'){ if(!d.v.last){ return fail(S, m, '目標還沒出過招'); } if(d.it === 'Mental Herb'){ useItem(S, d, '解除再來一次'); return true; } d.v.encore = 3; d.v.encm = d.v.last; say(S, 'status', nm(d) + '3 回合只能用' + ZM(d.v.last)); return true; }
      if(name === 'Leech Seed'){ if(has(d, 'Grass')){ return fail(S, m, '草系免疫'); } d.v.seed = m.side; say(S, 'status', nm(d) + '被寄生種子'); return true; }
      if(name === 'Yawn'){ if(d.st || d.v.yawn){ return fail(S, m, ''); } d.v.yawn = 2; say(S, 'status', nm(d) + '下回合結束會睡著'); return true; }
      if(name === 'Substitute'){ x = Math.floor(m.max / 4); if(m.v.sub || m.hp <= x){ return fail(S, m, ''); } lose(S, m, x, ZM(name)); m.v.sub = x; return true; }
      if(name === 'Belly Drum'){ if(m.hp * 2 <= m.max){ return fail(S, m, 'HP 不夠'); } lose(S, m, m.max / 2, ZM(name)); boost(S, m, {atk:12}, m, ZM(name)); return true; }
      if(name === 'Clangorous Soul'){ if(m.hp * 3 <= m.max){ return fail(S, m, 'HP 不夠'); } lose(S, m, m.max / 3, ZM(name)); boost(S, m, {atk:1, def:1, spa:1, spd:1, spe:1}, m, ZM(name)); return true; }
      if(name === 'Growth'){ b = w === 'Sun' ? 2 : 1; boost(S, m, {atk:b, spa:b}, m, ZM(name)); return true; }
      if(name === 'Curse'){ if(has(m, 'Ghost')){ lose(S, m, m.max / 2, ZM(name)); d.v.curse = 1; say(S, 'status', nm(d) + '被詛咒，每回合扣 1/4'); }else{ boost(S, m, {atk:1, def:1, spe:-1}, m, ZM(name)); } return true; }
      if(name === 'Parting Shot'){ boost(S, d, {atk:-1, spa:-1}, m, ZM(name)); m.v.out = 1; return true; }
      if(name === 'Memento'){ boost(S, d, {atk:-2, spa:-2}, m, ZM(name)); lose(S, m, m.hp, ZM(name)); return true; }
      if(name === 'Chilly Reception'){ setWeather(S, 'Snow', m); m.v.out = 1; return true; }
      if(name === 'Shed Tail' || name === 'Baton Pass'){ m.v.out = 1; if(name === 'Baton Pass'){ m.v.pass = Object.assign({}, m.bo); }else{ lose(S, m, m.max / 2, ZM(name)); m.v.tail = Math.floor(m.max / 4); } return true; }
      if(name === 'Skill Swap'){ x = m.ab; m.ab = d.ab; d.ab = x; say(S, 'info', nm(m) + '變成' + ZA(m.ab) + '，' + nm(d) + '變成' + ZA(d.ab)); [m, d].forEach(function(q){ if(q.ab !== 'Slow Start'){ delete q.v.slow; } }); entryAbility(S, m); entryAbility(S, d); return true; }
      if(name === 'Trick' || name === 'Switcheroo'){ if(d.ab === 'Sticky Hold' || /ite( [XYZ])?$|inite$/.test(d.it) && d.megaSp){ return fail(S, m, '道具換不走'); } x = m.it; m.it = d.it; d.it = x; m.lock = ''; d.lock = ''; say(S, 'item', nm(m) + '拿到' + (m.it ? ZI(m.it) : '空手') + '，' + nm(d) + '拿到' + (d.it ? ZI(d.it) : '空手')); return true; }
      if(name === 'Haze'){ act(S).forEach(function(q){ q.bo = blankBo(); }); say(S, 'info', '全場能力變化歸零'); return true; }
      if(name === 'Topsy-Turvy'){ Object.keys(d.bo).forEach(function(k){ d.bo[k] = -d.bo[k]; }); say(S, 'info', nm(d) + '能力變化顛倒'); return true; }
      if(name === 'Psych Up'){ m.bo = Object.assign({}, d.bo); say(S, 'info', nm(m) + '複製' + nm(d) + '的能力變化'); return true; }
      if(name === 'Perish Song'){ act(S).forEach(function(q){ if(!q.v.perish && q.ab !== 'Soundproof'){ q.v.perish = 4; } }); say(S, 'status', '場上全部 3 回合後倒下（換下場解除）'); return true; }
      if(name === 'Defog'){ boost(S, d, {evasion:-1}, m, ZM(name)); ['reflect', 'lightscreen', 'auroraveil', 'safeguard'].forEach(function(k){ delete S.t[d.side].sc[k]; }); S.f.te = ''; return true; }
      if(name === 'Court Change'){ x = S.t.me.sc; S.t.me.sc = S.t.op.sc; S.t.op.sc = x; say(S, 'field', '雙方場地效果互換'); return true; }
      if(name === 'Strength Sap'){ x = stats(d.set, d.sp).atk; b = d.bo.atk; x = b >= 0 ? x * (2 + b) / 2 : x * 2 / (2 - b); boost(S, d, {atk:-1}, m, ZM(name)); heal(S, m, x, ZM(name)); return true; }
      if(name === 'Pain Split'){ x = Math.floor((m.hp + d.hp) / 2); m.hp = Math.min(m.max, x); d.hp = Math.min(d.max, x); say(S, 'info', '兩隻 HP 平分，各 ' + x); return true; }
      if(name === 'Rest'){ if(m.hp === m.max){ return fail(S, m, '滿血'); } m.st = 'slp'; m.sl = 3; heal(S, m, m.max, ZM(name)); return true; }
      if(name === 'Charge'){ m.v.charged = 1; boost(S, m, {spd:1}, m, ZM(name)); return true; }
      if(name === 'Focus Energy' || name === 'Dragon Cheer'){ say(S, 'warn', '擊中要害率提高（沒算進傷害）'); return true; }
      if(name === 'Moonlight' || name === 'Morning Sun' || name === 'Synthesis'){ heal(S, m, m.max * (w === 'Sun' ? 2 / 3 : w ? 1 / 4 : 1 / 2), ZM(name)); return true; }
      if(name === 'Heal Pulse'){ heal(S, d, d.max / 2, ZM(name)); return true; }
      if(md.he){ heal(S, d, d.max * md.he[0] / md.he[1], ZM(name)); done = true; }
      if(md.st){
        if(name === 'Thunder Wave' && has(d, 'Ground')){ return fail(S, m, '地面系免疫'); }
        setStatus(S, d, md.st, m, ZM(name)); done = true;
      }
      if(md.bo){ boost(S, d, md.bo, m, ZM(name)); done = true; }
      if(md.sb){ boost(S, m, md.sb, m, ZM(name)); done = true; }
      if(name === 'Coaching' && !md.bo){ boost(S, d, {atk:1, def:1}, m, ZM(name)); done = true; }
      if(md.vs === 'confusion'){ volatile(S, m, d, md.vs, name); done = true; }
      if(!done){ say(S, 'warn', ZM(name) + '的效果還沒支援，當成沒有效果'); }
      return done;
    }
    function fail(S, m, why){ m.v.failNow = 1; say(S, 'info', '失敗' + (why ? '（' + why + '）' : '')); return false; }

    function runMove(S, m, a, ctx){
      var name = a.m, md = MV[name], tg = a.t;
      m.v.moved = S.turn;
      if(m.v.recharge){ delete m.v.recharge; say(S, 'move', nm(m) + '休息，不能動'); return; }
      if(m.v.cmd){ return; }
      if(m.st === 'slp'){ m.sl--; if(m.sl > 0){ say(S, 'move', nm(m) + '睡著，不能動'); return; } m.st = ''; say(S, 'info', nm(m) + '醒來'); }
      if(m.st === 'frz'){ say(S, 'move', nm(m) + '冰凍，不能動'); return; }
      if(m.v.flinch){ m.acted++; m.stall = 0; say(S, 'move', nm(m) + '畏縮，不能動'); if(m.ab === 'Steadfast'){ boost(S, m, {spe:1}, m, ZA(m.ab)); } return; }
      if(m.v.encore && m.v.encm && m.v.encm !== name){ name = m.v.encm; md = MV[name]; say(S, 'info', nm(m) + '被再來一次綁住，改用' + ZM(name)); }
      if(m.lock && m.lock !== name && /^Choice/.test(m.it)){ name = m.lock; md = MV[name]; say(S, 'warn', nm(m) + '被' + ZI(m.it) + '鎖住，改用' + ZM(name)); }
      m.acted++;
      if(/^Choice/.test(m.it)){ m.lock = name; }
      var pr = prio(S, m, name), status = md.c === 'X';
      say(S, 'move', nm(m) + '用' + ZM(name), {who:m.side});
      m.v.last = name;
      if(!GUARD[name] && name !== 'Endure'){ m.stall = 0; }
      if(m.v.taunt && status){ return fail(S, m, '被挑釁'); }
      if(m.it === 'Assault Vest' && status){ return fail(S, m, '突擊背心不能用變化招'); }
      if((name === 'Fake Out' || name === 'First Impression') && m.acted > 1){ return fail(S, m, '只有剛上場能用'); }
      if((md.f || []).indexOf('charge') >= 0 && !ctx.release && !(weather(S) === 'Sun' && (name === 'Solar Beam' || name === 'Solar Blade')) && !(weather(S) === 'Rain' && name === 'Electro Shot')){
        if(m.it === 'Power Herb'){ useItem(S, m); }
        else{ if(name === 'Meteor Beam' || name === 'Electro Shot'){ boost(S, m, {spa:1}, m, ZM(name)); } m.v.charging = {m:name, t:tg}; say(S, 'info', '集氣，下回合才打出去'); return; }
      }
      var list = targetsOf(S, m, name, tg);
      if(!list.length && MV[name].g !== 'all'){ return fail(S, m, '沒有目標'); }
      if(list.length === 1 && list[0].side !== m.side && !NOFOE[md.g] && md.g !== 'allAdjacentFoes'){
        var rd = foes(S, m).filter(function(x){ return x.v.follow && !(x.v.follow === 'Rage Powder' && (has(m, 'Grass') || m.ab === 'Overcoat' || m.it === 'Safety Goggles')); })[0];
        var ty = moveType(S, m, name), rods = act(S).filter(function(x){ return x !== m && ((x.ab === 'Lightning Rod' && ty === 'Electric') || (x.ab === 'Storm Drain' && ty === 'Water')); });
        if(m.ab !== 'Stalwart' && m.ab !== 'Propeller Tail'){
          if(rd && rd !== list[0]){ say(S, 'info', '被' + nm(rd) + '引過去'); list = [rd]; }
          else if(!rd && rods.length && rods.indexOf(list[0]) < 0 && !status){ say(S, 'info', '被' + nm(rods[0]) + '的' + ZA(rods[0].ab) + '引過去'); list = [rods[0]]; }
        }
      }
      if(md.a && md.a < 100 && m.ab !== 'No Guard' && !(['Thunder', 'Hurricane'].indexOf(name) >= 0 && weather(S) === 'Rain') && !(name === 'Blizzard' && weather(S) === 'Snow')){ say(S, 'note', '命中 ' + md.a + '%（當成打中）'); }

      if(status){
        if(md.g === 'self' || md.g === 'allySide' || md.g === 'all' || md.g === 'foeSide'){ statusMove(S, m, md.g === 'foeSide' ? null : m, name, tg); }
        else{
          list.forEach(function(d){
            if(!live(d)){ return; }
            var bl = blockCheck(S, m, d, name, pr);
            if(bl){ say(S, 'block', nm(d) + '：' + bl); return; }
            if(d.side !== m.side && d.ab === 'Magic Bounce' && (md.f || []).indexOf('reflectable') >= 0){ say(S, 'info', nm(d) + '的' + ZA(d.ab) + '彈回來'); statusMove(S, d, m, name, tg); return; }
            if(d !== m && d.v.sub && d.side !== m.side && (md.f || []).indexOf('bypasssub') < 0){ say(S, 'block', nm(d) + '的替身擋下'); return; }
            if(d !== m && absorb(S, m, d, name)){ return; }
            statusMove(S, m, d, name, tg);
          });
        }
      }else{
        if(name === 'Sucker Punch' || name === 'Thunderclap'){
          var d0 = list[0], q = ctx.queue.filter(function(z){ return z.m === d0; })[0];
          if(!q || MV[q.a.m].c === 'X'){ return fail(S, m, '目標沒有要攻擊'); }
        }
        if(m.ab === 'Protean' || m.ab === 'Libero'){ var pt = moveType(S, m, name); if(!m.v.protean && !(types(m).length === 1 && has(m, pt))){ m.v.types = [pt]; m.v.protean = 1; say(S, 'info', nm(m) + '的' + ZA(m.ab) + '換屬性'); } }
        var single = list.length < 2, hitAny = false, total = 0;
        var c2 = {single:single, round:name === 'Round' && ctx.sung, charged:m.v.charged, last:!ctx.queue.length};
        if(md.sd && act(S).some(function(x){ return x.ab === 'Damp'; })){ return fail(S, m, ZA('Damp')); }
        list.forEach(function(d){
          if(!live(d) || !live(m) && !md.sd){ return; }
          var bl = blockCheck(S, m, d, name, pr);
          if(bl){ say(S, 'block', nm(d) + '：' + bl); return; }
          if(absorb(S, m, d, name)){ return; }
          if(md.br && d.v.guard){ d.v.guard = ''; say(S, 'info', nm(d) + '的守住被破'); }
          var r;
          try{ r = damage(S, m, d, name, c2); }
          catch(ex){ say(S, 'warn', '傷害算不出來：' + (ex && ex.message || ex)); return; }
          if(!r.hi){ say(S, 'block', '對' + nm(d) + '沒有效果'); return; }
          hitAny = true;
          var dmg = r.dmg, hp0 = d.hp, extra = '';
          if(d.v.sub && (md.f || []).indexOf('bypasssub') < 0 && m.ab !== 'Infiltrator'){
            dmg = Math.min(dmg, d.v.sub); d.v.sub -= dmg; total += dmg;
            say(S, 'dmg', '打在' + nm(d) + '的替身上' + (d.v.sub > 0 ? '' : '，替身消失')); if(d.v.sub <= 0){ delete d.v.sub; } return;
          }
          if(d.ab === 'Disguise' && !d.v.bust && !MOLD[m.ab]){ d.v.bust = 1; say(S, 'info', nm(d) + '的畫皮擋下一次'); lose(S, d, d.max / 8, ZA(d.ab)); return; }
          if(BERRY[d.it] === r.type && (effOf(r.type, d, name) > 1 || r.type === 'Normal')){ useItem(S, d, '減傷已算'); }
          if(dmg >= d.hp && d.hp === d.max && r.hits === 1){
            if(d.it === 'Focus Sash'){ dmg = d.hp - 1; extra = 'sash'; }
            else if(d.ab === 'Sturdy' && !MOLD[m.ab]){ dmg = d.hp - 1; extra = 'sturdy'; }
          }
          if(dmg >= d.hp && d.v.endure){ dmg = d.hp - 1; }
          dmg = Math.min(dmg, d.hp);
          d.hp -= dmg; total += dmg;
          say(S, 'dmg', nm(d) + ' ' + pc(d, r.lo) + '～' + pc(d, r.hi) + '%，剩 ' + pc(d, d.hp) + '%', {side:d.side, i:d.i, from:hp0, to:d.hp, max:d.max, roll:r.lo >= hp0 ? 'sure' : r.hi >= hp0 ? 'maybe' : ''});
          if(extra === 'sash'){ useItem(S, d, '留 1 HP'); }
          if(extra === 'sturdy'){ say(S, 'info', nm(d) + '的' + ZA('Sturdy') + '留 1 HP'); }
          if(d.st === 'frz' && r.type === 'Fire'){ d.st = ''; }
          hitEffects(S, m, d, name, r, dmg);
          after(S, d);
          if(d.hp <= 0 && live(m)){
            if(m.ab === 'Moxie' || m.ab === 'Chilling Neigh'){ boost(S, m, {atk:1}, m, ZA(m.ab)); }
            if(m.ab === 'Grim Neigh' || m.ab === 'Soul-Heart'){ boost(S, m, {spa:1}, m, ZA(m.ab)); }
            if(m.ab === 'Beast Boost'){ boost(S, m, {atk:1}, m, ZA(m.ab)); }
          }
          secondary(S, m, d, name);
          if(name === 'Knock Off' && live(d) && d.it && !d.megaSp && d.ab !== 'Sticky Hold'){ say(S, 'item', nm(d) + '的' + ZI(d.it) + '被拍落'); d.it = ''; d.v.unburden = 1; }
          if(name === 'Clear Smog' && live(d)){ d.bo = blankBo(); say(S, 'info', nm(d) + '能力變化歸零'); }
          if(['Brick Break', 'Psychic Fangs', 'Raging Bull'].indexOf(name) >= 0){ ['reflect', 'lightscreen', 'auroraveil'].forEach(function(k){ if(S.t[d.side].sc[k]){ delete S.t[d.side].sc[k]; say(S, 'field', ZM({reflect:'Reflect', lightscreen:'Light Screen', auroraveil:'Aurora Veil'}[k]) + '被打破'); } }); }
          if(md.fs && live(d) && bench(S, d.side).length){ say(S, 'warn', nm(d) + '會被隨機換下場（沒算）'); }
        });
        if(!hitAny){ m.v.failNow = 1; }
        if(m.v.charged && moveType(S, m, name) === 'Electric'){ delete m.v.charged; }
        if(hitAny && live(m)){
          if(md.sb){ boost(S, m, md.sb, m, ZM(name)); }
          if(name === 'Order Up'){ x0(S, m); }
          if(md.dr){ heal(S, m, total * md.dr[0] / md.dr[1], '吸血'); }
          if(md.rc && m.ab !== 'Rock Head'){ lose(S, m, total * md.rc[0] / md.rc[1], '反作用力'); }
          if(m.it === 'Life Orb' && !(m.ab === 'Sheer Force' && md.se)){ lose(S, m, m.max / 10, ZI(m.it)); }
          if(m.it === 'Shell Bell'){ heal(S, m, total / 8, ZI(m.it)); }
          if((md.f || []).indexOf('recharge') >= 0){ m.v.recharge = 1; }
          if(md.ss){ m.v.out = 1; }
        }
        if(md.mb){ lose(S, m, m.max / 2, ZM(name)); }
        if(md.sd && live(m)){ m.hp = 0; after(S, m); }
        if((name === 'Ice Spinner' || name === 'Steel Roller') && hitAny && S.f.te){ say(S, 'field', TERRAIN[S.f.te] + '被清掉'); S.f.te = ''; S.f.tt = 0; }
      }
      if(m.v.out){
        delete m.v.out;
        if(live(m)){
          var bs = bench(S, m.side), to = bs.filter(function(x){ return x.i === a.to; })[0] || bs[0], tail = m.v.tail;
          if(to){ var n = swap(S, m.side, slotOf(S, m), to.i); if(n){ if(tail){ n.v.sub = tail; } entryAbility(S, n); } }
        }
      }
    }
    function x0(S, m){
      var t = ally(S, m), b = {'Tatsugiri':'atk', 'Tatsugiri-Droopy':'def', 'Tatsugiri-Stretchy':'spe'}, k = t && t.v.cmd ? b[t.sp] : '';
      if(k){ var o = {}; o[k] = 1; boost(S, m, o, m, ZM('Order Up')); }
    }

    function endTurn(S){
      var w = weather(S), ord = function(){ return act(S).sort(function(a, b){ return speed(S, b) - speed(S, a); }); };
      ord().forEach(function(m){
        if(w === 'Sand' && !has(m, 'Rock') && !has(m, 'Ground') && !has(m, 'Steel') && ['Sand Veil', 'Sand Rush', 'Sand Force', 'Overcoat'].indexOf(m.ab) < 0 && m.it !== 'Safety Goggles'){ lose(S, m, m.max / 16, '沙暴'); }
        if(w === 'Rain' && m.ab === 'Rain Dish'){ heal(S, m, m.max / 16, ZA(m.ab)); }
        if(w === 'Rain' && m.ab === 'Dry Skin'){ heal(S, m, m.max / 8, ZA(m.ab)); }
        if(w === 'Sun' && (m.ab === 'Dry Skin' || m.ab === 'Solar Power')){ lose(S, m, m.max / 8, ZA(m.ab)); }
        if(w === 'Snow' && m.ab === 'Ice Body'){ heal(S, m, m.max / 16, ZA(m.ab)); }
      });
      ord().forEach(function(m){
        if(S.f.te === 'Grassy' && grounded(S, m)){ heal(S, m, m.max / 16, '青草場地'); }
        if(m.it === 'Leftovers' || (m.it === 'Black Sludge' && has(m, 'Poison'))){ heal(S, m, m.max / 16, ZI(m.it)); }
      });
      ord().forEach(function(m){
        if(m.v.seed){ var x = act(S, foe(m.side))[0], n = Math.floor(m.max / 8); lose(S, m, n, ZM('Leech Seed')); if(x){ heal(S, x, n, ZM('Leech Seed')); } }
        if(!live(m)){ return; }
        if((m.st === 'psn' || m.st === 'tox') && m.ab === 'Poison Heal'){ heal(S, m, m.max / 8, ZA(m.ab)); }
        else if(m.st === 'psn'){ lose(S, m, m.max / 8, '中毒'); }
        else if(m.st === 'tox'){ m.v.toxn = Math.min(15, (m.v.toxn || 0) + 1); lose(S, m, m.max * m.v.toxn / 16, '劇毒'); }
        else if(m.st === 'brn'){ lose(S, m, m.max / 16, '灼傷'); }
        if(m.v.curse){ lose(S, m, m.max / 4, ZM('Curse')); }
        if(m.v.trap){ lose(S, m, m.max / 8, '被困住'); m.v.trap--; }
        if(m.v.salt){ lose(S, m, m.max / (has(m, 'Water') || has(m, 'Steel') ? 4 : 8), ZM('Salt Cure')); }
        if(!live(m)){ return; }
        if(m.v.taunt){ m.v.taunt--; }
        if(m.v.encore){ m.v.encore--; }
        if(m.v.yawn){ m.v.yawn--; if(!m.v.yawn){ setStatus(S, m, 'slp', null, ZM('Yawn')); } }
        if(m.v.slow){ m.v.slow--; if(!m.v.slow){ say(S, 'info', nm(m) + '慢啟動結束'); } }
        if(m.v.perish){ m.v.perish--; if(m.v.perish <= 0){ m.hp = 0; after(S, m); return; } say(S, 'status', nm(m) + '滅亡倒數 ' + m.v.perish); }
        if(m.ab === 'Speed Boost' && !m.v.justIn){ boost(S, m, {spe:1}, m, ZA(m.ab)); }
        if(m.it === 'Flame Orb' && !m.st){ setStatus(S, m, 'brn', m, ZI(m.it)); }
        if(m.it === 'Toxic Orb' && !m.st){ setStatus(S, m, 'tox', m, ZI(m.it)); }
      });
      if(S.f.wt){ S.f.wt--; if(!S.f.wt && S.f.we){ say(S, 'field', WEATHER[S.f.we] + '結束'); S.f.we = ''; } }
      if(S.f.tt){ S.f.tt--; if(!S.f.tt && S.f.te){ say(S, 'field', TERRAIN[S.f.te] + '結束'); S.f.te = ''; } }
      if(S.f.tr){ S.f.tr--; if(!S.f.tr){ say(S, 'field', '戲法空間結束'); } }
      ['me', 'op'].forEach(function(k){
        var sc = S.t[k].sc, zh = {tailwind:'順風', reflect:'反射壁', lightscreen:'光牆', auroraveil:'極光幕', safeguard:'神秘守護'};
        delete sc.wideguard; delete sc.quickguard;
        Object.keys(sc).forEach(function(x){ sc[x]--; if(sc[x] <= 0){ delete sc[x]; say(S, 'field', (k === 'me' ? '我方' : '對手') + zh[x] + '結束'); } });
        S.t[k].mons.forEach(function(m){
          ['guard', 'endure', 'hh', 'follow', 'flinch', 'hitBy', 'justIn'].forEach(function(x){ delete m.v[x]; });
          m.stall = m.v.nstall ? 1 : 0; delete m.v.nstall;
          m.v.failed = m.v.failNow ? 1 : 0; delete m.v.failNow;
          if(m.v.cmd && !(ally(S, m) && ally(S, m).sp === 'Dondozo')){ delete m.v.cmd; }
        });
      });
    }

    /* acts = {me:[a0,a1], op:[a0,a1]}；a = {k:'m', m:招式, t:'f0'|'f1'|'a', to:換誰} 或 {k:'s', to:隊伍編號} 或 null */
    function turn(S0, acts, opt){
      var S = clone(S0), q = [], sw = [], ended = false;
      S.turn++;
      ['me', 'op'].forEach(function(k){
        [0, 1].forEach(function(s){
          var m = live(at(S, k, s)), a = acts[k] && acts[k][s];
          if(!m){ return; }
          m.v.failNow = 0;
          if(m.v.charging){ a = Object.assign({k:'m', rel:1}, m.v.charging); delete m.v.charging; }
          if(!a || m.v.cmd){ return; }
          if(a.k === 's'){ sw.push({m:m, k:k, s:s, to:a.to}); }
          else if(MV[a.m]){ q.push({m:m, a:a, rel:a.rel}); }
        });
      });
      var inn = [];
      sw.sort(function(a, b){ return speed(S, b.m) - speed(S, a.m); }).forEach(function(x){ var n = swap(S, x.k, x.s, x.to); if(n){ entryAbility(S, n); inn.push(n); } });
      megaAll(S, q.map(function(x){ return x.m; }));
      q = q.filter(function(x){ return live(x.m); });
      var sung = false, tr = !!S.f.tr;
      while(q.length){
        var pick = 0, forced = -1;
        if(sung === 'next'){ forced = q.map(function(x){ return x.a.m; }).indexOf('Round'); sung = true; }
        if(forced >= 0){ pick = forced; }
        else{
          var key = q.map(function(x){ return {p:x.m.v.recharge ? 0 : prio(S, x.m, x.a.m), s:speed(S, x.m), side:x.m.side}; });
          for(var i = 1; i < q.length; i++){
            var a = key[i], b = key[pick];
            var d = a.p - b.p || (S.f.tr ? b.s - a.s : a.s - b.s);
            if(d > 0 || (d === 0 && a.side !== b.side && a.side === (S.mode === 'best' ? 'me' : 'op'))){ pick = i; }
          }
          for(var j = 0; j < q.length; j++){ if(j !== pick && key[j].p === key[pick].p && key[j].s === key[pick].s && key[j].side !== key[pick].side){ say(S, 'note', nm(q[pick].m) + '和' + nm(q[j].m) + '同速，' + (S.mode === 'best' ? '當成我方先動' : '當成對手先動')); } }
        }
        var x = q.splice(pick, 1)[0];
        if(!live(x.m) || slotOf(S, x.m) < 0){ continue; }
        S.order.push(nm(x.m));
        runMove(S, x.m, x.a, {queue:q.filter(function(z){ return live(z.m); }), sung:!!sung, release:x.rel});
        if(x.a.m === 'Round'){ sung = 'next'; }
        q = q.filter(function(z){ return live(z.m) && slotOf(S, z.m) >= 0; });
        if(!act(S, 'me').length && !bench(S, 'me').length || !act(S, 'op').length && !bench(S, 'op').length){ ended = true; break; }
      }
      S.log.push({k:'phase', t:'回合結束'});
      if(!ended){ endTurn(S); }
      var rep = opt && opt.rep || {}, came = [];
      S.need = {me:[], op:[]};
      ['me', 'op'].forEach(function(k){
        [0, 1].forEach(function(s){
          var m = at(S, k, s);
          if(live(m)){ return; }
          if(!m && S.t[k].on[s] < 0){ return; }
          var bs = bench(S, k);
          if(!bs.length){ S.t[k].on[s] = -1; return; }
          var want = rep[k] && rep[k][s], to = bs.filter(function(x){ return x.i === want; })[0] || bs[0];
          S.need[k].push({slot:s, list:bs.map(function(x){ return x.i; }), to:to.i});
          var n = swap(S, k, s, to.i); if(n){ delete n.v.justIn; came.push(n); }
        });
      });
      enterAll(S, came);
      S.over = !act(S, 'me').length ? 'op' : !act(S, 'op').length ? 'me' : '';
      return S;
    }

    function megaAll(S, list){
      list.slice().sort(function(a, b){ return speed(S, b) - speed(S, a); }).forEach(function(m){
        var t = S.t[m.side];
        if(m.megaSp && m.sp !== m.megaSp && !t.mega){
          t.mega = true; m.sp = m.megaSp; m.ab = sd(m.sp).abilities[0] || m.set.ab;
          say(S, 'info', nm(m) + '：Mega 進化', {who:m.side}); entryAbility(S, m);
        }
      });
    }
    /* 場上能 Mega 的先 Mega，拿來預覽傷害 */
    function preview(S0){ var S = clone(S0); megaAll(S, act(S)); S.log = []; return S; }
    /* 列出一隻這回合能做的事 */
    function options(S, k, slot, full){
      var m = live(at(S, k, slot)), o = [];
      if(!m || m.v.cmd){ return o; }
      if(m.v.charging){ return o; }
      var fs = [0, 1].map(function(s){ var x = live(at(S, foe(k), s)); return x && !x.v.cmd ? x : null; }), al = ally(S, m);
      (m.set.mv || []).forEach(function(n){
        var d = MV[n];
        if(!d){ return; }
        if(m.lock && /^Choice/.test(m.it) && n !== m.lock){ return; }
        if(m.v.encore && m.v.encm && n !== m.v.encm){ return; }
        if(d.c === 'X' && (m.it === 'Assault Vest' || m.v.taunt)){ return; }
        if((n === 'Fake Out' || n === 'First Impression') && m.acted > 0){ return; }
        var one = !NOFOE[d.g] && ['allAdjacentFoes', 'allAdjacent', 'scripted', 'randomNormal'].indexOf(d.g) < 0;
        if(n === 'Expanding Force' && S.f.te === 'Psychic' && grounded(S, m)){ one = false; }
        if(one){
          fs.forEach(function(x, s){ if(x){ o.push({k:'m', m:n, t:'f' + s, d:x}); } });
          if(al && (full || d.c === 'X' && ['Skill Swap', 'Heal Pulse', 'Trick', 'Switcheroo'].indexOf(n) >= 0 || allyUseful(S, m, al, n))){ o.push({k:'m', m:n, t:'a', d:al}); }
        }else{ o.push({k:'m', m:n, t:d.g === 'adjacentAllyOrSelf' && al ? 'a' : 'f0'}); }
      });
      bench(S, k).forEach(function(b){ o.push({k:'s', to:b.i, d:b}); });
      return o;
    }
    function allyUseful(S, m, al, n){
      var d = MV[n], t = moveType(S, m, n);
      if(d.c === 'X'){ return false; }
      return (al.ab === 'Weak Armor' && d.c === 'P') || (al.it === 'Weakness Policy' && effOf(t, al, n) > 1) || (al.ab === 'Justified' && t === 'Dark') || al.ab === 'Stamina' || (ABSORB[al.ab] && ABSORB[al.ab][0] === t) || (al.set.mv || []).indexOf('Rage Fist') >= 0 && (n === 'Beat Up' || d.mh);
    }
    function score(S){
      var v = 0;
      ['me', 'op'].forEach(function(k){
        var g = k === 'me' ? 1 : -1;
        S.t[k].mons.forEach(function(m){ if(m.hp > 0){ v += g * (1 + m.hp / m.max); var on = slotOf(S, m) >= 0; if(on){ v += g * 0.12 * (m.bo.atk + m.bo.spa + m.bo.spe + m.bo.def / 2 + m.bo.spd / 2); if(m.st){ v -= g * 0.25; } } } });
        if(S.t[k].sc.tailwind){ v += g * 0.35; }
      });
      return v;
    }
    /* 我方固定，試對手全部組合 */
    function worst(S, mine, n){
      var a = options(S, 'op', 0), b = options(S, 'op', 1), out = [], seen = {};
      if(!a.length){ a = [null]; }
      if(!b.length){ b = [null]; }
      a.forEach(function(x){ b.forEach(function(y){
        if(x && y && x.k === 's' && y.k === 's' && x.to === y.to){ return; }
        var R = turn(S, {me:mine, op:[x, y]}, {});
        out.push({acts:[strip(x), strip(y)], v:score(R), S:R});
      }); });
      out.sort(function(p, q){ return p.v - q.v; });
      var tried = out.length;
      out = out.filter(function(r){ var k = ['me', 'op'].map(function(z){ return r.S.t[z].mons.map(function(m){ return m.hp + ',' + m.st + ',' + m.bo.atk + m.bo.spa + m.bo.spe; }).join(';') + r.S.t[z].on; }).join('|'); if(seen[k]){ return false; } seen[k] = 1; return true; }).slice(0, n || 5);
      return {tried:tried, list:out};
    }
    function strip(a){ return a ? (a.k === 's' ? {k:'s', to:a.to} : {k:'m', m:a.m, t:a.t}) : null; }
    function supported(name){
      var d = MV[name];
      if(!d){ return false; }
      return d.c !== 'X' || !!(FX[name] || GUARD[name] || d.bo || d.sb || d.st || d.he || d.we || d.te || d.pw === 'trickroom' || d.vs === 'confusion' || ['tailwind', 'reflect', 'lightscreen', 'auroraveil', 'safeguard', 'wideguard', 'quickguard'].indexOf(d.sc) >= 0);
    }
    return {init:init, preview:preview, turn:turn, clone:clone, options:options, worst:worst, damage:damage, speed:speed, prio:prio, at:at, live:live, bench:bench, act:act, strip:strip, supported:supported, score:score, moveType:moveType, targetsOf:targetsOf,
      WEATHER:WEATHER, TERRAIN:TERRAIN, STATUS:STATUS, STAT:STAT, mon:mon};
  }
  root.BattleEngine = {create:create};
})(typeof window !== 'undefined' ? window : globalThis);
