/* Shema Million: daily "I said Shema" buttons, personal streak, and the shared counter.
   Personal progress stays on this device (localStorage). The shared counter is a
   Google Apps Script web app that only stores totals, never who tapped. */
(function () {
  var API = 'https://script.google.com/macros/s/AKfycbwQGo02yXqqFfw34e_3Tj3dXg5gNu1WSCSDVST0yOOKJvCuLkJ6HDs_wmN8WuN9CnY5/exec';
  var GOALS = [1000, 10000, 100000, 1000000];
  var KEY = 'shema-log';
  var box = document.getElementById('tracker');
  if (!box) return;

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
    mBtn.innerHTML = today.m ? '✓ Morning Shema said' : '☀️ I said the morning Shema';
    nBtn.innerHTML = today.n ? '✓ Night Shema said' : '🌙 I said the night Shema';
    $('tk-streak').textContent = s ? '🔥 ' + s + (s === 1 ? ' day' : ' days in a row') : 'Start your streak today';
    $('tk-days').textContent = days ? fmt(days) + (days === 1 ? ' day' : ' days') + ' with Shema so far' : '';
    $('tk-step').innerHTML = days >= 7
      ? '⭐ <strong>A full week!</strong> If the first paragraph feels natural, you’re ready to add the second and third paragraphs.'
      : 'Your daily minimum: the first line, Baruch shem, and the first paragraph (V’ahavta).';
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
    $('tk-cheer').textContent = 'Saving…';
    call('?action=add&kind=' + kind).then(function (t) {
      $('tk-cheer').textContent = t ? '🎉 Yasher koach! You said Shema #' + fmt(t) + '.' : '🎉 Yasher koach! Saved on your phone.';
    });
  }

  mBtn.addEventListener('click', function () { tap('morning'); });
  nBtn.addEventListener('click', function () { tap('night'); });
  renderMine();
  call('?action=get');
})();
