window.initPickView = function () {
  'use strict';
  var D = window.PICK_DATA;
  var root = document.getElementById('panel-picks');
  if (!D || !root || root.getAttribute('data-ready')) return;
  root.setAttribute('data-ready', '1');
  function $(id) { return document.getElementById(id); }
  var TAGS = [
    ['戲法空間', '5 回合內速度慢的先動，適合帶慢又硬的打手'],
    ['順風', '4 回合內我方速度翻倍'],
    ['晴天', '火招 1.5 倍、葉綠素速度翻倍；Mega 噴火龍 Y、煤炭龜會開'],
    ['雨天', '水招 1.5 倍、悠遊自如速度翻倍；大嘴鷗、蚊香蛙皇會開'],
    ['沙暴', '岩石系特防 1.5 倍、撥沙速度翻倍；班基拉斯、河馬獸會開'],
    ['降雪', '冰系防禦 1.5 倍、暴風雪必中；阿羅拉九尾、暴雪王、Mega 雪妖女會開'],
    ['精神場地', '地面上的寶可夢不會被先制招打、超能力招變強；愛管侍會開'],
    ['青草場地', '草招變強、每回合回一點血、青草滑梯變先制；轟擂金剛猩會開'],
    ['電氣場地', '電招變強；Mega 雷丘 X 會開'],
    ['滅歌', '聽到的寶可夢 3 回合後倒下，換下場就解除；Mega 耿鬼的踩影讓對手換不掉'],
    ['極光幕', '下雪時才能開，5 回合內我方受到的傷害變少'],
    ['雙牆', '長毛巨魔用惡作劇之心先開光牆和反射壁']
  ];
  var LBL = ['HP', '攻擊', '防禦', '特攻', '特防', '速度'];
  var FKEY = 'champ-pick-fav-v1';
  var tour = {};
  D.meta.tours.forEach(function (t) { tour[t.id] = t; });

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function loadFav() { try { return JSON.parse(localStorage.getItem(FKEY) || '[]'); } catch (e) { return []; } }
  function saveFav() { try { localStorage.setItem(FKEY, JSON.stringify(Array.from(fav))); } catch (e) { } }
  var fav = new Set(loadFav());

  var state = { own: { 6: true, 5: true, 4: true }, tags: new Set(), rank: 0, mega: '', guide: '', q: '', sheet: false, fav: false, sort: 'own' };
  var gById = {};
  D.groups.forEach(function (g) { gById[g.id] = g; });

  function placeText(t) { return (t.r === 1 ? '冠軍' : '第 ' + t.r + ' 名') + '・' + tour[t.t].zh; }
  function bestCmp(a, b) { return (a.r - b.r) || (tour[b.t].players - tour[a.t].players); }

  var own6 = D.groups.filter(function (g) { return g.own === 6; }).length;
  $('tp-lead').textContent = '9 場 M-C 正式賽裡，你有 4 隻以上的比賽隊伍共 ' + D.meta.qualified + ' 隊，相同六隻合併後 ' + D.meta.groups + ' 組，其中六隻你全都有的 ' + own6 + ' 組。按 ☆ 收藏，挑完按「複製收藏清單」貼給我。';
  $('tp-sub').textContent = 'Pokémon Champions 雙打（M-C 規則）・' + D.meta.tours.length + ' 場正式賽・整理日 ' + D.meta.built;
  $('tp-smogon').textContent = D.meta.smogon + '，分數 ' + D.meta.smogonCut + ' 以上';

  $('tp-tour-body').innerHTML = D.meta.tours.map(function (t, i) {
    return '<tr><td class="num">' + (i + 1) + '</td><td>' + esc(t.zh) + '</td><td class="nowrap">' + esc(t.date) + '</td><td class="num">' + t.players.toLocaleString() + '</td><td class="num">' + t.teams + '</td></tr>';
  }).join('');

  $('tp-tag-body').innerHTML = TAGS.map(function (tg, i) {
    var gs = D.groups.filter(function (g) { return g.tags.indexOf(tg[0]) >= 0; });
    var best = null;
    gs.forEach(function (g) { if (!best || bestCmp(g.teams[0], best) < 0) best = g.teams[0]; });
    var n6 = gs.filter(function (g) { return g.own === 6; }).length;
    return '<tr><td class="num">' + (i + 1) + '</td><td class="nowrap"><button type="button" class="tp-linkbtn" data-tagjump="' + esc(tg[0]) + '">' + esc(tg[0]) + '</button></td><td>' + esc(tg[1]) + '</td><td class="num">' + gs.length + '</td><td class="num">' + n6 + '</td><td class="nowrap">' + (best ? esc(placeText(best)) : '－') + '</td></tr>';
  }).join('');

  $('tp-f-own').innerHTML = [6, 5, 4].map(function (n) {
    return '<button type="button" class="tp-fbtn" data-own="' + n + '" aria-pressed="true">' + n + ' 隻</button> ';
  }).join('');
  $('tp-f-tags').innerHTML = TAGS.map(function (tg) {
    return '<button type="button" class="tp-fbtn" data-tag="' + esc(tg[0]) + '" aria-pressed="false">' + esc(tg[0]) + '</button> ';
  }).join('');
  var megaCount = {};
  D.groups.forEach(function (g) { g.megas.forEach(function (m) { megaCount[m] = (megaCount[m] || 0) + 1; }); });
  var megaSel = $('tp-f-mega');
  Object.keys(megaCount).sort(function (a, b) { return megaCount[b] - megaCount[a]; }).forEach(function (m) {
    var o = document.createElement('option');
    o.value = m;
    o.textContent = m + '（' + megaCount[m] + ' 組）';
    megaSel.appendChild(o);
  });

  function passes(g) {
    if (!state.own[g.own]) return false;
    if (state.rank && g.teams[0].r > state.rank) return false;
    var ok = true;
    state.tags.forEach(function (t) { if (g.tags.indexOf(t) < 0) ok = false; });
    if (!ok) return false;
    if (state.mega && g.megas.indexOf(state.mega) < 0) return false;
    if (state.guide === 'new' && g.guide && g.guide.d === 0) return false;
    if (state.guide === 'guide' && !g.guide) return false;
    if (state.sheet && !g.sheet) return false;
    if (state.fav && !fav.has(g.key)) return false;
    if (state.q) {
      var terms = qTerms(state.q);
      for (var i = 0; i < terms.length; i++) {
        var hit = g.mons.some(function (m) { return norm(m.z).indexOf(terms[i]) >= 0; });
        if (!hit) return false;
      }
    }
    return true;
  }

  function norm(s) { return String(s).replace(/\s+/g, '').toLowerCase(); }
  function qTerms(q) {
    var raw = q.split(/[\s、，,]+/).filter(Boolean), out = [];
    for (var i = 0; i < raw.length; i++) {
      var t = raw[i];
      if (/^[xyz]$/i.test(t) && out.length) { out[out.length - 1] += norm(t); continue; }
      if (/^mega$/i.test(t) && i + 1 < raw.length) t += raw[++i];
      out.push(norm(t));
    }
    return out;
  }

  function monChip(m) {
    var cls = 'tp-chip' + (m.own ? '' : ' miss') + (m.mega ? ' mg' : '');
    return '<span class="' + cls + '">' + esc(m.z) + (m.own ? '' : '<small>缺</small>') + '</span>';
  }

  function rowHtml(g) {
    var t0 = g.teams[0];
    var isFav = fav.has(g.key);
    var ownCls = g.own === 6 ? 'good' : (g.own === 5 ? 'mid' : '');
    var h = '<article class="tp-row' + (isFav ? ' fav' : '') + '" data-id="' + g.id + '">';
    h += '<div class="tp-row-top">';
    h += '<button type="button" class="tp-star" data-fav="' + g.id + '" aria-pressed="' + isFav + '" aria-label="收藏 #' + g.id + '">' + (isFav ? '★' : '☆') + '</button>';
    h += '<span class="tp-gid">#' + g.id + '</span>';
    h += '<span class="tag ' + ownCls + '">你有 ' + g.own + ' 隻</span>';
    h += '<span class="tp-place">' + esc(placeText(t0)) + '</span>';
    if (g.size > 1) h += '<span class="tag">同樣六隻 ' + g.size + ' 隊</span>';
    if (g.guide) h += '<span class="tag ' + (g.guide.d === 0 ? 'bad' : 'mid') + '">' + (g.guide.d === 0 ? '攻略已有：' : '跟攻略差 1 隻：') + esc(g.guide.n) + '</span>';
    g.tags.forEach(function (t) { h += '<span class="tag tg">' + esc(t) + '</span>'; });
    h += '</div>';
    h += '<div class="tp-chips">' + g.mons.map(monChip).join('') + '</div>';
    h += '<button type="button" class="tp-more" data-more="' + g.id + '" aria-expanded="false">看配招</button>';
    h += '<div class="tp-detail" hidden></div>';
    h += '</article>';
    return h;
  }

  function spreadText(sp) {
    if (!sp) return '沒有天梯資料';
    return sp.v.map(function (v, i) { return v ? LBL[i] + ' ' + v : ''; }).filter(Boolean).join('／');
  }

  function monCard(m, fromSheet) {
    var s = fromSheet ? m.s : D.common[m.b];
    var h = '<div class="tp-mon"><div class="tp-mon-head"><b>' + esc(fromSheet ? m.z : (s ? s.f : m.z)) + '</b>';
    if (!m.own) h += '<span class="tag bad">你沒有</span>';
    h += '</div>';
    if (!s) return h + '<p class="note">沒有天梯配招資料</p></div>';
    h += '<dl class="tp-set">';
    h += '<dt>道具</dt><dd>' + esc(s.it || '－') + '</dd>';
    h += '<dt>特性</dt><dd>' + esc(s.ab || '－') + (s.mab ? '（Mega 後：' + esc(s.mab) + '）' : '') + '</dd>';
    h += '<dt>個性</dt><dd>' + esc(s.nat || '－') + '</dd>';
    var spNote = '';
    if (s.sp) spNote = fromSheet ? (s.sp.m ? '（天梯同個性最常見，' + s.sp.p + '%）' : '（天梯沒有同個性的，參考用）') : '（天梯 ' + s.sp.p + '%）';
    h += '<dt>配點</dt><dd>' + esc(spreadText(s.sp)) + '<span class="note">' + esc(spNote) + '</span></dd>';
    h += '<dt>招式</dt><dd class="tp-mv">' + (s.mv || []).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</dd>';
    h += '</dl></div>';
    return h;
  }

  function detailHtml(g) {
    var fromSheet = !!g.sheet;
    var h = '<p class="tp-src note">' + (fromSheet ? '配招：選手實際用的（' + esc(placeText(g.teams.filter(function (t) { return t.s; })[0])) + '）；配點：天梯最常見' : '這組沒有隊伍頁，配招、配點都是天梯最常見的') + '</p>';
    var megaN = g.mons.filter(function (m) { return m.mega; }).length;
    if (megaN > 1) h += '<p class="tp-src note">這隊帶 ' + megaN + ' 顆進化石，每場只能讓一隻 Mega，看對手決定。</p>';
    h += '<div class="tp-mons">' + g.mons.map(function (m) { return monCard(m, fromSheet && !!m.s); }).join('') + '</div>';
    h += '<div class="tp-teams"><b>同樣六隻的隊伍（' + g.size + ' 隊）</b><ul>';
    g.teams.forEach(function (t) {
      h += '<li>' + esc(placeText(t)) + '・' + esc(t.p) + (t.c ? '（' + esc(t.c) + '）' : '') + (t.tid ? '　<a href="https://limitlessvgc.com/teams/' + encodeURIComponent(t.tid) + '" target="_blank" rel="noopener">隊伍頁</a>' : '') + '</li>';
    });
    h += '</ul></div>';
    return h;
  }

  function sortGroups(list) {
    var by = {
      own: function (a, b) { return (b.own - a.own) || bestCmp(a.teams[0], b.teams[0]) || (b.size - a.size); },
      rank: function (a, b) { return bestCmp(a.teams[0], b.teams[0]) || (b.own - a.own) || (b.size - a.size); },
      size: function (a, b) { return (b.size - a.size) || (b.own - a.own) || bestCmp(a.teams[0], b.teams[0]); }
    }[state.sort];
    return list.slice().sort(by);
  }

  function render() {
    var list = sortGroups(D.groups.filter(passes));
    $('tp-count').textContent = '顯示 ' + list.length + ' 組（共 ' + D.groups.length + ' 組）';
    $('tp-list').innerHTML = list.length ? list.map(rowHtml).join('') : '<p class="tp-empty">沒有符合的隊伍，放寬一下條件。</p>';
    $('tp-fav-count').textContent = '已收藏 ' + fav.size + ' 組';
  }

  $('tp-f-own').addEventListener('click', function (e) {
    var b = e.target.closest('[data-own]');
    if (!b) return;
    var n = b.getAttribute('data-own');
    state.own[n] = !state.own[n];
    b.setAttribute('aria-pressed', String(state.own[n]));
    render();
  });
  function setTagButtons() {
    Array.prototype.forEach.call(root.querySelectorAll('[data-tag]'), function (b) {
      b.setAttribute('aria-pressed', String(state.tags.has(b.getAttribute('data-tag'))));
    });
  }
  $('tp-f-tags').addEventListener('click', function (e) {
    var b = e.target.closest('[data-tag]');
    if (!b) return;
    var t = b.getAttribute('data-tag');
    if (state.tags.has(t)) state.tags.delete(t); else state.tags.add(t);
    setTagButtons();
    render();
  });
  $('tp-f-tags-clear').addEventListener('click', function () { state.tags.clear(); setTagButtons(); render(); });
  $('tp-tag-body').addEventListener('click', function (e) {
    var b = e.target.closest('[data-tagjump]');
    if (!b) return;
    state.tags = new Set([b.getAttribute('data-tagjump')]);
    setTagButtons();
    render();
    openFold('list'); $('tp-sec-list').scrollIntoView({ behavior: 'smooth' });
  });
  $('tp-f-rank').addEventListener('change', function (e) { state.rank = +e.target.value; render(); });
  $('tp-f-mega').addEventListener('change', function (e) { state.mega = e.target.value; render(); });
  $('tp-f-guide').addEventListener('change', function (e) { state.guide = e.target.value; render(); });
  $('tp-f-sort').addEventListener('change', function (e) { state.sort = e.target.value; render(); });
  $('tp-f-sheet').addEventListener('change', function (e) { state.sheet = e.target.checked; render(); });
  $('tp-f-fav').addEventListener('change', function (e) { state.fav = e.target.checked; render(); });
  var qTimer = null;
  $('tp-f-q').addEventListener('input', function (e) {
    clearTimeout(qTimer);
    var v = e.target.value.trim();
    qTimer = setTimeout(function () { state.q = v; render(); }, 200);
  });

  $('tp-list').addEventListener('click', function (e) {
    var star = e.target.closest('[data-fav]');
    if (star) {
      var g = gById[star.getAttribute('data-fav')];
      if (fav.has(g.key)) fav.delete(g.key); else fav.add(g.key);
      saveFav();
      var on = fav.has(g.key);
      star.setAttribute('aria-pressed', String(on));
      star.textContent = on ? '★' : '☆';
      star.closest('.tp-row').classList.toggle('fav', on);
      $('tp-fav-count').textContent = '已收藏 ' + fav.size + ' 組';
      return;
    }
    var more = e.target.closest('[data-more]');
    if (more) {
      var row = more.closest('.tp-row');
      var det = row.querySelector('.tp-detail');
      var open = det.hidden;
      if (open && !det.innerHTML) det.innerHTML = detailHtml(gById[more.getAttribute('data-more')]);
      det.hidden = !open;
      more.setAttribute('aria-expanded', String(open));
      more.textContent = open ? '收起配招' : '看配招';
    }
  });

  var RK = { kind: 'all', sort: 't8', own: false, all: false };
  function rkRate(e) { return e.n ? e.t8 / e.n : 0; }
  function rkRender() {
    var list = (D.monRank || []).filter(function (e) {
      if (RK.own && !e.own) return false;
      if (RK.kind === 'mega' && !e.mega) return false;
      if (RK.kind === 'nomega' && e.mega) return false;
      if (RK.sort === 'rate' && e.n < 10) return false;
      return true;
    });
    var by = {
      t8: function (a, b) { return (b.t8 - a.t8) || (b.t32 - a.t32) || (b.n - a.n); },
      w: function (a, b) { return (b.w - a.w) || (b.t8 - a.t8) || (b.n - a.n); },
      t32: function (a, b) { return (b.t32 - a.t32) || (b.t8 - a.t8) || (b.n - a.n); },
      n: function (a, b) { return (b.n - a.n) || (b.t8 - a.t8); },
      rate: function (a, b) { return (rkRate(b) - rkRate(a)) || (b.n - a.n); }
    }[RK.sort];
    list = list.slice().sort(by);
    var shown = RK.all ? list : list.slice(0, 30);
    $('tp-rk-body').innerHTML = shown.map(function (e, i) {
      var q = e.z;
      return '<tr><td class="num">' + (i + 1) + '</td><td><button type="button" class="tp-linkbtn" data-rkq="' + esc(q) + '">' + esc(e.z) + '</button>' + (e.own ? ' <span class="tag good">你有</span>' : '') + '</td><td class="num">' + e.n + '</td><td class="num">' + e.t8 + '</td><td class="num">' + (e.n ? (rkRate(e) * 100).toFixed(1) + '%' : '－') + '</td><td class="num">' + e.t32 + '</td><td class="num">' + e.w + '</td><td class="nowrap">' + esc(placeText(e.best)) + '</td></tr>';
    }).join('') || '<tr><td colspan="8" class="tp-empty">沒有符合的寶可夢。</td></tr>';
    $('tp-rk-all').textContent = RK.all ? '只顯示前 30' : '顯示全部（' + list.length + ' 種）';
    $('tp-rk-note').textContent = '統計 9 場比賽全部 ' + D.meta.total + ' 隊公開名單（不只你有 4 隻以上的），每場只有前段選手公開隊伍；所有隊伍平均有 ' + (D.meta.t8rate * 100).toFixed(1) + '% 進前 8。Mega 形態分開算；帶兩顆進化石的隊伍兩隻都算 Mega（看不到每場是誰 Mega）。點名字會在隊伍清單找有牠的組。';
  }
  $('tp-rk-kind').addEventListener('change', function (e) { RK.kind = e.target.value; rkRender(); });
  $('tp-rk-sort').addEventListener('change', function (e) { RK.sort = e.target.value; rkRender(); });
  $('tp-rk-own').addEventListener('change', function (e) { RK.own = e.target.checked; rkRender(); });
  $('tp-rk-all').addEventListener('click', function () { RK.all = !RK.all; rkRender(); });
  $('tp-rk-body').addEventListener('click', function (e) {
    var b = e.target.closest('[data-rkq]');
    if (!b) return;
    var q = b.getAttribute('data-rkq');
    $('tp-f-q').value = q;
    state.q = q;
    render();
    openFold('list'); $('tp-sec-list').scrollIntoView({ behavior: 'smooth' });
  });
  rkRender();

  $('tp-copy-fav').addEventListener('click', function () {
    var msg = $('tp-copy-msg');
    var picked = D.groups.filter(function (g) { return fav.has(g.key); });
    if (!picked.length) { msg.textContent = '還沒有收藏'; return; }
    var text = picked.map(function (g) {
      return '#' + g.id + ' ' + placeText(g.teams[0]) + '：' + g.mons.map(function (m) { return m.z; }).join('、') + '（你有 ' + g.own + ' 隻）';
    }).join('\n');
    function done() { msg.textContent = '已複製 ' + picked.length + ' 組'; }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { msg.textContent = '複製失敗'; }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else {
      fallback();
    }
  });

  var FOLD = 'champ-pick-fold-v1';
  var folded = {};
  try { folded = JSON.parse(localStorage.getItem(FOLD) || '{}') || {}; } catch (e) { folded = {}; }
  Array.prototype.forEach.call(root.querySelectorAll('details.tp-fold[data-fold]'), function (d) {
    var k = d.getAttribute('data-fold');
    if (folded[k]) d.open = false;
    d.addEventListener('toggle', function () {
      folded[k] = !d.open;
      try { localStorage.setItem(FOLD, JSON.stringify(folded)); } catch (e) { }
    });
  });
  function openFold(k) {
    var d = root.querySelector('details.tp-fold[data-fold="' + k + '"]');
    if (d) d.open = true;
  }

  $('tp-loading').hidden = true;
  $('tp-body').hidden = false;
  render();
};
