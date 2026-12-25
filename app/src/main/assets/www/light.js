/* 말씀 화면 네 가지(A·B·C·D)를 그리는 곳.
   화면은 가로 390을 기준으로 그리고, 휴대폰 크기에 맞춰 통째로 늘리거나 줄인다. */
var LIGHT = (function () {
  'use strict';

  var BOOK = ['마태복음', '마가복음', '누가복음', '요한복음'];
  var FONT = '"Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';

  // S: 글자 크기 다섯 단계, cy: 빛이 머무는 높이, seen: 말씀이 다 펼쳐지는 때(ms)
  var SCENES = {
    A: { name: '말씀을 비추는 빛', S: [20, 23, 26, 28, 30], cy: 412, seen: 4900 },
    B: { name: '펼쳐지는 빛', S: [18, 21, 24, 26, 28], cy: 412, seen: 4900 },
    C: { name: '창으로 든 빛', S: [20, 23, 26, 27.5, 29], cy: 403, seen: 6300 },
    D: { name: '갈릴리의 새벽', S: [19, 21, 23, 25, 27], cy: 350, seen: 5100 }
  };

  var esc = function (s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var px = function (n) { return n.toFixed(1) + 'px'; };

  /* ---------- 줄 나누기 ---------- */
  var ctx = document.createElement('canvas').getContext('2d');
  function wid(t, weight) { ctx.font = weight + ' 100px ' + FONT; return ctx.measureText(t).width / 100 - 0.015 * t.length; }

  // 두 낱말 사이에서 줄을 바꾸기 나쁜 정도. 뜻이 끝나는 곳에서는 오히려 점수를 준다.
  function pen(a, b) {
    var p = 0;
    if (/^(자|것|때|수|줄|바|데|곳|뿐|번|중|만|이)(는|은|가|이|를|을|의|도|만|에|에게|에서|마다|들|들아|들은|들이|들을|들의|니|니라|라|요|까지|로|와|과|든지|인|며)*$/.test(b)) p += 0.4;
    if (/^(이|그|저|내|네|또|다|곧|온|한|두|세|참|더|못|안|제|첫|각|모든|너의|나의|너희|우리|오직|만일|어느|무슨|어찌|서로|무릇|이런|그런|다른)$/.test(a)) return p + 0.35;
    if (/의$/.test(a)) p += 0.25;
    if (/[을를]$/.test(a)) p += 0.14;
    if (/지$/.test(a) && /^(아니|못|말|않)/.test(b)) p += 0.4;
    if (/(수|줄|바)$/.test(a) && /^(있|없|알|모르)/.test(b)) p += 0.4;
    if (/[여어아]$/.test(a) && /^(주|버리|가|오|있|두)/.test(b)) p += 0.2;
    if (/(자|것|나|너희|저희|우리|그|이|저|사람|아들|아버지|인자|하나님|인생|때에|데|곳에|안에|밖에|앞에)(는|은)$/.test(a)) p -= 0.06;
    else if (/[는은던]$/.test(a)) p += 0.14;
    if (/(니|면|매|되|나|즉|든지|거든|거늘|라|냐|다|뇨|까|요|며|고|하사|시사|,)$/.test(a)) p -= 0.24;
    else if (/(여|서|야|아|자)$/.test(a)) p -= 0.08;
    return p;
  }
  function brk(t, W, weight, k) {
    var w = t.split(' '), n = w.length, sp = wid(' ', weight) * k, ww = w.map(function (x) { return wid(x, weight) * k; });
    var cost = [0], from = [0], i, j, L, c;
    for (j = 1; j <= n; j++) {
      cost[j] = 1e9; L = -sp;
      for (i = j; i >= 1; i--) {
        L += ww[i - 1] + sp;
        if (L > W && i < j) break;
        c = cost[i - 1] + Math.pow((W - L) / W, 2) + 0.04 + (j < n ? pen(w[j - 1], w[j]) : 0);
        if (c < cost[j]) { cost[j] = c; from[j] = i - 1; }
      }
    }
    // out.q: 줄을 바꾼 자리가 얼마나 어색한지 (작을수록 자연스럽다)
    var out = [], q = 0;
    for (j = n; j > 0; j = from[j]) { out.unshift(w.slice(from[j], j).join(' ')); if (j < n) q += pen(w[j - 1], w[j]); }
    out.q = out.length > 1 ? q / (out.length - 1) : -0.1;
    return out;
  }

  /* ---------- 한 절을 줄로 펴고 빛의 크기를 정하기 (길이 단위는 글자 크기 em) ---------- */
  function blocks(v) {
    var b = [];
    v[3].split('|').forEach(function (t, i) { if (t) b.push({ k: i % 2 ? 'w' : 'n', t: t }); });
    b.push({ k: 'r', t: BOOK[v[0]] + ' ' + v[1] + '장 ' + v[2] + '절' });
    return b;
  }
  function lay(bs, W, cap, head) {
    var rows = [], y = head, prev = '', q = 0, m = 0, rag = 0, wm;
    bs.forEach(function (b) {
      var word = b.k === 'w', k = word ? 1 : cap, lh = word ? 1.6 : 1.5 * cap, ls;
      if (prev) y += b.k === 'r' ? 0.62 : 0.3;
      ls = brk(b.t, word ? W : Math.max(W * 0.92, 7), word ? 500 : 400, k);
      if (word) { q += ls.q * ls.length; m += ls.length; }
      ls.forEach(function (t) {
        rows.push({ t: t, k: b.k, s: k, lh: lh, hw: wid(t, word ? 500 : 400) * k / 2, y: y + lh / 2 });
        y += lh;
      });
      prev = b.k;
    });
    rows.forEach(function (r) { r.y -= y / 2; });
    wm = Math.max.apply(null, rows.map(function (r) { return r.hw * 2; }));
    rows.forEach(function (r) { if (r.k === 'w') rag += Math.pow(1 - r.hw * 2 / wm, 2) / m; });
    return { rows: rows, h: y, w: wm, bad: q / m * 5 + rag * 3 };
  }
  // 모든 줄을 감싸는 타원. at, bt 는 가로·세로 반지름
  function oval(L, S, amax, bmax) {
    var best = null, r, a, f, s;
    for (r = 0.8; r <= 1.76; r += 0.05) {
      a = 3.5;
      L.rows.forEach(function (q) { a = Math.max(a, Math.hypot(q.hw + 0.1, (Math.abs(q.y) + q.s * 0.36) / r)); });
      f = Math.min(1, amax / (a * S), bmax / (a * r * S));
      s = -Math.abs(Math.log(r / 1.2)) * 0.8 - a * a * r * 0.004;
      if (!best || f * 10 + s > best.s) best = { s: f * 10 + s, f: f, at: a, bt: a * r, shape: s };
    }
    return best;
  }
  var memo = {};
  function plan(v, id, lv, H, tone) {
    var sc = SCENES[id], S4 = sc.S[4], bs = blocks(v), head = tone === 'window' && id !== 'C' ? HEAD : 0, key = [v[0], v[1], v[2], id, Math.round(H), head].join(), m = memo[key], W, L, o, s, f, cap;
    var cy = sc.cy * H / 844, amax = 178, bmax = Math.min(214, cy - (H < 720 ? 92 : 128), H - 176 - cy);
    if (!m) {
      cap = 0.577;
      for (var turn = 0; turn < 2; turn++) {
        m = null;
        for (W = 5; W <= 17; W += 0.25) {
          L = lay(bs, W, cap, head);
          if (id === 'C') { f = Math.min(1, 292 / (L.w * S4), 340 / (L.h * S4)); s = f * 7 - Math.abs(Math.log(L.h / L.w)) * 0.3 - L.bad; }
          else { o = oval(L, S4, amax, bmax); f = o.f; s = f * 7 + o.shape - L.bad; }
          if (!m || s > m.s) m = { s: s, f: f, W: W };
        }
        cap = Math.max(0.577, 13 / (S4 * m.f));
      }
      memo[key] = m;
    }
    var fs = Math.max(15, sc.S[lv] * m.f);
    L = lay(bs, m.W, Math.max(0.577, 13 / fs), head);
    o = id === 'C' ? null : oval(L, 1, 1e9, 1e9);
    return { rows: L.rows, h: L.h * fs, head: head * fs, fs: fs, cy: cy, at: o && o.at * fs, bt: o && o.bt * fs, W: m.W };
  }

  /* ---------- 빛살 무늬 (늘 같은 모양이 나오도록 정해진 수에서 만든다) ---------- */
  function seeded(n) { return function () { n = (n * 16807) % 2147483647; return n / 2147483647; }; }
  function stops(seed, count, span, lo, hi, amin, amax, rgb, unit) {
    var r = seeded(seed), out = [], step = span / count, i, c, w, a;
    for (i = 0; i < count; i++) {
      c = step * (i + 0.3 + r() * 0.4); w = lo + r() * (hi - lo); a = amin + r() * r() * (amax - amin);
      out.push('rgba(' + rgb + ',0) ' + (c - w).toFixed(2) + unit, 'rgba(' + rgb + ',' + a.toFixed(2) + ') ' + c.toFixed(2) + unit, 'rgba(' + rgb + ',0) ' + (c + w).toFixed(2) + unit);
    }
    return out.join(',');
  }
  var RAYS = {}, VEIL = {};
  ['white', 'window'].forEach(function (t) {
    var c = t === 'white' ? '255,250,240' : '255,224,166';
    RAYS[t] = 'conic-gradient(from 0deg,' + stops(77, 30, 360, 1.4, 5.8, 0.04, 0.2, c, 'deg') + ')';
    VEIL[t] = 'linear-gradient(to right,' + stops(31, 58, 100, 0.25, 0.8, 0.1, 0.6, t === 'white' ? '255,236,202' : '255,214,146', '%') + ')';
  });

  /* ---------- 색감: 하얀 빛 / 창빛 ---------- */
  var INK = {
    white: { word: '#14110B', cap: '#4A4740', shadow: 'none' },
    window: { word: '#2A1A08', cap: '#4F3711', shadow: '-1px 1px 0 rgba(255,250,234,.8)' }
  };
  // 빛이 가장자리로 갈수록 스러지는 정도 [반지름 %, 진하기]
  var FALL = {
    A: [[64, 1], [69, 0.96], [74, 0.86], [79, 0.69], [84, 0.49], [89, 0.29], [94, 0.13], [98, 0.035], [100, 0]],
    B: [[46, 1], [52, 0.97], [58, 0.89], [64, 0.76], [70, 0.6], [76, 0.44], [82, 0.29], [88, 0.17], [94, 0.075], [100, 0]]
  };
  var CORE = {
    A: 'radial-gradient(closest-side,#FFFFFF 64%,rgba(255,255,255,.96) 69%,rgba(255,254,251,.86) 74%,rgba(255,252,246,.69) 79%,rgba(255,250,241,.49) 84%,rgba(255,247,235,.29) 89%,rgba(255,244,229,.13) 94%,rgba(255,242,224,.035) 98%,rgba(255,240,220,0) 100%)',
    B: 'radial-gradient(closest-side,#FFFFFF 46%,rgba(255,255,253,.97) 52%,rgba(255,253,247,.89) 58%,rgba(255,249,236,.76) 64%,rgba(255,243,220,.6) 70%,rgba(255,234,199,.44) 76%,rgba(255,222,174,.29) 82%,rgba(250,206,146,.17) 88%,rgba(236,186,120,.075) 94%,rgba(220,168,100,0) 100%)'
  };
  function maskOf(k) {
    return 'radial-gradient(closest-side,' + FALL[k].map(function (s) { return 'rgba(0,0,0,' + s[1] + ') ' + s[0] + '%'; }).join(',') + ')';
  }
  // 한가운데(cx, cy)를 기준으로 가로 2a, 세로 2b 인 상자
  function box(a, b, cy, css, inner, cls) {
    return '<div aria-hidden="true"' + (cls ? ' class="' + cls + '"' : '') + ' style="position:absolute;left:' + px(195 - a) + ';top:' + px(cy - b) + ';width:' + px(a * 2) + ';height:' + px(b * 2) + ';' + css + '">' + (inner || '') + '</div>';
  }
  // 창빛에 드리우는 반듯한 십자가 그림자. 가로대는 말씀 바로 위에 놓아 글자를 가리지 않는다
  var HEAD = 1.5;                                  // 가로대가 놓일 자리(글자 크기의 배수)
  function cross(p, a, b) {
    var bar = p.at * 0.15, y = (p.rows[0].y - p.rows[0].lh / 2 - 0.5) * p.fs;
    var ink = 'rgba(70,40,12,0),rgb(70,40,12) 30%,rgb(70,40,12) 70%,rgba(70,40,12,0)';
    var beam = function (x, y, w, h, across, along) {
      var m = 'linear-gradient(to ' + along + ',transparent,#000 8%,#000 92%,transparent)';
      return '<div style="position:absolute;left:' + px(x) + ';top:' + px(y) + ';width:' + px(w) + ';height:' + px(h) + ';background:linear-gradient(to ' + across + ',' + ink + ');-webkit-mask-image:' + m + ';mask-image:' + m + '"></div>';
    };
    return '<div class="cross" style="position:absolute;left:0;top:0;right:0;bottom:0;opacity:.34">' +
      beam(a - bar / 2, b - p.bt * 1.16, bar, p.bt * 2.32, 'right', 'bottom') +
      beam(a - p.at * 0.74, b + y - bar / 2, p.at * 1.48, bar, 'bottom', 'right') + '</div>';
  }
  // 창빛: C 화면의 흙벽과 따스한 빛을 A·B·D 의 빛 모양 안에 옮기고 십자가 그림자를 드리운다
  function windowLight(p, a, b, cy, fall, anim) {
    var x = 195 - a, y = cy - b, m = maskOf(fall);
    return box(a, b, cy, 'overflow:hidden;-webkit-mask-image:' + m + ';mask-image:' + m + ';' + anim,
      '<div class="wall" style="position:absolute;left:0;top:0;right:0;bottom:0;background-position:' + px(-x) + ' ' + px(-y) + ';background-color:#FFDF9F;background-blend-mode:multiply"></div>' +
      '<div style="position:absolute;left:0;top:0;right:0;bottom:0;background:linear-gradient(205deg,rgba(255,251,236,.88) 18%,rgba(255,240,205,.42) 50%,rgba(214,150,76,.26) 88%)"></div>' +
      cross(p, a, b), 'lit');
  }
  var WARM = 'radial-gradient(closest-side,rgba(255,196,112,.44) 30%,rgba(232,164,84,.3) 52%,rgba(170,108,48,.13) 72%,rgba(90,54,22,.04) 88%,rgba(0,0,0,0) 100%)';

  /* ---------- 말씀 글줄 ---------- */
  function text(p, cy, ink, at, step, how) {
    var n = p.rows.length, d = Math.min(step, 1.1 / Math.max(1, n - 1)), h = '';
    p.rows.forEach(function (r, i) {
      var word = r.k === 'w', first = !i || p.rows[i - 1].k !== r.k;
      h += '<span class="ln" style="font-size:' + px(r.s * p.fs) + ';line-height:' + px(r.lh * p.fs) + ';font-weight:' + (word ? 500 : 400) + ';color:' + (word ? ink.word : ink.cap) +
        (first && i ? ';margin-top:' + px((r.k === 'r' ? 0.62 : 0.3) * p.fs) : '') + (how ? ';animation:' + how + ' 1s ' + (at + i * d).toFixed(2) + 's ease-out backwards' : '') + '">' + esc(r.t) + '</span>';
    });
    return '<div class="verse" style="top:' + px(cy - p.h / 2 + p.head) + ';text-shadow:' + ink.shadow + '">' + h + '</div>';
  }

  /* ---------- 하늘에서 내려오는 별빛 (A·D) ---------- */
  function star(cy, warm, fromY, dur, out) {
    var glow = warm ? 'rgba(255,253,246,1) 0%,rgba(255,246,222,.78) 4%,rgba(255,234,190,.5) 9%,rgba(255,220,158,.29) 16%,rgba(255,206,130,.15) 26%,rgba(255,196,112,.065) 40%,rgba(255,190,104,.02) 54%,rgba(255,188,100,0) 66%'
      : 'rgba(255,255,255,1) 0%,rgba(255,254,250,.74) 4%,rgba(255,251,242,.46) 9%,rgba(255,248,234,.26) 16%,rgba(255,245,226,.13) 26%,rgba(255,242,220,.055) 40%,rgba(255,240,214,.015) 54%,rgba(255,240,214,0) 66%';
    return '<div aria-hidden="true" style="opacity:0;animation:fade .7s ' + out + 's ease backwards"><div class="pt" style="left:195px;top:' + px(cy) + ';animation:comeX ' + dur + 's .35s cubic-bezier(.2,.5,.3,1) backwards">' +
      '<div class="pt" style="--fy:' + px(fromY) + ';animation:comeY ' + dur + 's .35s cubic-bezier(.5,.1,.45,1) backwards"><div class="pt" style="animation:gather ' + (dur + 0.65).toFixed(2) + 's .35s ease-in-out backwards">' +
      '<div style="position:absolute;left:-230px;top:-230px;width:460px;height:460px;border-radius:50%;background:radial-gradient(circle,' + glow + ')"></div>' +
      '<div style="position:absolute;left:-1.5px;top:-58px;width:3px;height:116px;background:linear-gradient(to bottom,rgba(255,255,255,0),#FFFFFF 50%,rgba(255,255,255,0))"></div>' +
      '<div style="position:absolute;left:-58px;top:-1.5px;width:116px;height:3px;background:linear-gradient(to right,rgba(255,255,255,0),#FFFFFF 50%,rgba(255,255,255,0))"></div>' +
      '<div style="position:absolute;left:-7px;top:-7px;width:14px;height:14px;border-radius:50%;background:#FFFFFF"></div></div></div></div></div>';
  }

  /* ---------- A: 빛이 가운데로 와서 말씀 자리만 밝힌다 / D: 어두운 갈릴리 호숫가 위로 ---------- */
  function sceneAD(id, v, lv, H, tone) {
    var p = plan(v, id, lv, H, tone), a = p.at / 0.76, b = p.bt / 0.76, cy = p.cy, w = tone === 'window', h = '', D = id === 'D';
    if (D) h += '<div class="night" role="img" aria-label="밤 갈릴리 호숫가에 고깃배 한 척이 떠 있는 풍경"></div>';
    else if (w) h += '<div class="wall dim" aria-hidden="true"></div>';
    var beam = 'radial-gradient(closest-side,rgba(255,255,255,1),rgba(255,255,255,.55) 45%,rgba(255,250,240,.16) 74%,rgba(255,248,234,0))';
    if (!D && !w) {
      h += box(p.fs * 0.19, b * 1.15, cy, 'background:' + beam + ';animation:beamY 1.3s 2.35s cubic-bezier(.2,.7,.2,1) backwards');
      h += box(a * 1.23, p.fs * 0.19, cy, 'background:' + beam + ';animation:beamX 1.3s 2.35s cubic-bezier(.2,.7,.2,1) backwards');
    }
    h += box(a * (w ? 1.62 : 1.32), b * (w ? 1.5 : 1.27), cy, 'animation:breathe 5.4s 4.6s ease-in-out infinite',
      '<div class="fill" style="background:' + (w ? WARM : D ? 'radial-gradient(closest-side,rgba(255,250,240,.42) 44%,rgba(248,244,238,.22) 60%,rgba(226,232,250,.075) 80%,rgba(214,224,250,0) 100%)'
        : 'radial-gradient(closest-side,rgba(255,248,236,.36) 42%,rgba(255,245,228,.2) 60%,rgba(255,242,222,.07) 80%,rgba(255,240,218,0) 100%)') + ';animation:halo 2s 2.25s cubic-bezier(.3,.5,.2,1) backwards"></div>');
    if (!D) h += box(a * 1.37, b * 1.3, cy, '', '<div class="fill" style="background:' + RAYS[tone] + ';animation:halo 2.2s 2.25s cubic-bezier(.3,.5,.2,1) backwards"></div>', 'ring');
    h += w ? windowLight(p, a, b, cy, 'A', 'animation:openAll 1.6s 2.25s cubic-bezier(.25,.6,.2,1) backwards')
      : box(a, b, cy, 'background:' + CORE.A + ';animation:bloom 1.5s 2.25s cubic-bezier(.25,.6,.2,1) backwards');
    h += text(p, cy, INK[tone], 3, 0.18, 'emerge');
    h += star(cy, w, -(cy + 78), 1.7, 2.7);
    return h;
  }

  /* ---------- B: 한 줄로 선 빛이 양쪽으로 서서히 펼쳐진다 ---------- */
  function sceneB(v, lv, H, tone) {
    var p = plan(v, 'B', lv, H, tone), a = p.at / 0.62, b = p.bt / 0.62, cy = p.cy, w = tone === 'window', h = '', go = ' 3.1s 1.35s cubic-bezier(.42,.05,.25,1) backwards';
    if (w) h += '<div class="wall dim" aria-hidden="true"></div>' + box(a * 1.3, b * 1.16, cy, 'background:' + WARM + ';animation:unfold' + go);
    h += box(a * 1.08, b * 1.075, cy, 'animation:breatheX 5.6s 4.8s ease-in-out infinite', '<div class="fill veil" style="background:' + VEIL[tone] + ';animation:unfold' + go + '"></div>');
    h += w ? windowLight(p, a, b, cy, 'B', 'animation:openSide' + go) : box(a, b, cy, 'background:' + CORE.B + ';animation:unfold' + go);
    h += '<div class="word">' + text(p, cy, INK[tone], 0, 0, '') + '</div>';
    var c = w ? '255,240,206' : '255,251,242', em = p.fs;
    h += '<div aria-hidden="true" class="pt" style="left:195px;top:' + px(cy) + ';opacity:0;animation:fade 1.3s 1.75s ease backwards">' +
      '<div style="position:absolute;left:-1.5px;top:' + px(-b * 0.95) + ';width:3px;height:' + px(b * 1.9) + ';background:linear-gradient(to bottom,rgba(255,255,255,0),#FFFFFF 22%,#FFFFFF 78%,rgba(255,255,255,0));animation:seam 1.05s .35s cubic-bezier(.3,0,.2,1) backwards"></div>' +
      '<div style="position:absolute;left:' + px(-em * 0.83) + ';top:' + px(-b) + ';width:' + px(em * 1.66) + ';height:' + px(b * 2) + ';background:radial-gradient(closest-side,rgba(' + c + ',.8),rgba(' + c + ',.28) 46%,rgba(' + c + ',0));animation:seam 1.05s .35s cubic-bezier(.3,0,.2,1) backwards"></div>' +
      '<div style="position:absolute;left:' + px(-em * 4.17) + ';top:' + px(-em * 4.17) + ';width:' + px(em * 8.34) + ';height:' + px(em * 8.34) + ';border-radius:50%;background:radial-gradient(closest-side,#FFFFFF 0%,rgba(' + c + ',.78) 7%,rgba(' + c + ',.38) 20%,rgba(' + c + ',.12) 48%,rgba(' + c + ',0) 100%);animation:orb 1.3s .15s ease-out backwards"></div></div>';
    return h;
  }

  /* ---------- C: 창으로 든 빛이 벽의 말씀을 위에서부터 비춘다 ---------- */
  var MOTES = [[92, 214, 3, 6, 1.6], [300, 176, 2, 7, 1.2], [250, 238, 3, 8, 2], [60, 300, 2, 7, 2.6], [338, 288, 3, 6, 2.2], [130, 262, 2, 8, 1.4], [318, 410, 2, 7, 3], [52, 452, 3, 8, 3.4], [342, 520, 2, 7, 4], [84, 596, 2, 6, 4.6], [276, 580, 3, 7, 4.4], [214, 196, 2, 8, 1]];
  function sceneC(v, lv, H) {
    var sc = SCENES.C, room = Math.min(1, Math.max(0.66, (H - 268) / 576)), k = sc.S[lv] / 26 * room;
    var p = plan(v, 'C', 2, 844), n = p.rows.length, m = '';
    if (p.fs * k < 15) p.fs = Math.min(p.fs * 1.12, 15 / k);
    MOTES.forEach(function (q) { m += '<div class="mote" style="left:' + q[0] + 'px;top:' + q[1] + 'px;width:' + q[2] + 'px;height:' + q[2] + 'px;animation:mote ' + q[3] + 's ' + q[4] + 's ease-in-out backwards"></div>'; });
    var rows = p.rows.map(function (r, i) {
      var word = r.k === 'w', s = word ? p.fs : Math.max(r.s * p.fs, 13.5 / k), first = !i || p.rows[i - 1].k !== r.k;
      return '<span class="ln" style="font-size:' + px(s) + ';line-height:' + px(s * (word ? 1.6 : 1.5)) + ';font-weight:' + (word ? 500 : 400) + ';color:' + (word ? '#2A1A08' : '#4F3711') + (first && i ? ';margin-top:' + px(p.fs * (r.k === 'r' ? 0.45 : 0.28)) : '') + '">' + esc(r.t) + '</span>';
    }).join('');
    return '<div class="wall dim" aria-hidden="true"></div>' +
      '<div style="position:absolute;left:0;top:' + px((H - 844) / 2) + ';width:390px;height:844px;transform-origin:195px 420px;transform:scale(' + k.toFixed(3) + ')">' +
      '<div aria-hidden="true" class="cglow"></div>' +
      '<div class="patch"><div style="position:absolute;left:0;top:0;width:342px;height:600px;transform-origin:0 0;transform:skewY(9deg)">' +
      '<div aria-hidden="true" class="wall" style="position:absolute;left:-24px;top:-170px;width:390px;height:844px;background-color:#FFDF9F;background-blend-mode:multiply"></div>' +
      '<div aria-hidden="true" style="position:absolute;left:-24px;top:-170px;width:390px;height:844px;background:linear-gradient(205deg,rgba(255,251,236,.85) 18%,rgba(255,240,205,.35) 48%,rgba(214,150,76,.28) 86%)"></div>' +
      '<div style="position:absolute;left:21px;top:' + (n > 7 ? 92 : 96) + 'px;width:300px;height:' + (n > 7 ? 356 : 326) + 'px;display:flex;flex-direction:column;justify-content:center;text-shadow:-1px 1px 0 rgba(255,250,234,.8)">' + rows + '</div></div>' +
      '<div aria-hidden="true" class="mull" style="left:158px;top:0;width:26px;height:520px;background:linear-gradient(to right,rgba(70,40,12,0),rgba(70,40,12,.35) 38%,rgba(70,40,12,.35) 62%,rgba(70,40,12,0))"></div>' +
      '<div aria-hidden="true" class="mull" style="left:0;top:84px;width:342px;height:26px;background:linear-gradient(to bottom,rgba(70,40,12,0),rgba(70,40,12,.35) 38%,rgba(70,40,12,.35) 62%,rgba(70,40,12,0))"></div></div>' +
      '<div aria-hidden="true">' + m + '</div></div>';
  }

  /* 화면 하나를 그린다. o = {scene, tone, size, H, clock, date} */
  function draw(el, v, o) {
    var tone = o.scene === 'C' ? 'window' : o.tone;
    el.className = 'scene s' + o.scene + ' ' + tone + (o.still ? ' still' : '') + (o.H < 720 ? ' short' : '');
    el.innerHTML = (o.scene === 'C' ? sceneC(v, o.size, o.H) : o.scene === 'B' ? sceneB(v, o.size, o.H, tone) : sceneAD(o.scene, v, o.size, o.H, tone)) +
      '<div class="clock"><b>' + esc(o.clock) + '</b><span>' + esc(o.date) + '</span></div>';
  }
  return { draw: draw, plan: plan, SCENES: SCENES, BOOK: BOOK, FONT: FONT };
})();
