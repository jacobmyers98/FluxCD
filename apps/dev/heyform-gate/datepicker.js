// Calendar for HeyForm's date questions (added to /form/<id> pages by heyform-gate's nginx, like runaway.js).
// HeyForm only shows three text boxes (MM / DD / YYYY). This adds a "📅 Pick a date" button under them that
// opens the browser's own date picker (the phone's calendar wheel/sheet on iOS/Android) and types the chosen
// date into HeyForm's boxes, so HeyForm still validates and saves it as usual. Past days can't be picked.
(function () {
  'use strict';
  var setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;

  function fill(input, value) {
    if (!input) return;
    input.focus();
    setValue.call(input, value);                       // React tracks .value; the native setter + an
    input.dispatchEvent(new Event('input', { bubbles: true }));   // input event makes it see the change
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function addPicker(root) {
    if (root.dataset.calendar) return;
    root.dataset.calendar = '1';
    var ref = root.querySelector('input');
    var cs = ref ? getComputedStyle(ref) : null;
    var color = cs ? cs.color : '#D6336C';

    var wrap = document.createElement('div');
    wrap.style.cssText = 'position:relative;display:inline-flex;align-items:center;gap:8px;margin-top:16px;' +
      'padding:10px 16px;border-radius:8px;cursor:pointer;font-size:18px;font-family:inherit;' +
      'border:1px solid ' + color + ';color:' + color + ';background:transparent;';
    wrap.textContent = '📅 Pick a date';

    var picker = document.createElement('input');
    picker.type = 'date';
    picker.min = today();
    picker.setAttribute('aria-label', 'Pick a date');
    // invisible, but covering the whole button: a tap lands on the real date input (needed on iPhone)
    picker.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;border:0;margin:0;padding:0;font-size:16px;';
    picker.addEventListener('click', function () { try { picker.showPicker(); } catch (e) { /* older browsers open it themselves */ } });
    picker.addEventListener('change', function () {
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(picker.value);
      if (!m) return;
      // One box at a time with a pause: HeyForm merges each box into the date from its last render,
      // so three changes in the same instant would keep only the last one.
      var steps = [['month', m[2]], ['day', m[3]], ['year', m[1]]];
      (function next(i) {
        if (i >= steps.length) {
          var year = root.querySelector('.heyform-date-item-year input');
          if (year) year.blur();
          return;
        }
        fill(root.querySelector('.heyform-date-item-' + steps[i][0] + ' input'), steps[i][1]);
        setTimeout(function () { next(i + 1); }, 80);
      })(0);
    });
    wrap.appendChild(picker);
    root.parentNode.insertBefore(wrap, root.nextSibling);
  }

  // HeyForm draws one question at a time; check for a new date question a few times a second.
  setInterval(function () {
    var roots = document.querySelectorAll('.heyform-date-root');
    for (var i = 0; i < roots.length; i++) addPicker(roots[i]);
  }, 300);
})();
