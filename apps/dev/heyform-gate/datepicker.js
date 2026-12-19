// Calendar for HeyForm's date questions (added to /form/<id> pages by heyform-gate's nginx, like runaway.js).
// HeyForm only shows three text boxes (MM / DD / YYYY). This adds a "📅 Pick a date" button under them that
// opens a small month calendar drawn in the page (same look on every phone/browser; the native date
// picker was glitchy on iPhones). Tapping a day types it into HeyForm's boxes, so HeyForm still validates
// and saves it as usual. Past days can't be picked. The boxes are never focused (no keyboard pops up).
(function () {
  'use strict';
  var setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September',
    'October', 'November', 'December'];
  var DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  function fill(input, value) {
    if (!input) return;
    setValue.call(input, value);                          // React tracks .value; the native setter + an
    input.dispatchEvent(new Event('input', { bubbles: true }));   // input event makes it see the change
  }

  // One box at a time with a pause: HeyForm merges each box into the date from its last render,
  // so three changes in the same instant would keep only the last one.
  function setDate(root, y, m, d) {
    var steps = [['month', String(m + 1).padStart(2, '0')], ['day', String(d).padStart(2, '0')], ['year', String(y)]];
    (function next(i) {
      if (i >= steps.length) return;
      fill(root.querySelector('.heyform-date-item-' + steps[i][0] + ' input'), steps[i][1]);
      setTimeout(function () { next(i + 1); }, 80);
    })(0);
  }

  // The date already in HeyForm's boxes, if it's complete.
  function current(root) {
    function v(k) { var el = root.querySelector('.heyform-date-item-' + k + ' input'); return el ? parseInt(el.value, 10) : NaN; }
    var y = v('year'), m = v('month'), d = v('day');
    return (y > 999 && m >= 1 && m <= 12 && d >= 1) ? { y: y, m: m - 1, d: d } : null;
  }

  function el(tag, css, text) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (text != null) e.textContent = text;
    return e;
  }

  function addPicker(root) {
    if (root.dataset.calendar) return;
    root.dataset.calendar = '1';
    var ref = root.querySelector('input');
    var color = ref ? getComputedStyle(ref).color : '#D6336C';
    var font = ref ? getComputedStyle(ref).fontFamily : 'inherit';

    var box = el('div', 'position:relative;margin-top:16px;font-family:' + font + ';');
    var btn = el('button', 'display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border-radius:8px;' +
      'cursor:pointer;font-size:18px;font-family:inherit;border:1px solid ' + color + ';color:' + color +
      ';background:transparent;-webkit-tap-highlight-color:transparent;', '📅 Pick a date');
    btn.type = 'button';
    var cal = el('div', 'display:none;position:absolute;left:0;top:calc(100% + 8px);z-index:50;width:296px;' +
      'max-width:calc(100vw - 32px);box-sizing:border-box;padding:12px;border-radius:12px;background:#fff;' +
      'box-shadow:0 8px 28px rgba(0,0,0,.18);color:#333;user-select:none;-webkit-user-select:none;');
    box.appendChild(btn);
    box.appendChild(cal);
    root.parentNode.insertBefore(box, root.nextSibling);

    var now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var view = { y: today.getFullYear(), m: today.getMonth() };

    function draw() {
      cal.textContent = '';
      var picked = current(root);
      var head = el('div', 'display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;');
      var minMonth = view.y === today.getFullYear() && view.m === today.getMonth();
      function nav(label, delta, disabled) {
        var b = el('button', 'width:36px;height:36px;border:0;border-radius:8px;font-size:20px;line-height:1;cursor:pointer;' +
          'background:transparent;color:' + (disabled ? '#ccc' : color) + ';-webkit-tap-highlight-color:transparent;', label);
        b.type = 'button';
        b.disabled = disabled;
        b.setAttribute('aria-label', delta < 0 ? 'Previous month' : 'Next month');
        b.addEventListener('click', function (e) {
          e.stopPropagation();
          view.m += delta;
          if (view.m < 0) { view.m = 11; view.y--; }
          if (view.m > 11) { view.m = 0; view.y++; }
          draw();
        });
        return b;
      }
      head.appendChild(nav('‹', -1, minMonth));
      head.appendChild(el('div', 'font-weight:600;font-size:16px;', MONTHS[view.m] + ' ' + view.y));
      head.appendChild(nav('›', 1, false));
      cal.appendChild(head);

      var grid = el('div', 'display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center;');
      DAYS.forEach(function (d) { grid.appendChild(el('div', 'font-size:12px;color:#999;padding:4px 0;', d)); });
      var first = new Date(view.y, view.m, 1).getDay(), count = new Date(view.y, view.m + 1, 0).getDate();
      for (var i = 0; i < first; i++) grid.appendChild(el('div'));
      for (var d = 1; d <= count; d++) {
        var date = new Date(view.y, view.m, d);
        var past = date < today;
        var isPicked = picked && picked.y === view.y && picked.m === view.m && picked.d === d;
        var isToday = date.getTime() === today.getTime();
        var cell = el('button', 'height:36px;border:0;border-radius:50%;font-size:15px;font-family:inherit;' +
          'cursor:' + (past ? 'default' : 'pointer') + ';-webkit-tap-highlight-color:transparent;' +
          'background:' + (isPicked ? color : 'transparent') + ';' +
          'color:' + (isPicked ? '#fff' : past ? '#ccc' : '#333') + ';' +
          (isToday && !isPicked ? 'box-shadow:inset 0 0 0 1px ' + color + ';' : ''), String(d));
        cell.type = 'button';
        cell.disabled = past;
        (function (day) {
          cell.addEventListener('click', function (e) {
            e.stopPropagation();
            setDate(root, view.y, view.m, day);
            close();
          });
        })(d);
        grid.appendChild(cell);
      }
      cal.appendChild(grid);
    }

    function open() {
      var p = current(root);
      if (p && new Date(p.y, p.m, p.d) >= today) { view.y = p.y; view.m = p.m; }
      draw();
      cal.style.display = 'block';
      // keep the whole calendar on screen
      var r = cal.getBoundingClientRect();
      if (r.bottom > innerHeight - 8) cal.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    function close() { cal.style.display = 'none'; }

    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (cal.style.display === 'block') close(); else open();
    });
    cal.addEventListener('click', function (e) { e.stopPropagation(); });
    document.addEventListener('click', function (e) { if (!box.contains(e.target)) close(); });
    // Enter inside the calendar must not submit HeyForm's question
    box.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); e.stopPropagation(); });
  }

  // HeyForm draws one question at a time; check for a new date question a few times a second.
  setInterval(function () {
    var roots = document.querySelectorAll('.heyform-date-root');
    for (var i = 0; i < roots.length; i++) addPicker(roots[i]);
  }, 300);
})();
