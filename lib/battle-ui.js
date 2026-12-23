/* 雙打回合推演：畫面 */
(function(){
  var K = window.CalcKit, MV = window.SIM_MOVES, root = document.getElementById('sim-app');
  if(!K || !MV || !window.BattleEngine || !root){ return; }
  var Z = K.Z || {}, esc = K.esc, KEY = 'champions-sim-v1';
  function mvZh(m){ return Z.moves && Z.moves[m] ? Z.moves[m] : m; }
  function baseAb(sp){ return Z.abilBy && Z.abilBy[sp] ? Z.abilBy[sp][0] : K.defaultAbility(sp); }
  var E = window.BattleEngine.create(K.C, K.GEN, MV, {move:mvZh, species:K.spLabel, ability:K.abName, item:K.itName, baseAbility:baseAb});
  var SIDE = {me:'我方', op:'對手'}, MODE = {worst:'最差（我最低、他最高）', avg:'平均', best:'最好（我最高、他最低）'};
  function ev(a){ return {hp:a[0], atk:a[1], def:a[2], spa:a[3], spd:a[4], spe:a[5]}; }

  var css = '.sm-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px}.sm-bar label{display:flex;gap:6px;align-items:center;font-size:13px;color:var(--muted)}.sm-bar .calc-in{width:auto;max-width:100%}' +
    '.sm-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.sm-box{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:12px;margin:0 0 14px;min-width:0}.sm-box>summary{cursor:pointer;font-weight:700}.sm-side.me{border-top:3px solid var(--accent)}.sm-side.op{border-top:3px solid var(--bad)}.sm-side{padding-top:8px;min-width:0}.sm-side h4{margin:0 0 6px;font-size:14px}' +
    '.sm-six{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:8px}.sm-mon{position:relative;border:1px solid var(--border);border-radius:8px;background:var(--surface-2);padding:6px 6px 4px;font-size:12px;line-height:1.35;min-width:0}.sm-mon.on{border-color:var(--accent);background:var(--accent-soft)}.sm-mon .p{display:block;width:100%;border:0;background:none;padding:0;font:inherit;color:inherit;text-align:left;cursor:pointer}.sm-mon b{display:block;font-size:13px}.sm-mon .no{float:right;min-width:18px;height:18px;border-radius:9px;background:var(--accent);color:var(--surface);font-size:11px;font-weight:700;text-align:center;line-height:18px;padding:0 4px}.sm-mon .e{border:0;background:none;color:var(--accent);font:inherit;font-weight:600;padding:2px 0;cursor:pointer}' +
    '.sm-ed{margin-top:8px;border:1px dashed var(--border);border-radius:8px;padding:8px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.sm-ed .w{grid-column:1/-1}.sm-evs{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}.sm-evs .calc-in{padding:4px}' +
    '.sm-card{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:12px;margin:0;min-width:0}.sm-join{height:18px;width:3px;margin:0 auto;background:var(--border)}.sm-head{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:8px}.sm-r{background:var(--accent);color:var(--surface);font-weight:700;border-radius:8px;padding:2px 10px}.sm-chip{border:1px solid var(--border);background:var(--surface-2);color:var(--text);border-radius:999px;font:inherit;font-size:13px;padding:2px 10px;cursor:pointer}.sm-chip[aria-pressed="true"]{border-color:var(--accent);background:var(--accent-soft);color:var(--accent);font-weight:700}.sm-chip small{color:var(--muted);font-weight:400}.sm-field{font-size:12px;color:var(--muted);margin-bottom:8px}' +
    '.sm-t{border:1px solid var(--border);border-radius:8px;padding:7px;margin-bottom:6px;font-size:12px;min-width:0}.sm-t b{font-size:13px}.sm-t .row{display:flex;justify-content:space-between;gap:4px;align-items:center}.sm-hp{height:8px;border-radius:4px;background:var(--surface-2);overflow:hidden;margin:4px 0}.sm-hp i{display:block;height:100%;background:var(--good)}.sm-hp i.m{background:var(--mid)}.sm-hp i.l{background:var(--bad)}.sm-t .hpn{width:52px;padding:1px 4px;font-size:12px;text-align:right}.sm-t .calc-in{padding:5px 6px;font-size:13px}.sm-t .sub{color:var(--muted)}.sm-t.dead{opacity:.55}.sm-pick{margin-top:4px;font-weight:600;overflow-wrap:anywhere}.sm-bench{font-size:12px;color:var(--muted)}' +
    '.sm-log{margin:8px 0;padding:8px 10px;background:var(--surface-2);border-radius:8px;font-size:13px}.sm-log .mv{font-weight:700;margin-top:4px}.sm-log .mv.me{color:var(--accent)}.sm-log .mv.op{color:var(--bad)}.sm-log .d{padding-left:14px}.sm-log .ko{color:var(--bad);font-weight:700}.sm-log .warn{color:var(--mid)}.sm-log .note,.sm-log .info,.sm-log .item,.sm-log .heal{color:var(--muted)}.sm-sum{font-weight:700;margin:6px 0}' +
    '.sm-lh{display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:13px}.sm-lr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 10px}.sm-lr .lab{font-weight:700;font-size:12px;color:var(--muted)}.sm-ev{background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:6px 8px;min-width:0;overflow-wrap:anywhere}.sm-ev.me,.sm-ev.op{grid-column:1/-1;width:78%}.sm-ev.me{justify-self:start;border-left:3px solid var(--accent)}.sm-ev.op{justify-self:end;border-right:3px solid var(--bad)}.sm-lr .lab.op{text-align:right}.sm-ev.mid{grid-column:1/-1}.sm-ev .mv{margin-top:0}.sm-ev .d{padding-left:0}.sm-ev .n{display:inline-block;min-width:18px;height:18px;line-height:18px;border-radius:9px;margin-right:5px;background:var(--surface-2);color:var(--text);font-size:11px;text-align:center}.sm-mini{font-size:13px;gap:2px 14px}.sm-mini .me{color:var(--accent)}.sm-mini .op{color:var(--bad)}.sm-shut{padding:8px 12px}.sm-shut .sm-head{margin-bottom:4px}.sm-shut .sm-sum{margin:0;font-size:13px}' +
    '.sm-main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:auto 1fr;grid-template-areas:"team log" "end log";gap:10px 16px}.sm-pt{grid-area:team;min-width:0}.sm-pl{grid-area:log;min-width:0}.sm-pe{grid-area:end;min-width:0}.sm-pl .sm-lh{margin-top:0}.sm-hpr{display:flex;align-items:center;gap:8px;margin:3px 0}.sm-hpr .sm-hp{flex:0 1 110px;margin:0}.sm-hpr>span{white-space:nowrap}.sm-er{display:flex;align-items:center;gap:6px;font-size:12px;margin:4px 0}.sm-er .nm{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}.sm-er .sm-hp{flex:0 0 64px;margin:0}.sm-er .pc{flex:0 0 42px;text-align:right}' +
    '@media (max-width:860px){.sm-main{grid-template-columns:minmax(0,1fr);grid-template-rows:none;grid-template-areas:"team" "log" "end"}}@media (max-width:640px){.sm-er{flex-wrap:wrap;gap:2px 6px}.sm-er .nm{flex-basis:100%}}' +
    '.sm-w{border-top:1px solid var(--border);padding:8px 0;font-size:13px}.sm-w .calc-btn{margin-top:4px}.sm-mx{overflow-x:auto}.sm-mx table{font-size:12px;width:100%}.sm-mx th,.sm-mx td{padding:4px 6px;white-space:nowrap;text-align:center}.sm-mx th:first-child,.sm-mx td:first-child{text-align:left;position:sticky;left:0;background:var(--surface);z-index:1}.sm-mx .a td{background:var(--surface-2);text-align:left;font-weight:700}.sm-mx .k1{background:var(--good-bg);color:var(--good);font-weight:700}.sm-mx .k2{background:var(--mid-bg);color:var(--mid);font-weight:700}.sm-mx .k3{background:var(--surface-2)}.sm-mx .k0{color:var(--muted)}' +
    '@media (max-width:640px){.sm-six{grid-template-columns:repeat(2,minmax(0,1fr))}.sm-teams{grid-template-columns:minmax(0,1fr)}.sm-board{gap:6px}.sm-box,.sm-card{padding:9px}.sm-t .calc-in,.sm-ed .calc-in{font-size:16px}.sm-t .hpn{width:74px}.sm-evs{grid-template-columns:repeat(3,minmax(0,1fr))}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function toSet(p){
    if(!p || !p.sp){ return null; }
    var mv = (p.mvAll && p.mvAll.length ? p.mvAll : p.mv || []).filter(function(m){ return !!MV[m]; }).slice(0, 4);
    return {sp:p.sp, ab:p.ab || K.defaultAbility(p.sp), bab:p.bab || '', it:p.it || '', na:p.na || 'Serious', ev:Object.assign(ev([0, 0, 0, 0, 0, 0]), p.ev || {}), mv:mv};
  }
  function usual(sp, over){ var s = toSet(K.PRESET[ladder(sp)] || {sp:sp}); return Object.assign(s, over || {}); }
  function ladder(sp){ var c = K.commonSets(sp).filter(function(o){ return o.set.sp === sp && o.cat === 'LADDER'; })[0]; return c ? c.key : K.firstPreset(sp); }
  function presetTeams(){
    var P = ['Protect'], o = [];
    o.push({n:'對手 A：空間煤炭龜', s:function(){ return [
      usual('Indeedee-F', {mv:['Follow Me', 'Trick Room', 'Helping Hand'].concat(P)}), usual('Torkoal', {mv:['Eruption', 'Heat Wave', 'Earth Power'].concat(P)}), usual('Annihilape'), usual('Tyranitar-Mega'), usual('Excadrill'), usual('Rillaboom')]; }});
    o.push({n:'對手 B：順風龍柱・海壬鎧騎', s:function(){ return [
      usual('Talonflame', {mv:['Tailwind', 'Brave Bird', 'Flare Blitz'].concat(P)}),
      {sp:'Regidrago', ab:"Dragon's Maw", it:'Dragon Fang', na:'Modest', ev:ev([2, 0, 0, 32, 0, 32]), mv:['Dragon Energy', 'Draco Meteor', 'Earth Power'].concat(P)},
      usual('Primarina', {ab:'Liquid Voice', mv:['Hyper Voice', 'Moonblast', 'Aqua Jet'].concat(P)}),
      {sp:'Armarouge', ab:'Weak Armor', it:'Weakness Policy', na:'Modest', ev:ev([32, 0, 0, 32, 2, 0]), mv:['Stored Power', 'Armor Cannon', 'Expanding Force'].concat(P)},
      usual('Charizard-Mega-Y', {mv:['Heat Wave', 'Weather Ball', 'Solar Beam'].concat(P)})]; }});
    var names = [];
    K.GUIDE.forEach(function(g){ if(names.indexOf(g.team) < 0){ names.push(g.team); } });
    names.forEach(function(t){
      var l = K.GUIDE.filter(function(g){ return g.team === t; });
      if(l.length >= 4){ o.push({n:'攻略：' + t, s:function(){ return l.slice(0, 6).map(function(g){ return toSet(g.set); }); }}); }
    });
    return o;
  }
  var TEAMS = presetTeams(), T = null, ED = {me:-1, op:-1}, WO = {}, MX = {dir:'me', at:'last', te:'*', we:'*'}, OPEN = {team:true, mx:false};

  function loadTeam(k, i){ T.teams[k] = {n:TEAMS[i].n, sets:TEAMS[i].s(), pick:[0, 1, 2, 3]}; ED[k] = -1; }
  function fresh(){
    T = {v:1, mode:'worst', teams:{}, nodes:{}, cur:{}, next:1};
    var mine = TEAMS.map(function(t){ return t.n; }).indexOf('攻略：雷吉艾勒奇・雷丘');
    loadTeam('me', mine < 0 ? 0 : mine); loadTeam('op', 1);
    addNode(0);
  }
  function addNode(p, from){
    var id = T.next++, src = from ? T.nodes[from] : null;
    T.nodes[id] = {id:id, p:p, acts:src ? JSON.parse(JSON.stringify(src.acts)) : {me:[null, null], op:[null, null]}, rep:{me:[null, null], op:[null, null]}, fix:src ? Object.assign({}, src.fix) : {}};
    T.cur[p] = id;
    return id;
  }
  function kids(p){ return Object.keys(T.nodes).map(Number).filter(function(i){ return T.nodes[i].p === p; }).sort(function(a, b){ return a - b; }); }
  function path(){ var o = [], p = 0, g = 0; while(g++ < 60){ var c = T.cur[p]; if(!T.nodes[c]){ c = kids(p)[0]; } if(!c){ break; } o.push(c); p = c; } return o; }
  function drop(id){ kids(id).forEach(drop); delete T.nodes[id]; delete T.cur[id]; delete WO[id]; if(T.fold){ delete T.fold['c' + id]; delete T.fold['l' + id]; } }
  function save(){ try{ localStorage.setItem(KEY, JSON.stringify(T)); }catch(e){} }
  function load(){
    try{ var x = JSON.parse(localStorage.getItem(KEY) || 'null'); if(x && x.v === 1 && x.teams.me.sets.length && x.teams.op.sets.length && kidsOk(x)){ T = x; return; } }catch(e){}
    fresh();
  }
  function kidsOk(x){ return Object.keys(x.nodes).length > 0 && ['me', 'op'].every(function(k){ return x.teams[k].sets.every(function(s){ return s && K.GEN.species.get(K.C.toID(s.sp)); }); }); }

  function picked(k){ var t = T.teams[k]; return t.pick.map(function(i){ return t.sets[i]; }).filter(Boolean); }
  var memo = {};
  function startOf(id){
    var n = T.nodes[id], S;
    if(n.p){ S = E.clone(endOf(n.p)); S.over = endOf(n.p).over; }
    else{ if(!memo.init){ memo.init = E.init({me:picked('me'), op:picked('op')}, {mode:T.mode}); } S = E.clone(memo.init); S.first = memo.init.log; }
    Object.keys(n.fix || {}).forEach(function(k){ var m = S.t[k.slice(0, 2)].mons[+k.slice(2)]; if(m && m.hp > 0){ m.hp = Math.max(1, Math.round(m.max * n.fix[k] / 100)); } });
    return S;
  }
  function same(a, b){ return a && b && a.k === b.k && (a.k === 's' ? a.to === b.to : a.m === b.m && (a.t || 'f0') === (b.t || 'f0')); }
  function guess(P, k, s){
    var m = E.at(P, k, s), best = null, bv = -1;
    E.options(P, k, s).forEach(function(o){
      if(o.k !== 'm' || MV[o.m].c === 'X' || o.t === 'a'){ return; }
      var v = 0;
      E.targetsOf(P, m, o.m, o.t).forEach(function(d){ try{ var r = E.damage(P, m, d, o.m, {single:false}); var w = Math.min(r.dmg, d.hp) / d.max; if(r.dmg >= d.hp){ w += 0.3; } v += d.side === k ? -w : w; }catch(e){} });
      if(v > bv){ bv = v; best = o; }
    });
    return best || E.options(P, k, s)[0] || null;
  }
  function calcOf(id){
    if(memo[id]){ return memo[id]; }
    var n = T.nodes[id], S = startOf(id), P = E.preview(S), acts = {me:[], op:[]}, bad = {};
    ['me', 'op'].forEach(function(k){ [0, 1].forEach(function(s){
      var op = E.options(S, k, s, true), a = n.acts[k][s], ok = a && (a.k === 'x' || op.some(function(o){ return same(o, a); }));
      if(a && !ok && op.length){ bad[k + s] = 1; }
      acts[k][s] = ok ? a : (op.length ? E.strip(guess(P, k, s)) : null);
      if(!ok && acts[k][s]){ n.acts[k][s] = acts[k][s]; }
    }); });
    var real = {me:acts.me.map(function(a){ return a && a.k === 'x' ? null : a; }), op:acts.op.map(function(a){ return a && a.k === 'x' ? null : a; })};
    var R = S.over ? S : E.turn(S, real, {rep:n.rep});
    return (memo[id] = {S:S, P:P, acts:acts, real:real, R:R, bad:bad});
  }
  function endOf(id){ return calcOf(id).R; }

  function pc(m){ return Math.round(m.hp * 1000 / m.max) / 10; }
  function hpBar(m){ var p = pc(m); return '<div class="sm-hp" aria-hidden="true"><i class="' + (p <= 25 ? 'l' : p <= 50 ? 'm' : '') + '" style="width:' + p + '%"></i></div>'; }
  function boTxt(m){ return Object.keys(E.STAT).filter(function(k){ return m.bo[k]; }).map(function(k){ return E.STAT[k] + (m.bo[k] > 0 ? '+' : '') + m.bo[k]; }); }
  function fieldTxt(S){
    var o = [], sc = {tailwind:'順風', reflect:'反射壁', lightscreen:'光牆', auroraveil:'極光幕', safeguard:'神秘守護'};
    if(S.f.we){ o.push(E.WEATHER[S.f.we] + '剩 ' + S.f.wt); }
    if(S.f.te){ o.push(E.TERRAIN[S.f.te] + '剩 ' + S.f.tt); }
    if(S.f.tr){ o.push('戲法空間剩 ' + S.f.tr); }
    ['me', 'op'].forEach(function(k){ Object.keys(sc).forEach(function(x){ if(S.t[k].sc[x]){ o.push(SIDE[k] + sc[x] + '剩 ' + S.t[k].sc[x]); } }); });
    return o.join('・');
  }
  function dmgTxt(P, m, o){
    if(MV[o.m].c === 'X'){ return E.supported(o.m) ? '' : '（效果沒算）'; }
    var l = E.targetsOf(P, m, o.m, o.t), out = [];
    l.forEach(function(d){ try{ var r = E.damage(P, m, d, o.m, {single:l.length < 2}); out.push((l.length > 1 ? (d.side === m.side ? '隊友' : K.spLabel(d.sp)) + ' ' : '') + (r.hi ? Math.floor(r.lo * 100 / d.max) + '～' + Math.floor(r.hi * 100 / d.max) + '%' : '無效')); }catch(e){} });
    return out.length ? ' ' + out.join('、') : '';
  }
  function val(a){ return !a ? '' : a.k === 'x' ? 'x' : a.k === 's' ? 's|' + a.to : 'm|' + a.m + '|' + (a.t || 'f0'); }
  /* 這回合實際打出來的傷害（強化、換人、守住都算進去），從過程抓 */
  function realTxt(R, k, pm, a){
    if(MV[a.m].c === 'X'){ return E.supported(a.m) ? '' : '（效果沒算）'; }
    var L = R.log || [], t = SIDE[k] + K.spLabel(pm.sp) + '用' + mvZh(a.m), i = 0, out = [];
    while(i < L.length && !(L[i].k === 'move' && L[i].t === t)){ i++; }
    if(i >= L.length){ return '：這回合沒打出來'; }
    for(i++; i < L.length && L[i].k !== 'move' && L[i].k !== 'phase'; i++){ if(L[i].k === 'dmg'){ out.push(L[i].t.replace(/，剩 .*$/, '').replace(k === 'me' ? /^對手/ : /^我方/, '').replace(k === 'me' ? /^我方/ : /^對手/, '隊友')); } }
    return out.length ? '：實際 ' + out.join('、') : '：沒造成傷害';
  }
  function actSel(c, id, k, s){
    var m = E.at(c.S, k, s), P = c.P, pm = E.at(P, k, s), all = E.options(c.S, k, s, true), nat = E.options(c.S, k, s), a = c.acts[k][s];
    if(m.v.charging){ return '<div class="sub">集氣中，自動打出' + esc(mvZh(m.v.charging.m)) + '</div>'; }
    if(!all.length){ return '<div class="sub">這回合不能動</div>'; }
    var g = {a:'', x:'', al:'', s:''};
    all.forEach(function(o){
      var t;
      if(o.k === 's'){ g.s += '<option value="' + val(o) + '">換 ' + esc(K.spLabel(o.d.sp)) + '（' + pc(o.d) + '%）</option>'; return; }
      t = mvZh(o.m) + (o.d ? ' → ' + (o.t === 'a' ? '隊友' : '') + K.spLabel(o.d.sp) : '') + dmgTxt(P, pm, o);
      var h = '<option value="' + esc(val(o)) + '">' + esc(t) + '</option>';
      if(o.t === 'a' && !nat.some(function(z){ return same(z, o); })){ g.al += h; }
      else if(MV[o.m].c === 'X'){ g.x += h; }
      else{ g.a += h; }
    });
    var h = '<select class="calc-in" data-act="' + id + '|' + k + '|' + s + '" aria-label="' + esc(SIDE[k] + K.spLabel(m.sp)) + '的動作" title="選單裡的傷害是回合開始時的數字，這回合中途的強化還沒算">';
    [['a', '攻擊'], ['x', '變化招'], ['s', '換人'], ['al', '打自己隊友']].forEach(function(x){ if(g[x[0]]){ h += '<optgroup label="' + x[1] + '">' + g[x[0]] + '</optgroup>'; } });
    h = h.replace('value="' + esc(val(a)) + '"', 'value="' + esc(val(a)) + '" selected') + '<option value="x"' + (a && a.k === 'x' ? ' selected' : '') + '>不動</option></select>';
    if(a && a.k !== 'x'){ h += '<div class="sm-pick">' + esc((a.k === 'm' ? mvZh(a.m) : actTxt(c.S, k, s, a).slice(K.spLabel(m.sp).length)) + (a.k === 'm' ? realTxt(c.R, k, pm, a) : '')) + '</div>'; }
    if(a && a.k === 'm' && MV[a.m].ss){
      var bs = E.bench(c.S, k);
      if(bs.length){ h += '<select class="calc-in" data-to="' + id + '|' + k + '|' + s + '" aria-label="打完換誰">' + bs.map(function(b){ return '<option value="' + b.i + '"' + (a.to === b.i ? ' selected' : '') + '>打完換 ' + esc(K.spLabel(b.sp)) + '</option>'; }).join('') + '</select>'; }
    }
    if(c.bad[k + s]){ h += '<div class="sub">原本選的動作現在做不到，已改成預設。</div>'; }
    return h;
  }
  function tile(c, id, k, s){
    var m = E.at(c.S, k, s);
    if(!m || m.hp <= 0){ return '<div class="sm-t dead">沒有寶可夢</div>'; }
    var x = [m.it ? K.itName(m.it) : '沒有道具', K.abName(m.ab)].concat(boTxt(m));
    if(m.st){ x.push(E.STATUS[m.st]); }
    if(m.hits && (m.set.mv || []).indexOf('Rage Fist') >= 0){ x.push('挨過 ' + m.hits + ' 下'); }
    if(m.v.taunt){ x.push('被挑釁'); } if(m.v.encore){ x.push('再來一次'); } if(m.v.sub){ x.push('替身'); } if(m.v.perish){ x.push('滅亡 ' + (m.v.perish - 1)); }
    return '<div class="sm-t"><div class="row"><b>' + esc(K.spLabel(m.sp)) + '</b></div><div class="sm-hpr">' + hpBar(m) + '<span><input class="calc-in hpn" type="number" min="1" max="100" step="any" inputmode="decimal" data-hp="' + id + '|' + k + m.i + '" value="' + pc(m) + '" aria-label="' + esc(K.spLabel(m.sp)) + '目前 HP 百分比">%</span></div>' +
      '<div class="sub">速 ' + E.speed(c.P, E.at(c.P, k, s)) + '・' + esc(x.join('・')) + '</div>' + (c.S.over ? '' : actSel(c, id, k, s)) + '</div>';
  }
  function benchTxt(S, k){ var b = S.t[k].mons.filter(function(m){ return S.t[k].on.indexOf(m.i) < 0; }); return b.length ? '後排：' + b.map(function(m){ return esc(K.spLabel(m.sp)) + ' ' + (m.hp > 0 ? pc(m) + '%' : '倒'); }).join('、') : '後排：沒有'; }
  function sumTxt(S){
    if(S.over){ return S.over === 'me' ? '對手全倒，我方贏' : '我方全倒，對手贏'; }
    return ['me', 'op'].map(function(k){ return SIDE[k] + '剩 ' + S.t[k].mons.filter(function(m){ return m.hp > 0; }).length + ' 隻'; }).join('，');
  }
  function endHtml(R){
    return '<div class="sm-two">' + ['me', 'op'].map(function(k){ return '<div>' + R.t[k].mons.map(function(m){ return '<div class="sm-er"><span class="nm">' + (R.t[k].on.indexOf(m.i) >= 0 ? '● ' : '') + esc(K.spLabel(m.sp)) + '</span>' + hpBar(m) + '<span class="pc">' + (m.hp > 0 ? pc(m) + '%' : '倒') + '</span></div>'; }).join('') + '</div>'; }).join('') + '</div>';
  }
  function logHtml(L){
    var bs = [], cur = null, n = 0, phase = 0, strip = function(t, w){ return w ? t.replace(w === 'me' ? /^我方/ : /^對手/, '') : t; };
    L.forEach(function(x){
      if(x.k === 'phase'){ phase = 1; cur = {who:'', h:x.t, l:[]}; bs.push(cur); return; }
      var head = x.k === 'move' || (x.who && (!cur || !cur.mv) && !phase);
      if(head){ cur = {who:x.who || (/^我方/.test(x.t) ? 'me' : 'op'), h:x.t, l:[], mv:x.k === 'move', n:x.k === 'move' ? ++n : 0}; bs.push(cur); return; }
      if(!cur){ cur = {who:'', h:'', l:[]}; bs.push(cur); }
      cur.l.push(x);
    });
    return bs.filter(function(b){ return b.who || b.l.length; }).map(function(b){
      return '<div class="sm-ev ' + (b.who || 'mid') + '">' + (b.h ? '<div class="mv ' + b.who + '">' + (b.n ? '<span class="n">' + b.n + '</span>' : '') + esc(strip(b.h, b.who)) + '</div>' : '') + b.l.map(function(x){ return '<div class="d ' + x.k + '">' + esc(x.t) + '</div>'; }).join('') + '</div>';
    }).join('');
  }
  function foldBtn(key, on){ return '<button type="button" class="sm-chip sm-fold" data-fold="' + key + '" aria-expanded="' + !on + '">' + (on ? '▸ 展開' : '▾ 收合') + '</button>'; }
  function actTxt(S, k, s, a){
    var m = E.at(S, k, s);
    if(!m || !a){ return ''; }
    if(a.k === 's'){ return K.spLabel(m.sp) + '換' + K.spLabel(S.t[k].mons[a.to].sp); }
    var one = !{self:1, allies:1, allySide:1, allyTeam:1, all:1, allAdjacentFoes:1, allAdjacent:1, foeSide:1}[MV[a.m].g], d = a.t === 'a' ? E.at(S, k, 1 - s) : E.at(S, k === 'me' ? 'op' : 'me', a.t === 'f1' ? 1 : 0);
    return K.spLabel(m.sp) + mvZh(a.m) + (one && d ? '→' + (a.t === 'a' ? '隊友' : '') + K.spLabel(d.sp) : '');
  }
  function worstHtml(id, c){
    var w = WO[id];
    if(!w){ return ''; }
    return '<div class="sm-log"><b>對手最壞應對</b>（試了 ' + w.tried + ' 種，照結果對你多糟排）' + w.list.map(function(r, i){
      return '<div class="sm-w"><b>' + (i + 1) + '. ' + esc([0, 1].map(function(s){ return actTxt(c.S, 'op', s, r.acts[s]); }).filter(Boolean).join('＋')) + '</b><div>' + esc(sumTxt(r.S)) + '。' + ['me', 'op'].map(function(k){ return SIDE[k] + '：' + r.S.t[k].mons.map(function(m){ return esc(K.spLabel(m.sp)) + ' ' + (m.hp > 0 ? pc(m) + '%' : '倒'); }).join('、'); }).join('；') + '</div><button type="button" class="calc-btn" data-wb="' + id + '|' + i + '">開成分支</button></div>';
    }).join('') + '</div>';
  }
  function letter(i){ return '甲乙丙丁戊己庚辛壬癸'[i] || String(i + 1); }
  function cardHtml(id, r, last){
    var n = T.nodes[id], c = calcOf(id), sib = kids(n.p), R = c.R, f = fieldTxt(c.S);
    var F = T.fold || (T.fold = {}), shut = !!F['c' + id], lshut = !!F['l' + id];
    if(shut){
      return '<article class="sm-card sm-shut" id="sm-c' + id + '"><div class="sm-head">' + foldBtn('c' + id, true) + '<span class="sm-r">R' + r + '</span>' + (sib.length > 1 ? '<span class="sm-chip">' + letter(sib.indexOf(id)) + '</span>' : '') + '<span class="sm-sum">' + esc(sumTxt(R)) + '</span></div><div class="sm-two sm-mini">' + ['me', 'op'].map(function(k){ return '<div class="' + k + '">' + esc([0, 1].map(function(s){ var a = c.real[k][s]; return a ? actTxt(c.S, k, s, a) : ''; }).filter(Boolean).join('＋')) + '</div>'; }).join('') + '</div></article>';
    }
    var h = '<article class="sm-card" id="sm-c' + id + '"><div class="sm-head">' + foldBtn('c' + id, shut) + '<span class="sm-r">R' + r + '</span>' + sib.map(function(x, i){ return '<button type="button" class="sm-chip" data-go="' + x + '" aria-pressed="' + (x === id) + '">' + letter(i) + ' <small>' + esc(sumTxt(endOf(x)).replace(/方剩 |手剩 /g, '').replace(/ 隻/g, '')) + '</small></button>'; }).join('') +
      '<button type="button" class="sm-chip" data-branch="' + id + '">＋ 開分支</button>' + (sib.length > 1 || r > 1 ? '<button type="button" class="sm-chip" data-del="' + id + '">刪除這張</button>' : '') + '</div>';
    h += '<div class="sm-field">場面：' + (f || '沒有天氣、場地、順風') + (r === 1 && c.S.first && c.S.first.length ? '<br>上場時：' + esc(c.S.first.map(function(x){ return x.t; }).join('；')) : '') + '</div>';
    h += '<div class="sm-main"><div class="sm-pt"><div class="sm-two sm-board">' + ['me', 'op'].map(function(k){ return '<div class="sm-side ' + k + '"><h4>' + SIDE[k] + '</h4>' + tile(c, id, k, 0) + tile(c, id, k, 1) + '<div class="sm-bench">' + benchTxt(c.S, k) + '</div></div>'; }).join('') + '</div></div>';
    if(!c.S.over){
      h += '<div class="sm-pl"><div class="sm-lh"><b>過程</b>' + foldBtn('l' + id, lshut) + '</div>' + (lshut ? '' : '<div class="sm-log sm-lr"><div class="lab me">我方</div><div class="lab op">對手</div>' + (logHtml(R.log) || '<div class="sm-ev mid">這回合沒有人動</div>') + '</div>') + '</div><div class="sm-pe"><div class="sm-sum">結果：' + esc(sumTxt(R)) + '</div>' + endHtml(R);
      ['me', 'op'].forEach(function(k){ (R.need ? R.need[k] : []).forEach(function(x){
        h += '<label class="calc-f" style="margin-top:6px"><span>' + SIDE[k] + '倒了一隻，補上</span><select class="calc-in" data-rep="' + id + '|' + k + '|' + x.slot + '">' + x.list.map(function(i){ return '<option value="' + i + '"' + (i === x.to ? ' selected' : '') + '>' + esc(K.spLabel(R.t[k].mons[i].sp)) + '</option>'; }).join('') + '</select></label>';
      }); });
      h += '</div></div><div class="sm-bar" style="margin:10px 0 0"><button type="button" class="calc-btn" data-worst="' + id + '">' + (WO[id] ? '收起最壞應對' : '對手最壞應對') + '</button>' + (last && !R.over ? '<button type="button" class="calc-btn" data-next="' + id + '">＋ 下一回合</button>' : '') + '</div>' + worstHtml(id, c);
    }else{ h += '</div>'; }
    return h + '</article>';
  }

  function teamHtml(k){
    var t = T.teams[k], h = '<div class="sm-side ' + k + '"><h4>' + SIDE[k] + '：' + esc(t.n) + '</h4><select class="calc-in" data-team="' + k + '" aria-label="' + SIDE[k] + '帶入隊伍"><option value="">帶入隊伍…</option>' + TEAMS.map(function(x, i){ return '<option value="' + i + '">' + esc(x.n) + '</option>'; }).join('') + '</select><div class="sm-six">';
    t.sets.forEach(function(s, i){
      var o = t.pick.indexOf(i);
      h += '<div class="sm-mon' + (o >= 0 ? ' on' : '') + '"><button type="button" class="p" data-pick="' + k + '|' + i + '" aria-pressed="' + (o >= 0) + '">' + (o >= 0 ? '<span class="no">' + (o < 2 ? '首' : '') + (o + 1) + '</span>' : '') + '<b>' + esc(K.spLabel(s.sp)) + '</b>' + esc(s.it ? K.itName(s.it) : '沒有道具') + '</button><button type="button" class="e" data-edit="' + k + '|' + i + '">' + (ED[k] === i ? '收起' : '改') + '</button></div>';
    });
    if(t.sets.length < 6){ h += '<div class="sm-mon"><button type="button" class="p" data-add="' + k + '"><b>＋ 加一隻</b></button></div>'; }
    h += '</div>';
    if(t.pick.length !== 4){ h += '<p class="note">現在選了 ' + t.pick.length + ' 隻，要選 4 隻（至少 2 隻才能推演）。</p>'; }
    if(ED[k] >= 0 && t.sets[ED[k]]){ h += edHtml(k, ED[k], t.sets[ED[k]]); }
    return h + '</div>';
  }
  function edHtml(k, i, s){
    var d = k + '|' + i, l = K.LEARN[s.sp] || K.LEARN[K.baseOf(s.sp)] || {}, ms = Object.keys(l).filter(function(m){ return MV[m]; }).sort(function(a, b){ return mvZh(a).localeCompare(mvZh(b), 'zh-Hant'); });
    var opts = function(cur){ var g = function(f){ return ms.concat(cur && ms.indexOf(cur) < 0 ? [cur] : []).filter(f).map(function(m){ return '<option value="' + esc(m) + '"' + (m === cur ? ' selected' : '') + '>' + esc(mvZh(m)) + (E.supported(m) ? '' : '（效果沒算）') + '</option>'; }).join(''); }; return '<option value="">（無）</option><optgroup label="攻擊">' + g(function(m){ return MV[m].c !== 'X'; }) + '</optgroup><optgroup label="變化招">' + g(function(m){ return MV[m].c === 'X'; }) + '</optgroup>'; };
    var h = '<div class="sm-ed" data-ed="' + d + '"><label class="calc-f"><span>寶可夢</span><input class="calc-in" data-es="sp" list="sm-sp" value="' + esc(K.spLabel(s.sp)) + '"></label><label class="calc-f"><span>帶入配置</span><select class="calc-in" data-es="preset">' + K.presetOptions(s.sp) + '</select></label>';
    h += '<label class="calc-f"><span>特性</span><select class="calc-in" data-es="ab">' + K.abilityOptions(s.sp, s.ab) + '</select></label><label class="calc-f"><span>道具</span><select class="calc-in" data-es="it">' + K.ITEM_OPTS + '</select></label><label class="calc-f w"><span>個性</span><select class="calc-in" data-es="na">' + K.NAT_OPTS + '</select></label>';
    [0, 1, 2, 3].forEach(function(j){ h += '<label class="calc-f"><span>招式 ' + (j + 1) + '</span><select class="calc-in" data-em="' + j + '">' + opts(s.mv[j]) + '</select></label>'; });
    h += '<div class="w sm-evs">' + K.STATS.map(function(x){ return '<label class="calc-f"><span>' + K.STAT_ZH[x] + '</span><input class="calc-in" type="number" min="0" max="32" data-ee="' + x + '" value="' + (s.ev[x] || 0) + '"></label>'; }).join('') + '</div><button type="button" class="calc-btn w" data-rm="' + d + '">拿掉這隻</button></div>';
    return h;
  }

  function mxHtml(ids){
    var idx = MX.at === 'full' ? -1 : MX.at === 'last' ? ids.length - 1 : Math.min(+MX.at, ids.length - 1);
    var base = idx >= 0 ? E.preview(calcOf(ids[idx]).S) : null;
    var S = E.init({me:T.teams.me.sets, op:T.teams.op.sets}, {mode:T.mode});
    S.f = base ? base.f : {we:'', wt:0, te:'', tt:0, tr:0}; S.log = [];
    ['me', 'op'].forEach(function(k){
      S.t[k].on = [-1, -1]; S.t[k].sc = base ? base.t[k].sc : {};
      S.t[k].mons = T.teams[k].sets.map(function(s, i){
        var o = base ? T.teams[k].pick.indexOf(i) : -1, m = o >= 0 ? base.t[k].mons[o] : E.mon(s, k, i);
        m = Object.assign({}, m, {i:i});
        if(m.megaSp && m.sp !== m.megaSp && !(base && base.t[k].mega)){ m.sp = m.megaSp; m.ab = K.GEN.species.get(K.C.toID(m.sp)).abilities[0] || m.ab; }
        return m;
      });
    });
    if(MX.we !== '*'){ S.f = Object.assign({}, S.f, {we:MX.we}); }
    if(MX.te !== '*'){ S.f = Object.assign({}, S.f, {te:MX.te}); }
    var A = S.t[MX.dir].mons, D = S.t[MX.dir === 'me' ? 'op' : 'me'].mons, sel = function(key, cur, list){ return '<select class="calc-in" data-mx="' + key + '">' + list.map(function(x){ return '<option value="' + x[0] + '"' + (String(cur) === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>'; };
    var h = '<div class="sm-bar" style="margin-top:8px"><label>方向' + sel('dir', MX.dir, [['me', '我打對手六隻'], ['op', '對手打我六隻']]) + '</label><label>時間點' + sel('at', MX.at, [['last', '最後一張卡開始時'], ['full', '全部滿血、沒場地']].concat(ids.map(function(x, i){ return [String(i), 'R' + (i + 1) + ' 開始時']; }))) + '</label><label>場地' + sel('te', MX.te, [['*', '照場面'], ['', '沒有']].concat(Object.keys(E.TERRAIN).map(function(x){ return [x, E.TERRAIN[x]]; }))) + '</label><label>天氣' + sel('we', MX.we, [['*', '照場面'], ['', '沒有']].concat(Object.keys(E.WEATHER).map(function(x){ return [x, E.WEATHER[x]]; }))) + '</label></div>';
    h += '<p class="note">數字是佔最大 HP 的百分比；綠色＝以現在的 HP 一定倒，黃色＝可能倒，灰底＝打兩下可能倒。標題寫「倒」的已經倒下，照滿血上色給你參考。打兩隻的招已打 75 折。能 Mega 的都當成已經 Mega。</p><div class="sm-mx"><table><thead><tr><th>招式</th>' + D.map(function(d){ return '<th>' + esc(K.spLabel(d.sp)) + '<br>' + (d.hp > 0 ? pc(d) + '%' : '倒') + '・速 ' + E.speed(S, d) + '</th>'; }).join('') + '</tr></thead><tbody>';
    A.forEach(function(a){
      h += '<tr class="a"><td colspan="' + (D.length + 1) + '">' + esc(K.spLabel(a.sp)) + '　速 ' + E.speed(S, a) + (a.hp > 0 ? '' : '（倒了）') + '</td></tr>';
      (a.set.mv || []).forEach(function(m){
        if(MV[m].c === 'X'){ return; }
        (m === 'Round' ? [0, 1] : [0]).forEach(function(rd){
          h += '<tr><td>' + esc(mvZh(m)) + (rd ? '（接唱）' : '') + '</td>' + D.map(function(d){
            try{
              var r = E.damage(S, a, d, m, {single:false, round:!!rd});
              var hp = d.hp > 0 ? d.hp : d.max;
              return '<td class="' + (!r.hi ? 'k0' : r.lo >= hp ? 'k1' : r.hi >= hp ? 'k2' : r.hi * 2 >= hp ? 'k3' : '') + '">' + (r.hi ? Math.floor(r.lo * 100 / d.max) + '～' + Math.floor(r.hi * 100 / d.max) + '%' : '無效') + '</td>';
            }catch(e){ return '<td class="k0">算不出</td>'; }
          }).join('') + '</tr>';
        });
      });
    });
    return h + '</tbody></table></div>';
  }

  function render(){
    memo = {};
    var ok = picked('me').length >= 2 && picked('op').length >= 2, h = '';
    h += '<datalist id="sm-sp">' + K.SP_LIST.map(function(n){ return '<option value="' + esc(K.spLabel(n)) + '">'; }).join('') + '</datalist>';
    h += '<div class="sm-bar"><label>算法<select class="calc-in" data-mode>' + Object.keys(MODE).map(function(x){ return '<option value="' + x + '"' + (x === T.mode ? ' selected' : '') + '>' + MODE[x] + '</option>'; }).join('') + '</select></label><button type="button" class="calc-btn" data-clear>回合清空</button><button type="button" class="calc-btn" data-foldall="1">全部收合</button><button type="button" class="calc-btn" data-foldall="0">全部展開</button></div>';
    h += '<details class="sm-box" data-o="team"' + (OPEN.team ? ' open' : '') + '><summary>隊伍（6 選 4，點的順序就是出場順序）</summary><div class="sm-two sm-teams" style="margin-top:8px">' + teamHtml('me') + teamHtml('op') + '</div></details>';
    if(!ok){ root.innerHTML = h + '<p class="note">兩邊都至少要選 2 隻。</p>'; save(); return; }
    var ids = path();
    try{
      var cards = ids.map(function(id, i){ return cardHtml(id, i + 1, i === ids.length - 1); }).join('<div class="sm-join"></div>');
      h += '<details class="sm-box" data-o="mx"' + (OPEN.mx ? ' open' : '') + '><summary>傷害總表：一眼看打六隻</summary>' + (OPEN.mx ? mxHtml(ids) : '') + '</details>' + cards;
    }catch(ex){ h += '<p class="note">推演出錯：' + esc(ex && ex.message || ex) + '。按「回合清空」重來。</p>'; }
    root.innerHTML = h;
    ['me', 'op'].forEach(function(k){
      var ed = root.querySelector('[data-ed^="' + k + '|"]'), s = ed && T.teams[k].sets[ED[k]];
      if(s){ ed.querySelector('[data-es="ab"]').value = s.ab; ed.querySelector('[data-es="it"]').value = s.it; ed.querySelector('[data-es="na"]').value = s.na; }
    });
    save();
  }
  function go(id){ var e = document.getElementById('sm-c' + id); if(e){ e.scrollIntoView({block:'start', behavior:'smooth'}); } }
  function wipe(){ T.fold = {}; T.nodes = {}; T.cur = {}; T.next = 1; WO = {}; addNode(0); }

  root.addEventListener('toggle', function(e){ var o = e.target.getAttribute && e.target.getAttribute('data-o'); if(o && OPEN[o] !== e.target.open){ OPEN[o] = e.target.open; if(o === 'mx'){ render(); } } }, true);
  root.addEventListener('change', function(e){
    var el = e.target, g = function(a){ return el.getAttribute(a); }, x, v;
    if(el.hasAttribute('data-mode')){ T.mode = el.value; WO = {}; }
    else if(g('data-team')){ if(!el.value){ return; } loadTeam(g('data-team'), +el.value); wipe(); }
    else if(g('data-act')){
      x = g('data-act').split('|'); v = el.value.split('|');
      T.nodes[x[0]].acts[x[1]][+x[2]] = v[0] === 'x' ? {k:'x'} : v[0] === 's' ? {k:'s', to:+v[1]} : {k:'m', m:v[1], t:v[2]};
      WO = {};
    }
    else if(g('data-to')){ x = g('data-to').split('|'); T.nodes[x[0]].acts[x[1]][+x[2]].to = +el.value; WO = {}; }
    else if(g('data-rep')){ x = g('data-rep').split('|'); T.nodes[x[0]].rep[x[1]][+x[2]] = +el.value; WO = {}; }
    else if(g('data-hp')){ x = g('data-hp').split('|'); v = parseFloat(el.value); if(v > 0){ T.nodes[x[0]].fix[x[1]] = Math.min(100, v); }else{ delete T.nodes[x[0]].fix[x[1]]; } WO = {}; }
    else if(g('data-mx')){ MX[g('data-mx')] = el.value; }
    else{
      var ed = el.closest('[data-ed]');
      if(!ed){ return; }
      x = ed.getAttribute('data-ed').split('|'); var s = T.teams[x[0]].sets[+x[1]], f = g('data-es');
      if(f === 'sp'){ v = K.findSpecies(el.value); if(v && v !== s.sp){ T.teams[x[0]].sets[+x[1]] = toSet(K.PRESET[K.firstPreset(v)] || {sp:v}); T.teams[x[0]].sets[+x[1]].sp = v; } }
      else if(f === 'preset'){ if(K.PRESET[el.value]){ T.teams[x[0]].sets[+x[1]] = toSet(K.PRESET[el.value]); } }
      else if(f){ s[f] = el.value; }
      else if(g('data-em') !== null){ s.mv[+g('data-em')] = el.value; s.mv = s.mv.filter(Boolean); }
      else if(g('data-ee')){ var o = K.STATS.reduce(function(a, q){ return a + (q === g('data-ee') ? 0 : s.ev[q] || 0); }, 0); s.ev[g('data-ee')] = Math.max(0, Math.min(32, 66 - o, parseInt(el.value, 10) || 0)); }
      WO = {};
    }
    render();
  });
  root.addEventListener('click', function(e){
    var b = e.target.closest('button'), g = function(a){ return b.getAttribute(a); }, x, t, id;
    if(!b){ return; }
    if(g('data-fold')){ T.fold[g('data-fold')] = !T.fold[g('data-fold')]; render(); return; }
    if(g('data-foldall')){ T.fold = {}; if(g('data-foldall') === '1'){ Object.keys(T.nodes).forEach(function(i){ T.fold['c' + i] = true; }); } render(); return; }
    if(b.hasAttribute('data-clear')){ wipe(); render(); return; }
    if(g('data-pick')){ x = g('data-pick').split('|'); t = T.teams[x[0]].pick; id = t.indexOf(+x[1]); if(id >= 0){ t.splice(id, 1); }else if(t.length < 4){ t.push(+x[1]); }else{ return; } wipe(); render(); return; }
    if(g('data-edit')){ x = g('data-edit').split('|'); ED[x[0]] = ED[x[0]] === +x[1] ? -1 : +x[1]; render(); return; }
    if(g('data-add')){ t = T.teams[g('data-add')]; t.sets.push(usual('Incineroar')); ED[g('data-add')] = t.sets.length - 1; render(); return; }
    if(g('data-rm')){ x = g('data-rm').split('|'); t = T.teams[x[0]]; if(t.sets.length <= 2){ return; } t.sets.splice(+x[1], 1); t.pick = t.pick.filter(function(i){ return i !== +x[1]; }).map(function(i){ return i > +x[1] ? i - 1 : i; }); ED[x[0]] = -1; wipe(); render(); return; }
    if(g('data-go')){ id = +g('data-go'); T.cur[T.nodes[id].p] = id; render(); return; }
    if(g('data-branch')){ id = +g('data-branch'); id = addNode(T.nodes[id].p, id); render(); go(id); return; }
    if(g('data-next')){ id = addNode(+g('data-next')); render(); go(id); return; }
    if(g('data-del')){ id = +g('data-del'); x = T.nodes[id].p; drop(id); delete T.cur[x]; if(!Object.keys(T.nodes).length){ addNode(0); } render(); return; }
    if(g('data-worst')){ id = +g('data-worst'); if(WO[id]){ delete WO[id]; }else{ x = calcOf(id); WO[id] = E.worst(x.S, x.real.me, 5); } render(); return; }
    if(g('data-wb')){ x = g('data-wb').split('|'); t = WO[x[0]].list[+x[1]].acts; id = addNode(T.nodes[x[0]].p, +x[0]); T.nodes[id].acts.op = t.map(function(a){ return a || null; }); render(); go(id); }
  });
  load();
  render();
  window.BattleSim = {engine:E, state:function(){ return T; }, path:path, calc:calcOf};
})();
