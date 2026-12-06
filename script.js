(function () {
  var BILLION = 1e9;
  var birth = null, target = null, timer = null;
  var $ = function (id) { return document.getElementById(id); };

  function pad(n) { return String(n).padStart(2, '0'); }

  // Format a date as "Weekday, yyyy/mm/dd at hh:mm:ss"
  function fmtDate(d) {
    var wd = d.toLocaleString(undefined, { weekday: 'long' });
    return wd + ', ' + d.getFullYear() + '/' + pad(d.getMonth() + 1) + '/' + pad(d.getDate()) +
      ' at ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }

  // Auto-insert slashes while typing the date of birth
  $('dob').addEventListener('input', function () {
    var v = this.value.replace(/\D/g, '').slice(0, 8);
    if (v.length > 6) v = v.slice(0, 4) + '/' + v.slice(4, 6) + '/' + v.slice(6);
    else if (v.length > 4) v = v.slice(0, 4) + '/' + v.slice(4);
    this.value = v;
  });

  function tick() {
    var now = new Date();
    var secs = Math.floor((now - birth) / 1000);
    $('age').textContent = secs.toLocaleString();

    var pct = Math.min(100, secs / BILLION * 100);
    $('fill').style.width = pct + '%';
    $('pct').textContent = pct.toFixed(4) + '% of the way to 1,000,000,000';

    var left = target - now;
    if (left > 0) {
      var t = Math.floor(left / 1000);
      $('d').textContent = Math.floor(t / 86400).toLocaleString();
      $('h').textContent = pad(Math.floor(t % 86400 / 3600));
      $('m').textContent = pad(Math.floor(t % 3600 / 60));
      $('s').textContent = pad(t % 60);
    } else {
      showPassed(now);
    }
  }

  function showPassed(now) {
    $('cd').hidden = true;
    $('cal').hidden = true;
    $('gcal').hidden = true;
    $('mlabel').textContent = 'You turned 1 billion seconds old on';
    var days = Math.floor((now - target) / 86400000);
    var p = $('passed');
    p.hidden = false;
    p.textContent = days === 0
      ? 'That milestone happened today. Congratulations!'
      : 'That was ' + days.toLocaleString() + ' day' + (days === 1 ? '' : 's') + ' ago.';
  }

  // ---- Calendar reminder (.ics file) ----
  function icsStamp(d) {
    return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + 'T' +
      pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) + 'Z';
  }

  function buildIcs() {
    var end = new Date(target.getTime() + 60 * 1000);
    var remind = new Date(target.getTime());
    remind.setDate(remind.getDate() - 1);
    remind.setHours(9, 0, 0, 0);
    var minsBefore = Math.round((target - remind) / 60000);
    return [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//1 Billion Seconds//EN', 'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      'UID:' + target.getTime() + '@one-billion-seconds',
      'DTSTAMP:' + icsStamp(new Date()),
      'DTSTART:' + icsStamp(target),
      'DTEND:' + icsStamp(end),
      'SUMMARY:I turn 1 billion seconds old!',
      'DESCRIPTION:The moment I turn 1 billion seconds old!',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:1 billion seconds is tomorrow', 'TRIGGER:-PT' + minsBefore + 'M', 'END:VALARM',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:1 billion seconds is now', 'TRIGGER:PT0S', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
  }

  async function saveFile(name, text) {
    // Hosted viewers provide a downloads capability; plain browsers use a normal download.
    try {
      if (window.claude && window.claude.use) {
        var dl = await window.claude.use('downloads');
        if (dl) { await dl.save({ filename: name, data: text }); return; }
      }
    } catch (err) { return; }
    var url = URL.createObjectURL(new Blob([text], { type: 'text/calendar' }));
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  $('cal').addEventListener('click', function () {
    if (target) saveFile('1-billion-seconds.ics', buildIcs());
  });

  // Opens Google Calendar with the event pre-filled; the user just clicks Save
  $('gcal').addEventListener('click', function () {
    if (!target) return;
    var end = new Date(target.getTime() + 60 * 1000);
    var url = 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
      '&text=' + encodeURIComponent('I turn 1 billion seconds old!') +
      '&dates=' + icsStamp(target) + '/' + icsStamp(end) +
      '&details=' + encodeURIComponent('The moment I turn 1 billion seconds old!');
    window.open(url, '_blank', 'noopener');
  });

  $('form').addEventListener('submit', function (e) {
    e.preventDefault();
    var err = $('error');
    err.textContent = '';
    var date = $('dob').value;
    var time = $('tob').value || '00:00';
    if (!date) { err.textContent = 'Please enter a date of birth.'; return; }

    var m = /^(\d{4})\/(\d{2})\/(\d{2})$/.exec(date);
    var tp = time.split(':');
    var b = m ? new Date(+m[1], +m[2] - 1, +m[3], +tp[0], +tp[1]) : null;
    if (!b || b.getDate() !== +m[3] || b.getMonth() !== +m[2] - 1 || +m[1] < 1900) {
      err.textContent = 'Please enter a valid date as yyyy/mm/dd.';
      return;
    }
    if (b > new Date()) { err.textContent = 'Birth date can’t be in the future.'; return; }

    birth = b;
    target = new Date(b.getTime() + BILLION * 1000);

    $('mdate').textContent = fmtDate(target);
    $('results').hidden = false;
    $('cd').hidden = false;
    $('cal').hidden = false;
    $('gcal').hidden = false;
    $('passed').hidden = true;
    $('mlabel').textContent = 'You will turn 1 billion seconds old on';

    clearInterval(timer);
    tick();
    timer = setInterval(tick, 250);
  });
})();
