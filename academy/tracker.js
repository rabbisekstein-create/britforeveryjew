/* Shema Million: daily "I said Shema" buttons, personal streak, and the shared counter.
   Personal progress stays on this device (localStorage). The shared counter is a
   Google Apps Script web app that only stores totals, never who tapped. */
(function () {
  var API = 'https://script.google.com/macros/s/AKfycbwQGo02yXqqFfw34e_3Tj3dXg5gNu1WSCSDVST0yOOKJvCuLkJ6HDs_wmN8WuN9CnY5/exec';
  var GOALS = [1000, 10000, 100000, 1000000];
  var KEY = 'shema-log';
  var box = document.getElementById('tracker');
  if (!box) return;
  var S = Object.assign({
    start: 'Start your streak today', day1: '🔥 1 day', days: '🔥 {n} days in a row',
    with1: '1 day with Shema so far', withn: '{n} days with Shema so far',
    week: '⭐ <strong>A full week!</strong> If the first paragraph feels natural, you’re ready to add the second and third paragraphs.',
    min: 'Your daily minimum: the first line, Baruch shem, and the first paragraph (V’ahavta).',
    m: '☀️ I said the morning Shema', n: '🌙 I said the night Shema', m_done: '✓ Morning Shema said', n_done: '✓ Night Shema said',
    saving: 'Saving…', cheer: '🎉 Yasher koach! You said Shema #{n}.', cheer_local: '🎉 Yasher koach! Saved on your phone.'
  }, window.TK_STR || {});
  function t(k, n) { return S[k].replace('{n}', n); }

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  // A "Shema day" runs until 4 AM, so a night Shema said after midnight still counts for the evening before.
  function dayKey(offsetDays) {
    var t = new Date(Date.now() - 4 * 3600e3);
    t.setDate(t.getDate() - (offsetDays || 0));
    return t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate();
  }
  function streak(log) {
    var n = 0, i = log[dayKey(0)] ? 0 : 1;
    while (log[dayKey(i)]) { n++; i++; }
    return n;
  }
  function fmt(n) { return Number(n).toLocaleString(); }

  var $ = function (id) { return document.getElementById(id); };
  var mBtn = $('tk-morning'), nBtn = $('tk-night');

  function renderMine() {
    var log = load(), today = log[dayKey(0)] || {}, s = streak(log), days = Object.keys(log).length;
    mBtn.disabled = !!today.m; nBtn.disabled = !!today.n;
    mBtn.innerHTML = today.m ? S.m_done : S.m;
    nBtn.innerHTML = today.n ? S.n_done : S.n;
    $('tk-streak').textContent = s ? (s === 1 ? S.day1 : t('days', fmt(s))) : S.start;
    $('tk-days').textContent = days ? (days === 1 ? S.with1 : t('withn', fmt(days))) : '';
    $('tk-step').innerHTML = days >= 7 ? S.week : S.min;
  }

  function renderAll(total) {
    if (total == null) { $('tk-global').hidden = true; return; }
    var goal = GOALS[GOALS.length - 1];
    for (var i = 0; i < GOALS.length; i++) { if (total < GOALS[i]) { goal = GOALS[i]; break; } }
    $('tk-total').textContent = fmt(total);
    $('tk-goal').textContent = fmt(goal);
    $('tk-bar').style.width = Math.max(1.5, Math.min(100, total / goal * 100)) + '%';
    $('tk-global').hidden = false;
  }

  function call(q) {
    return fetch(API + q).then(function (r) { return r.json(); }).then(function (d) { renderAll(d.total); return d.total; })
      .catch(function () { renderAll(null); return null; });
  }

  function tap(kind) {
    var log = load(), k = dayKey(0);
    log[k] = log[k] || {};
    if (log[k][kind === 'morning' ? 'm' : 'n']) return;
    log[k][kind === 'morning' ? 'm' : 'n'] = 1;
    save(log); renderMine();
    $('tk-cheer').textContent = S.saving;
    call('?action=add&kind=' + kind).then(function (total) {
      $('tk-cheer').textContent = total ? t('cheer', fmt(total)) : S.cheer_local;
    });
  }

  mBtn.addEventListener('click', function () { tap('morning'); });
  nBtn.addEventListener('click', function () { tap('night'); });
  renderMine();
  call('?action=get');
})();
