/* 말씀 화면 다섯 가지(A·B·C·D·E)를 그리는 곳.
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
    D: { name: '갈릴리의 새벽', S: [19, 21, 23, 25, 27], cy: 350, seen: 5100 },
    E: { name: '빛나는 말씀', S: [20, 23, 26, 28, 30], cy: 412, seen: 5200 }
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
    var sc = SCENES[id], S4 = sc.S[4], bs = blocks(v), head = tone === 'window' && id !== 'C' ? HEAD : 0, key = [v[0], v[1], v[2], id, Math.round(H), head, tone === 'lake'].join(), m = memo[key], W, L, o, s, f, cap;
    var cy = (tone === 'lake' ? SCENES.D.cy : sc.cy) * H / 844, amax = 178, bmax = Math.min(id === 'E' ? 190 : 214, cy - (H < 720 ? 92 : 128), H - 176 - cy);
    if (!m) {
      cap = 0.577;
      for (var turn = 0; turn < 2; turn++) {
        m = null;
        for (W = 5; W <= 17; W += 0.25) {
          L = lay(bs, W, cap, head);
          if (id === 'C') { f = Math.min(1, 292 / (L.w * S4), 340 / (L.h * S4)); s = f * 7 - Math.abs(Math.log(L.h / L.w)) * 0.3 - L.bad; }
          else if (id === 'E') { f = Math.min(1, 332 / (L.w * S4), bmax * 2 / (L.h * S4)); s = f * 7 + oval(L, S4, 1e9, 1e9).shape - L.bad; }
          else { o = oval(L, S4, amax, bmax); f = o.f; s = f * 7 + o.shape - L.bad; }
          if (!m || s > m.s) m = { s: s, f: f, W: W };
        }
        cap = Math.max(0.577, 13 / (S4 * m.f));
      }
      memo[key] = m;
    }
    var fs = Math.max(15, sc.S[lv] * m.f);
    L = lay(bs, m.W, Math.max(0.577, 13 / fs), head);
    o = id === 'C' || id === 'E' ? null : oval(L, 1, 1e9, 1e9);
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

  /* ---------- E: 빛이 가운데로 오면 글씨들이 스스로 빛을 내고, 마침내 말씀 전체가 함께 빛난다 ---------- */
  /*<shine>*/
  var SHINE = (function () {
    // 때(초): 빛이 가운데에 닿는 때, 마지막 글씨가 빛나는 때, 말씀 전체가 가장 환한 때, 은은하게 자리 잡는 때
    var T = { touch: 2.12, last: 3.72, peak: 4.2, rest: 5.2 };
    // 빛의 번짐 [글자 크기의 배수, 색, 진하기]. near: 글씨에 바짝 붙은 빛, wide: 넓게 번지는 빛, halo: 말씀 전체를 감싸는 빛
    var TINT = {
      dark: { ink: '#FFFFFF', near: [[0.26, '255,254,249', 1]], wide: [[1.55, '255,239,206', 0.8], [0.68, '255,248,229', 0.9]], halo: [[2.5, '255,232,192', 0.5], [1, '255,239,206', 0.66]], seed: '255,246,222', ray: ['#FFFFFF', '#FFFBF0', '#FFF1D2'] },
      lake: { ink: '#FFFDF4', near: [[0.26, '255,246,222', 1]], wide: [[1.55, '255,221,147', 0.8], [0.68, '255,234,184', 0.9]], halo: [[2.5, '255,208,126', 0.5], [1, '255,224,160', 0.66]], seed: '255,231,174', ray: ['#FFFFFF', '#FFF6DC', '#FFE6AE'] }
    };
    // 미리 만드는 그림. 그래픽 장치를 붙잡지 않도록 따로 그려, 그동안에도 날아오는 빛이 끊기지 않는다
    function mk(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); c.g = c.getContext('2d', { willReadFrequently: true }); c.g.imageSmoothingQuality = 'medium'; return c; }
    function ease(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
    function seeded(n) { return function () { n = (n * 16807) % 2147483647; return n / 2147483647; }; }
    // 그림을 번지게 해서 겹쳐 담는다. 넓게 번지는 빛일수록 작게 줄인 그림에서 번지게 하므로 일이 아주 적다
    // (예전 웹뷰는 작은 판과 큰 판을 다른 장치로 그려 오가는 데 1~2초가 걸리므로, 모두 큰 판이 되게 한다)
    function spread(src, list, em) {
      var big = function (w, h) { w = Math.ceil(w); return mk(w, Math.max(h, 17000 / w)); }, out = big(src.width, src.height);
      list.forEach(function (l) {
        var d = Math.max(1, l[0] * em / 6), a = big(src.width / d, src.height / d), b = big(a.width, a.height), far = a.width * 2, g = b.g;
        a.g.drawImage(src, 0, 0, src.width / d, src.height / d);
        g.shadowColor = 'rgba(' + l[1] + ',' + l[2] + ')'; g.shadowBlur = l[0] * em / d; g.shadowOffsetX = far; g.drawImage(a, -far, 0);
        out.g.drawImage(b, 0, 0, b.width * d, b.height * d);
      });
      return out;
    }
    // 서로 다른 글자를 바둑판처럼 늘어놓은 그림
    function sheet(chars, em, pad, ink, font) {
      var cell = Math.ceil((1 + pad * 2) * em), n = Math.ceil(Math.sqrt(chars.length)), c = mk(n * cell, Math.ceil(chars.length / n) * cell), g = c.g;
      g.font = '500 ' + em + 'px ' + font; g.textAlign = 'center'; g.fillStyle = ink;
      chars.forEach(function (ch, i) { g.fillText(ch, (i % n + 0.5) * cell, (Math.floor(i / n) + 0.5) * cell + 0.38 * em); });
      return { cv: c, cell: cell, n: n, em: em };
    }
    // 글자마다 제자리. 말씀 한가운데에서 잰 거리로, 글자 크기를 1로 본다
    function letters(rows, font) {
      var m = mk(1, 1).g, out = []; m.font = '500 100px ' + font;
      var len = function (t) { return m.measureText(t).width / 100 - 0.015 * t.length; };
      rows.forEach(function (r) {
        for (var i = 0, w = len(r.t); i < r.t.length; i++) if (r.t[i] !== ' ') out.push({ c: r.t[i], x: len(r.t.slice(0, i)) - w / 2 + m.measureText(r.t[i]).width / 200, y: r.y + 0.056 });
      });
      return out;
    }
    // 빛나는 차례: 빛이 닿은 한가운데 글자부터, 그다음은 서로 떨어진 글자로 여기저기. 처음엔 드문드문, 갈수록 잇달아
    function order(L, rnd) {
      var left = L.slice().sort(function (a, b) { return Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y); }), out = [left.shift()], i, k, q, s, best, n = L.length;
      while (left.length) {
        best = null;
        for (i = 0; i < 7; i++) {
          k = Math.floor(rnd() * left.length); s = 1e9;
          for (q = Math.max(0, out.length - 4); q < out.length; q++) s = Math.min(s, Math.hypot(out[q].x - left[k].x, (out[q].y - left[k].y) * 1.3));
          if (!best || s > best.s) best = { k: k, s: s };
        }
        out.push(left.splice(best.k, 1)[0]);
      }
      out.forEach(function (l, j) { l.d = T.touch + (T.last - T.touch) * Math.pow((j + (j ? rnd() * 0.6 : 0)) / Math.max(1, n - 0.4), 0.64); });
      return out;
    }
    // 글씨에서 바깥으로 뻗는 빛살. 조금씩 키운 그림을 겹칠수록 옅어져 끝이 부드럽게 사라진다
    function beams(list, far, w, h, cx, cy, em, font, ray) {
      var a = mk(w, h), b = mk(w, h), g = a.g, i, m, k, q, t, more = Math.min(3, Math.max(1, 5 / far)), grow = 1 + 0.0066 * more, fall = 0.956 - 0.01 * more;
      g.font = '400 ' + em + 'px ' + font; g.textAlign = 'center'; g.fillStyle = '#FFFFFF';
      list.forEach(function (l) { g.fillText(l.c, cx + l.x * em, cy + (l.y + 0.38) * em); });
      for (i = 0, m = 1; i < 6; i++, m *= 2) {
        k = Math.pow(grow, m); q = Math.pow(fall, m); g = b.g;
        g.globalCompositeOperation = 'copy'; g.globalAlpha = 1 / (1 + q); g.drawImage(a, 0, 0);
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = q / (1 + q); g.drawImage(a, cx - cx * k, cy - cy * k, w * k, h * k);
        t = a; a = b; b = t;
      }
      g = b.g; g.globalAlpha = 1; g.globalCompositeOperation = 'copy'; g.drawImage(a, 0, 0); g.globalCompositeOperation = 'lighter'; g.drawImage(a, 0, 0);
      t = g.createRadialGradient(cx, cy, 0, cx, cy, w / 2); ray.forEach(function (c, n) { t.addColorStop(n / 2, c); });
      g.globalCompositeOperation = 'source-in'; g.fillStyle = t; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'destination-in';
      [[w, 0, 0.1], [0, h, 0.12]].forEach(function (e) { t = g.createLinearGradient(0, 0, e[0], e[1]); [[0, 0], [e[2] / 2, 0.5], [e[2], 1], [1 - e[2], 1], [1 - e[2] / 2, 0.5], [1, 0]].forEach(function (s) { t.addColorStop(s[0], 'rgba(0,0,0,' + s[1] + ')'); }); g.fillStyle = t; g.fillRect(0, 0, w, h); });
      return b;
    }
    // 글씨가 켜질 때 반짝이는 작은 별
    function spark(r) {
      var c = mk(r * 2, r * 2), g = c.g, t = g.createRadialGradient(r, r, 0, r, r, r * 0.72);
      [[0, 1], [0.08, 0.62], [0.24, 0.24], [0.48, 0.06], [0.68, 0], [1, 0]].forEach(function (s) { t.addColorStop(s[0], 'rgba(255,250,236,' + s[1] + ')'); });
      g.fillStyle = t; g.fillRect(0, 0, r * 2, r * 2);
      [[r * 0.032, r], [r, r * 0.032]].forEach(function (s) {
        g.save(); g.translate(r, r); g.scale(s[0], s[1]); t = g.createRadialGradient(0, 0, 0, 0, 0, 1); t.addColorStop(0, '#FFFFFF'); t.addColorStop(0.4, 'rgba(255,255,255,.6)'); t.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = t; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
      });
      return c;
    }
    // 글씨가 되기 직전의 빛 한 점
    function dot(r, rgb) {
      var c = mk(r * 2, r * 2), g = c.g, t = g.createRadialGradient(r, r, 0, r, r, r);
      [[0, 1], [0.1, 0.9], [0.22, 0.56], [0.4, 0.24], [0.62, 0.075], [0.82, 0.015], [1, 0]].forEach(function (s) { t.addColorStop(s[0], 'rgba(' + (s[0] < 0.2 ? '255,255,255' : rgb) + ',' + s[1] + ')'); });
      g.fillStyle = t; g.fillRect(0, 0, r * 2, r * 2);
      return c;
    }

    /* cv: 글씨를 그릴 판, halo: 말씀 전체를 감싸는 빛을 그릴 판, water: 글씨를 따라 밝아질 물결(없으면 null)
       o = {rows, fs, k, w, h, cx, cy, tint, font, seed, still, go}. k 는 화면 1px 에 들어가는 점의 수, go 는 첫 그림 때 부를 일 */
    function start(cv, halo, water, o) {
      var k = o.k, em = o.fs * k, c = TINT[o.tint], rnd = seeded(o.seed), g, L, chars, core, near, wide, star, seed, parts = [], jobs = [], t0 = 0, third = em / 3, lights = water ? [halo, water] : [halo];
      cv.width = Math.round(o.w * k); cv.height = Math.round(o.h * k); g = cv.getContext('2d');
      // 부드러운 빛은 1/3 크기의 작은 판에서 모은 뒤 한 번에 옮긴다. 그리는 양이 크게 줄어 느린 휴대폰에서도 매끄럽다
      var W = Math.ceil(cv.width / 3), H = Math.ceil(cv.height / 3), X = o.cx * k / 3, Y = o.cy * k / 3, low = document.createElement('canvas'), q, R = 0.75;
      halo.width = low.width = W; halo.height = low.height = H; q = low.getContext('2d');
      halo.style.width = W * 3 / k + 'px'; halo.style.height = H * 3 / k + 'px';
      L = order(letters(o.rows, o.font), rnd); var far = Math.max.apply(null, L.map(function (l) { return Math.hypot(l.x, l.y) + 0.5; }));
      chars = L.map(function (l) { return l.c; }).filter(function (ch, i, a) { return a.indexOf(ch) === i; });
      L.forEach(function (l) { l.i = chars.indexOf(l.c); });
      L.reduce(function (kept, l) { if (kept.length < 12 && kept.every(function (q) { return Math.hypot(q.x - l.x, (q.y - l.y) * 1.2) > 1.9; })) { l.spark = 1 + rnd() * 0.7; l.side = rnd() < 0.5 ? -0.32 : 0.32; kept.push(l); } return kept; }, []);

      function rays(list) { return beams(list, far, W * R, H * R, X * R, Y * R, third * R, o.font, c.ray); }
      function stay(b) { var g = halo.getContext('2d'); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.36; g.drawImage(b, 0, 0, W, H); }      // 다 빛난 뒤에도 남는 은은한 빛살
      jobs.push(function () { core = sheet(chars, em, 0.14, c.ink, o.font); },
        function () { near = sheet(chars, third, 0.7, '#FFFFFF', o.font); near.cv = spread(near.cv, c.near, third); },
        function () { wide = sheet(chars, third / 2, 2, '#FFFFFF', o.font); wide.cv = spread(wide.cv, c.wide, third / 2); },
        function () {
          var m = mk(W, H); m.g.font = '500 ' + third + 'px ' + o.font; m.g.textAlign = 'center'; m.g.fillStyle = '#FFFFFF';
          L.forEach(function (l) { m.g.fillText(l.c, X + l.x * third, Y + (l.y + 0.38) * third); });
          halo.getContext('2d').drawImage(spread(m, c.halo, third), 0, 0);
          if (o.still) stay(rays(L));
        });
      if (!o.still) {
        jobs.push(function () { star = spark(Math.round(em * 1.2)); seed = dot(Math.round(third * 1.3), c.seed); });
        [0, 1, 2, 3, 4, 5, 6, 7].forEach(function (n) {
          var list = L.filter(function (l, j) { return Math.floor(j * 8 / L.length) === n; });
          if (list.length) jobs.push(function () { var b = rays(list); parts.push({ cv: b, d: list[list.length - 1].d }); stay(b); });
        });
      }
      function put(g, s, l, size, x, y, flat) {
        var d = s.cell * size / s.em, a = x - d / 2, b = y - d / 2;
        g.drawImage(s.cv, l.i % s.n * s.cell, Math.floor(l.i / s.n) * s.cell, s.cell, s.cell, flat ? Math.round(a) : a, flat ? Math.round(b) : b, d, d);
      }
      // 빛을 겹쳐 더한다. 1 이 넘는 만큼은 한 번 더 그린다
      function shed(s, l, a, size, x, y) { for (; a > 0.004; a -= 1) { q.globalAlpha = Math.min(1, a); put(q, s, l, size, x, y); } }
      // 빛이 먼저 나고, 그 빛 속에서 글씨가 드러난다. 확 밝아졌다가 잦아든다
      function burst(u) { return u < 0.05 ? ease(u / 0.05) : Math.exp(-(u - 0.05) * 3) * (1 - ease((u - 0.8) / 0.5)); }
      function whole(t) { return t < T.peak ? ease((t - T.last + 0.15) / (T.peak - T.last + 0.15)) : 1 - ease((t - T.peak) / (T.rest - T.peak)); }
      function frame(t) {
        var s = 1 / (1 + 0.34 * Math.pow(1 - Math.min(1, Math.max(0, (t - T.touch) / (T.peak - T.touch))), 2)), e = third * s, all = whole(t), flat = s === 1, i, l, u, a, b, n = L.length, on = 0;
        q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.clearRect(0, 0, W, H); q.globalCompositeOperation = 'lighter';
        parts.forEach(function (p) {
          a = ease((t - p.d) / 0.5) * (t < T.peak ? 0.45 + 0.35 * all : 0.8 * all); u = s * (1 + 0.13 * ease((t - T.peak) / (T.rest - T.peak)));
          if (a > 0.004) { q.globalAlpha = a; q.drawImage(p.cv, X - X * u, Y - Y * u, W * u, H * u); }
        });
        for (i = 0; i < n; i++) {
          l = L[i]; u = t - l.d;
          if (seed && u > -0.17 && u < 0.34) { q.globalAlpha = ease((u + 0.17) / 0.15) * (1 - ease((u - 0.04) / 0.3)); b = e * (0.5 + 0.8 * ease((u + 0.17) / 0.4)); q.drawImage(seed, X + l.x * e - b, Y + l.y * e - b, b * 2, b * 2); }
          if (u <= 0) continue;
          a = ease(u / 0.3); on += a; b = burst(u) + all * 0.06;
          shed(wide, l, a * (0.54 + all * 0.3) + b, e * (0.8 + 0.2 * ease(u / 0.22)), X + l.x * e, Y + l.y * e);
          shed(near, l, a * 0.52 + b * 0.6, e, X + l.x * e, Y + l.y * e);
        }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, cv.width, cv.height); g.drawImage(low, 0, 0, W * 3, H * 3); e *= 3;
        for (i = 0; i < n; i++) { l = L[i]; u = t - l.d; if (u > 0.03) { g.globalAlpha = ease((u - 0.03) / 0.05); put(g, core, l, e, X * 3 + l.x * e, Y * 3 + l.y * e, flat); } }
        if (star && t < T.rest) {
          g.globalCompositeOperation = 'lighter';
          for (i = 0; i < n; i++) if (L[i].spark) {
            l = L[i]; u = (t - l.d + 0.14) / 1.05; if (u <= 0 || u >= 1) continue;
            a = u < 0.3 ? ease(u / 0.3) : 1 - ease((u - 0.3) / 0.7); g.globalAlpha = a; a *= star.width / 2 * l.spark * s;
            g.drawImage(star, X * 3 + (l.x + l.side) * e - a, Y * 3 + (l.y - 0.3) * e - a, a * 2, a * 2);
          }
        }
        halo.style.opacity = ease((t - T.last) / (T.peak - T.last)).toFixed(3);      // 아직 켜지지 않은 글씨가 미리 비치지 않게, 다 켜진 뒤에 밝힌다
        if (water) water.style.opacity = Math.pow(on / n, 1.6).toFixed(3);
        halo.style.transform = flat ? 'none' : 'scale(' + s.toFixed(4) + ')';
      }
      function rest() { frame(T.rest); lights.forEach(function (f) { f.style.opacity = ''; f.classList.add('breath'); }); }
      function ready() { while (jobs.length) jobs.shift()(); }
      function step(now) {
        if (!cv.isConnected) return;                 // 화면이 바뀌었다
        if (!t0) { t0 = now; if (o.go) o.go(); }      // 날아오는 빛도 바로 이때 떠난다
        var t = (now - t0) / 1000;
        if (t >= T.touch - 0.2) ready(); else if (jobs.length) jobs.shift()();
        if (t >= T.rest) { rest(); return; }
        if (t >= T.touch - 0.2) frame(t);
        requestAnimationFrame(step);
      }
      halo.style.transformOrigin = o.cx + 'px ' + o.cy + 'px';
      if (o.still) { ready(); rest(); }
      else { lights.forEach(function (f) { f.style.opacity = 0; }); requestAnimationFrame(step); }
    }
    return { start: start, T: T };
  })();
  /*</shine>*/
  function sceneE(p, lake, H) {
    var h = '', top = p.cy - p.h / 2 - p.fs * 3, tall = p.h + p.fs * 6, box = 'style="top:' + px(top) + ';height:' + px(tall) + '"';
    if (lake) h += '<div class="night" role="img" aria-label="밤 갈릴리 호숫가에 고깃배 한 척이 떠 있는 풍경"></div><div class="water" aria-hidden="true"></div>';
    h += pour(p.cy) + '<canvas class="halo" aria-hidden="true" ' + box + '></canvas><canvas class="shine" aria-hidden="true" ' + box + '></canvas>';
    h += '<div class="verse" style="top:' + px(p.cy - p.h / 2) + '">' + p.rows.map(function (r, i) {
      var word = r.k === 'w', first = i && p.rows[i - 1].k !== r.k;
      return '<span class="ln ' + (word ? 'w' : 'cap') + '" style="font-size:' + px(r.s * p.fs) + ';line-height:' + px(r.lh * p.fs) + (first ? ';margin-top:' + px((r.k === 'r' ? 0.62 : 0.3) * p.fs) : '') + '">' + esc(r.t) + '</span>';
    }).join('') + '</div>';
    return h;
  }
  // 가운데에 닿은 빛이 글씨들 속으로 스며든다
  function pour(cy) {
    var ray = function (css, to) { return '<div style="position:absolute;' + css + ';background:linear-gradient(to ' + to + ',rgba(255,255,255,0),#FFFFFF 50%,rgba(255,255,255,0))"></div>'; };
    return '<div aria-hidden="true" class="pour"><div class="pt" style="left:195px;top:' + px(cy) + ';animation:comeX 1.7s .35s cubic-bezier(.2,.5,.3,1) backwards"><div class="pt" style="--fy:' + px(-(cy + 78)) + ';animation:comeY 1.7s .35s cubic-bezier(.5,.1,.45,1) backwards"><div class="pt" style="animation:pour 3.6s .35s ease-in-out backwards">' +
      '<div class="orb"></div><div class="pt core">' + ray('left:-1.5px;top:-58px;width:3px;height:116px', 'bottom') + ray('left:-58px;top:-1.5px;width:116px;height:3px', 'right') + '<div style="position:absolute;left:-7px;top:-7px;width:14px;height:14px;border-radius:50%;background:#FFFFFF"></div></div></div></div></div></div>';
  }
  // k 는 화면을 바꾸기 전에 재어 둔다. 바꾼 뒤에 크기를 물으면, 오래 꺼져 있던 화면에서는 움직임이 이미 끝난 것으로 쳐서 빛이 오는 모습이 보이지 않는다
  function glow(el, v, p, k, lake, still) {
    var cv = el.querySelector('.shine'), halo = el.querySelector('.halo'), top, tall, go = function () { el.classList.add('go'); };
    k = Math.min(3.2, k || 2);
    // 점 하나에 점 하나가 꼭 맞도록 판의 자리를 맞춘다
    top = Math.round(parseFloat(cv.style.top) * k) / k; tall = Math.round(parseFloat(cv.style.height) * k) / k;
    [cv, halo].forEach(function (c) { c.style.top = top + 'px'; c.style.height = tall + 'px'; });
    try {
      SHINE.start(cv, halo, el.querySelector('.water'), { rows: p.rows.filter(function (r) { return r.k === 'w'; }), fs: p.fs, k: k, w: 390, h: tall, cx: 195, cy: p.cy - top, tint: lake ? 'lake' : 'dark', font: FONT, seed: v[0] * 7919 + v[1] * 131 + v[2] * 17 + 5, still: still, go: go });
      el.classList.add('lit');
    } catch (e) { cv.remove(); halo.remove(); requestAnimationFrame(go); }      // 그리지 못하는 휴대폰에서는 글씨 그대로 보인다
  }

  /* 화면 하나를 그린다. o = {scene, tone, back, size, H, clock, date} */
  function draw(el, v, o) {
    var tone = o.scene === 'C' ? 'window' : o.scene === 'E' ? 'white' : o.tone, lake = o.scene === 'E' && o.back === 'lake', p = o.scene === 'E' ? plan(v, 'E', o.size, o.H, lake ? 'lake' : 'dark') : null,
      k = p && el.getBoundingClientRect().width / 390 * (window.devicePixelRatio || 1);
    el.className = 'scene s' + o.scene + (lake ? ' sD' : '') + ' ' + tone + (o.still ? ' still' : '') + (o.H < 720 ? ' short' : '');
    el.innerHTML = (p ? sceneE(p, lake, o.H) : o.scene === 'C' ? sceneC(v, o.size, o.H) : o.scene === 'B' ? sceneB(v, o.size, o.H, tone) : sceneAD(o.scene, v, o.size, o.H, tone)) +
      '<div class="clock"><b>' + esc(o.clock) + '</b><span>' + esc(o.date) + '</span></div>';
    if (p) glow(el, v, p, k, lake, o.still);
  }
  return { draw: draw, plan: plan, SCENES: SCENES, BOOK: BOOK, FONT: FONT };
})();
