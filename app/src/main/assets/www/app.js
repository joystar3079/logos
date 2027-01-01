/* 설정 화면과 말씀 화면을 움직이는 곳.
   안드로이드 앱 안에서는 window.Phone(자바 쪽 다리)이 있고, 웹 미리 보기에서는 없다. */
var APP = (function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var phone = window.Phone || null, N = VERSES.length, KEY = 'malssum-first';
  var still = matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* ---------- 저장 ---------- */
  // cur: 다음에 보여 줄 말씀의 차례, read: 지금까지 다 읽은 횟수, recent: 무작위에서 최근 나온 말씀
  var S = { on: true, scene: 'A', tone: 'white', back: 'dark', secs: 10, auto: true, size: 2, order: 'seq', cur: 0, read: 0, recent: [] };
  function load() {
    var t = null, d, k;
    try { t = phone ? phone.load() : localStorage.getItem(KEY); } catch (e) {}
    try { d = t ? JSON.parse(t) : {}; } catch (e) { d = {}; }
    for (k in S) if (d[k] !== undefined && typeof d[k] === typeof S[k]) S[k] = d[k];
    if (!LIGHT.SCENES[S.scene]) S.scene = 'A';
    if (S.tone !== 'window') S.tone = 'white';
    if (S.back !== 'lake') S.back = 'dark';
    S.secs = Math.min(300, Math.max(1, Math.round(S.secs) || 10));
    S.size = Math.min(4, Math.max(0, Math.round(S.size) || 0));
    S.cur = ((Math.round(S.cur) || 0) % N + N) % N;
    if (!Array.isArray(S.recent)) S.recent = [];
  }
  function save() {
    var t = JSON.stringify(S);
    try { if (phone) phone.save(t); else localStorage.setItem(KEY, t); } catch (e) {}
  }

  /* ---------- 말씀 고르기 ---------- */
  function randomVerse() {
    var i, turn = 0;
    do { i = Math.floor(Math.random() * N); turn++; } while (turn < 400 && (!VERSES[i][4] || S.recent.indexOf(i) >= 0));
    return i;
  }
  function markRead() {          // 정한 시간을 다 채웠을 때만 다음 말씀으로 넘어간다
    S.read++;
    S.recent.push(S.cur);
    if (S.recent.length > 300) S.recent = S.recent.slice(-300);
    S.cur = S.order === 'rand' ? randomVerse() : (S.cur + 1) % N;
    save();
  }
  var where = function (v) { return LIGHT.BOOK[v[0]] + ' ' + v[1] + '장 ' + v[2] + '절'; };
  var secText = function (n) { return n < 60 ? n + '초' : Math.floor(n / 60) + '분' + (n % 60 ? ' ' + n % 60 + '초' : ''); };

  /* ---------- 화면 크기 맞추기 ---------- */
  var H = 844;
  function fit() {
    // innerWidth 는 안의 그림(390)이 화면보다 넓으면 그 너비를 돌려주기도 하므로, 화면에 꼭 맞는 틀의 크기를 잰다
    var v = $('view').getBoundingClientRect(), w = v.width, h = v.height, framed = w > 560, z = framed ? Math.min(1, (h - 36) / 844) : w / 390, el = $('phone');
    H = framed ? 844 : Math.max(480, h / z);
    el.className = framed ? 'framed' : '';
    el.style.height = H + 'px';
    el.style.transform = (framed ? 'translate(' + (w - 390 * z) / 2 + 'px,' + (h - 844 * z) / 2 + 'px) ' : '') + 'scale(' + z + ')';
  }
  function now() {
    var d = new Date(), h = d.getHours() % 12 || 12, m = d.getMinutes();
    return { clock: h + ':' + (m < 10 ? '0' : '') + m, date: (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + '일월화수목금토'[d.getDay()] + '요일' };
  }
  function show(id) { ['home', 'read', 'lock', 'done'].forEach(function (k) { $(k).hidden = k !== id; }); }

  /* ---------- 말씀 화면 ---------- */
  var phase = 'idle', shown = 0, left = 0, gone = 0, t0 = 0, timer = 0, held = false, dirty = false;
  function paint(quiet) {
    var n = now();
    LIGHT.draw($('scene'), VERSES[shown], { scene: S.scene, tone: S.tone, back: S.back, size: S.size, H: H, clock: n.clock, date: n.date, still: quiet || still });
    $('read').className = 'page s' + S.scene + (S.scene === 'E' ? (S.back === 'lake' ? ' sD' : '') : S.scene === 'C' || S.tone === 'window' ? ' window' : '');
    $('small').disabled = S.size === 0; $('large').disabled = S.size === 4;
  }
  function begin() {
    fit(); load(); shown = S.cur; phase = 'intro'; gone = 0; left = S.secs * 1000; dirty = false;
    show('read'); ['wait', 'open', 'zoom', 'toast'].forEach(function (k) { $(k).hidden = true; });
    $('fill').style.width = '0';
    paint(false);
    t0 = performance.now(); clearInterval(timer); timer = setInterval(tick, 100);
    requestAnimationFrame(function () { if (phase === 'intro') gone = 0; });      // 느린 휴대폰에서도 첫 그림이 나온 때부터 센다
  }
  function tick() {
    var t = performance.now(), dt = Math.min(400, t - t0); t0 = t;
    if (document.hidden || held) return;            // 전화가 오거나 화면이 가려지면 시간을 세지 않는다
    var c = document.querySelector('#scene .clock b'), n = now();
    if (c && c.textContent !== n.clock) { c.textContent = n.clock; c.nextSibling.textContent = n.date; }
    if (phase === 'intro') {
      gone += dt;
      if (gone < (still ? 300 : LIGHT.SCENES[S.scene].seen)) return;
      phase = 'count'; $('wait').hidden = false; $('zoom').hidden = false;
      if (dirty) paint(true);
    } else if (phase === 'count') left -= dt; else return;
    var p = 1 - Math.max(0, left) / (S.secs * 1000);
    $('fill').style.width = (p * 100).toFixed(2) + '%';
    $('left').textContent = secText(Math.max(0, Math.ceil(left / 1000)));
    if (left <= 0) finish();
  }
  function finish() {
    phase = 'end'; clearInterval(timer);
    markRead();
    if (phone) phone.over();                        // 정한 시간이 다 지났다고 휴대폰 쪽에 알린다
    if (S.auto) unlock(true); else offer();
  }
  function offer() { $('wait').hidden = true; $('open').hidden = false; $('zoom').hidden = false; }
  function unlock(auto) {
    if (phone) { offer(); if (auto) phone.moveOn(); else phone.unlock(); return; }
    show('lock'); pad.reset();
  }
  function toast(t) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { $('toast').hidden = true; }, 3200); }

  $('open').onclick = function () { unlock(false); };
  $('sos').onclick = function () { if (phone) phone.emergency(); else toast('휴대폰에서는 기다리지 않고 바로 긴급 전화 화면이 열립니다'); };
  function zoom(d) { S.size = Math.min(4, Math.max(0, S.size + d)); save(); paint(true); }
  $('small').onclick = function () { zoom(-1); };
  $('large').onclick = function () { zoom(1); };

  /* ---------- 미리 보기용 잠금 화면 (진짜 앱에서는 휴대폰의 잠금 화면이 나온다) ---------- */
  var pad = (function () {
    var el = $('pad'), sel = [], on = false, ok = false, t, dots = [], i;
    var at = function (k) { return [50 + (k % 3) * 100, 50 + Math.floor(k / 3) * 100]; };
    for (i = 0; i < 9; i++) { var d = document.createElement('i'); d.style.left = at(i)[0] + 'px'; d.style.top = at(i)[1] + 'px'; el.appendChild(d); dots.push(d); }
    function draw(x, y) {
      dots.forEach(function (d, k) { d.className = sel.indexOf(k) >= 0 ? 'on' : ''; });
      var p = sel.map(function (k, n) { return (n ? 'L' : 'M') + at(k).join(' '); }).join('');
      $('trace').setAttribute('d', p ? p + (x === undefined ? '' : 'L' + x.toFixed(1) + ' ' + y.toFixed(1)) : 'M0 0');
    }
    function add(e) {
      var r = el.getBoundingClientRect(), x = (e.clientX - r.left) * 300 / r.width, y = (e.clientY - r.top) * 300 / r.height;
      for (var k = 0; k < 9; k++) if (sel.indexOf(k) < 0 && Math.hypot(at(k)[0] - x, at(k)[1] - y) < 34) sel.push(k);
      draw(x, y);
    }
    function reset() { sel = []; on = ok = false; el.className = ''; $('lockMsg').textContent = '패턴을 그리거나 지문을 대 주세요'; draw(); }
    function pass() { ok = true; el.className = 'ok'; $('lockMsg').textContent = '잠금이 풀렸습니다'; clearTimeout(t); t = setTimeout(function () { show('done'); }, 650); }
    el.onpointerdown = function (e) { if (ok) return; clearTimeout(t); reset(); on = true; try { el.setPointerCapture(e.pointerId); } catch (x) {} add(e); };
    el.onpointermove = function (e) { if (on) add(e); };
    el.onpointerup = el.onpointercancel = function () {
      if (!on) return; on = false; draw();
      if (sel.length >= 4) pass();
      else if (sel.length) { el.className = 'bad'; $('lockMsg').textContent = '점을 4개 이상 이어 주세요'; t = setTimeout(reset, 1200); }
    };
    $('finger').onclick = function () { if (!ok) { sel = []; draw(); pass(); } };
    return { reset: reset };
  })();
  $('again').onclick = begin;
  $('back').onclick = function () { home(); };

  /* ---------- 설정 화면 ---------- */
  // 여러 개 가운데 하나를 고르는 단추들
  function choices(box, list, get, set) {
    var el = $(box);
    el.innerHTML = list.map(function (o) { return '<button class="lamp" role="radio" data-v="' + o[0] + '"' + (o[2] ? ' aria-label="' + o[2] + '"' : '') + '>' + o[1] + '</button>'; }).join('');
    el.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      set(list[Array.prototype.indexOf.call(el.children, b)][0]); save(); sync();
    };
    el.sync = function () { Array.prototype.forEach.call(el.children, function (b, i) { b.setAttribute('aria-checked', String(list[i][0] === get())); }); };
    return el;
  }
  var play = false;
  var groups = [
    choices('scenes', ['A', 'B', 'C', 'D', 'E'].map(function (k) { return [k, '<b>' + k + '</b><span>' + LIGHT.SCENES[k].name.replace('말씀을 ', '말씀을<br>').replace('갈릴리의 ', '갈릴리의<br>').replace('펼쳐지는 ', '펼쳐지는<br>').replace('창으로 ', '창으로<br>').replace('빛나는 ', '빛나는<br>') + '</span>', '화면 ' + k + ', ' + LIGHT.SCENES[k].name]; }), function () { return S.scene; }, function (v) { S.scene = v; play = true; }),
    choices('tones', [['white', '<i></i><span>하얀 빛</span>'], ['window', '<i></i><span>창빛</span>']], function () { return S.scene === 'C' ? '' : S.tone; }, function (v) { S.tone = v; play = true; }),
    choices('backs', [['dark', '<i aria-hidden="true">가</i><span>어두운 바탕</span>'], ['lake', '<i aria-hidden="true">가</i><span>갈릴리</span>']], function () { return S.back; }, function (v) { S.back = v; play = true; }),
    choices('quick', [[5, '5초'], [10, '10초'], [20, '20초'], [30, '30초'], [60, '1분']], function () { return S.secs; }, function (v) { S.secs = v; }),
    choices('autos', [[true, '저절로 잠금 화면으로'], [false, '눌러서 넘어가기']], function () { return S.auto; }, function (v) { S.auto = v; }),
    choices('sizes', [0, 1, 2, 3, 4].map(function (n) { return [n, '<span style="font-size:' + (15 + n * 4) + 'px">가</span>', '글자 크기 ' + (n + 1) + '단계']; }), function () { return S.size; }, function (v) { S.size = v; }),
    choices('orders', [['seq', '차례로'], ['rand', '무작위']], function () { return S.order; }, function (v) { if (v !== S.order) { S.order = v; if (v === 'rand') S.cur = randomVerse(); } })
  ];
  $('quick').setAttribute('role', 'radiogroup'); $('quick').setAttribute('aria-labelledby', 'hSecs');
  $('books').innerHTML = LIGHT.BOOK.map(function (b) { return '<button class="lamp">' + b.replace('복음', '') + '</button>'; }).join('');
  Array.prototype.forEach.call($('books').children, function (b, i) {
    b.textContent = ['마태', '마가', '누가', '요한'][i]; b.setAttribute('aria-label', LIGHT.BOOK[i] + ' 처음부터');
    b.onclick = function () { for (var k = 0; k < N; k++) if (VERSES[k][0] === i) { S.cur = k; break; } save(); sync(); };
  });
  function step(d) {
    var n = S.secs, k = d > 0 ? (n < 20 ? 1 : n < 60 ? 5 : 10) : (n <= 20 ? 1 : n <= 60 ? 5 : 10);
    S.secs = Math.min(300, Math.max(1, d > 0 ? Math.floor(n / k) * k + k : Math.ceil(n / k) * k - k)); save(); sync();
  }
  $('less').onclick = function () { step(-1); };
  $('more').onclick = function () { step(1); };
  $('on').onclick = function () { S.on = !S.on; save(); if (phone) phone.power(S.on); sync(); };
  $('try').onclick = function () { save(); if (phone) phone.tryNow(); else begin(); };

  function sync() {
    var n = now(), C = S.scene === 'C', E = S.scene === 'E';
    groups.forEach(function (g) { g.sync(); });
    $('on').setAttribute('aria-checked', String(S.on));
    $('sub').textContent = S.on ? (phone ? '휴대폰을 켜면 예수님 말씀이 먼저 나옵니다.' : '미리 보기입니다. 지금 해 보기를 누르면 휴대폰을 켠 것처럼 말씀이 나옵니다.') : '지금은 꺼져 있어 말씀 화면이 나오지 않습니다.';
    $('tones').className = 'row' + (C ? ' off' : ''); $('tones').hidden = E; $('backs').hidden = !E;
    $('toneNote').textContent = E ? 'E 화면은 배경을 밝히지 않고 글씨에서만 빛이 납니다.' : C ? 'C 화면은 창 그림자가 드는 빛 그대로입니다. 말씀 배경은 A·B·D에서 고를 수 있습니다.' : '창빛은 C 화면의 흙벽과 따스한 색감에 십자가 그림자를 드리운 배경입니다.';
    $('secsOut').textContent = secText(S.secs);
    $('less').disabled = S.secs <= 1; $('more').disabled = S.secs >= 300;
    $('next').innerHTML = '다음 말씀은 <b></b>입니다.'; $('next').firstElementChild.textContent = where(VERSES[S.cur]);
    $('books').hidden = S.order === 'rand';
    $('count').textContent = S.order === 'rand' ? '최근에 본 말씀은 다시 나오지 않습니다. 지금까지 ' + S.read + '절을 읽었습니다.' : '복음서를 누르면 그 복음서 처음부터 이어집니다. 지금까지 ' + S.read + '절을 읽었습니다.';
    LIGHT.draw($('miniScene'), VERSES[S.cur], { scene: S.scene, tone: S.tone, back: S.back, size: S.size, H: 844, clock: n.clock, date: n.date, still: still || !play });
    play = false;
  }
  $('cuts').textContent = '4복음서에서 예수님이 직접 하신 말씀 ' + N.toLocaleString('ko-KR') + '절을 실었습니다. 이 가운데 ' + CUT + '절은 말씀 앞뒤의 글을 빼고 보여 줍니다.';

  /* 휴대폰에서 처음 한 번 켜 주어야 하는 것 */
  function setup() {
    var el = $('setup'), st = {}, h = '';
    if (!phone) return;
    try { st = JSON.parse(phone.status()); } catch (e) {}
    if (!st.overlay) h += '<div class="need"><span>다른 앱 위에 표시<small>잠금 화면보다 말씀이 먼저 나오게 합니다</small></span><button data-k="overlay">허용하기</button></div>' +
      (st.sdk >= 35 ? '<div class="need"><span>허용이 막히면<small>앱 정보에서 오른쪽 위 점 세 개를 누르고 제한된 설정 허용을 고른 뒤 다시 해 주세요</small></span><button data-k="details">앱 정보</button></div>' : '');
    if (!st.battery) h += '<div class="need"><span>배터리 제한 없음<small>' + (st.sdk >= 31 ? '배터리를 누르고 제한 없음을 골라 주세요.' : '전체 목록에서 True Light를 찾아 최적화하지 않음을 골라 주세요.') + ' 그래야 휴대폰이 앱을 멈추지 않습니다</small></span><button data-k="battery">' + (st.sdk >= 31 ? '앱 정보' : '목록 열기') + '</button></div>';
    if (!st.secure) h += '<div class="need"><span>휴대폰 잠금이 꺼져 있습니다<small>패턴이나 지문을 정하면 말씀 뒤에 나옵니다</small></span><button data-k="secure">정하기</button></div>';
    el.hidden = !h; el.innerHTML = h ? '<h2>처음 한 번만 해 주세요</h2>' + h : '';
    el.onclick = function (e) { var b = e.target.closest('button'); if (b) phone.ask(b.dataset.k); };
  }
  function home() { clearInterval(timer); phase = 'idle'; fit(); load(); setup(); show('home'); sync(); }

  addEventListener('resize', function () {
    var h = H; fit();
    if (Math.abs(H - h) < 2 || $('read').hidden || phase === 'idle') return;
    if (phase !== 'intro') paint(true);
    else if (gone < 700) { gone = 0; paint(false); }
    else dirty = true;
  });
  addEventListener('hashchange', route);
  function route() {
    if (location.hash === '#read') { show('read'); if (!phone || phone.awake()) begin(); }
    else home();
  }

  fit(); load();
  // 글자 너비를 재서 줄을 나누므로 글꼴이 준비된 뒤에 그린다
  var ready = false, wants = false;
  function boot() { if (ready) return; ready = true; route(); if (wants) wake(); }
  var fonts = document.fonts && document.fonts.load ? Promise.all(['300', '400', '500', '700'].map(function (w) { return document.fonts.load(w + ' 20px "Noto Sans KR"', '가말씀7:20'); })) : Promise.resolve();
  fonts.then(boot, boot); setTimeout(boot, 1500);

  /* ---------- 안드로이드 쪽에서 부르는 것 ---------- */
  function wake() {                         // 화면이 켜졌다
    if (!ready) { wants = true; return; }
    if (phase === 'idle') begin();
  }
  function sleep() {                        // 화면이 꺼졌다. 다 보지 못한 말씀은 다음에 다시 나온다
    clearInterval(timer); phase = 'idle'; wants = false; $('scene').innerHTML = '';
    ['wait', 'open', 'zoom', 'toast'].forEach(function (k) { $(k).hidden = true; });
  }
  function stop() {                         // 긴급 전화 등으로 먼저 잠금 화면을 불렀다
    if (phase === 'intro' || phase === 'count') { clearInterval(timer); phase = 'end'; offer(); }
  }
  function hold(b) { held = !!b; }          // 다른 화면에 가려졌다 / 다시 보인다
  return { wake: wake, sleep: sleep, stop: stop, hold: hold, home: home, state: function () { return { phase: phase, left: left, shown: shown, S: S }; } };
})();
