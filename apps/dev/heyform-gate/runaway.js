// Runaway "No" button for the HeyForm date form (added to /form/<id> pages by heyform-gate's nginx).
// On the question whose title starts with TITLE, the real "No" choice is hidden and a look-alike copy
// takes its place; the copy jumps somewhere else when the mouse comes near, when it's tapped, or when
// "N" is pressed, so "No" can never be picked. HeyForm's own elements are only hidden, never moved
// (moving them would confuse HeyForm's React code).
(function () {
  'use strict';
  var TITLE = 'Do you want to go on a date';
  var NEAR = 100;      // px: how close the mouse may get on a computer
  var MARGIN = 16;     // px: keep the button this far from the screen edges
  var orig = null, clone = null;

  function visible(el) {
    if (!el || !el.isConnected) return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  }

  // The "No" choice of the date question, if it's on the page.
  function findNo() {
    var labels = document.querySelectorAll('.heyform-radio-label');
    for (var i = 0; i < labels.length; i++) {
      if (labels[i].textContent.trim() !== 'No') continue;
      var box = labels[i].closest('.heyform-radio') || labels[i].parentElement.parentElement;
      for (var up = box, n = 0; up && n < 8; up = up.parentElement, n++) {
        var t = up.querySelector('h1, h2, [class*="title"]');
        if (t && t.textContent.trim().indexOf(TITLE) === 0) return box;
      }
    }
    return null;
  }

  // Inline every computed style (the copy lives in <body>, away from the CSS rules of its old parents).
  function copyStyle(from, to) {
    var cs = getComputedStyle(from);
    for (var i = 0; i < cs.length; i++) to.style.setProperty(cs[i], cs.getPropertyValue(cs[i]));
    for (var j = 0; j < from.children.length && j < to.children.length; j++) copyStyle(from.children[j], to.children[j]);
  }

  function makeClone() {
    var r = orig.getBoundingClientRect();
    clone = orig.cloneNode(true);
    copyStyle(orig, clone);
    clone.removeAttribute('id');
    clone.setAttribute('aria-hidden', 'true');
    clone.style.position = 'fixed';
    clone.style.margin = '0';
    clone.style.left = r.left + 'px';
    clone.style.top = r.top + 'px';
    clone.style.width = r.width + 'px';
    clone.style.height = r.height + 'px';
    clone.style.zIndex = '2147483000';
    clone.style.transition = 'left .25s ease-out, top .25s ease-out';
    clone.style.cursor = 'pointer';
    clone.style.touchAction = 'none';
    clone.style.userSelect = 'none';
    clone.addEventListener('touchstart', block, { passive: false });
    clone.addEventListener('pointerdown', block, true);
    clone.addEventListener('click', block, true);
    document.body.appendChild(clone);
    orig.style.visibility = 'hidden';
    orig.style.opacity = '0'; // (some inner icons force visibility:visible)
  }

  // Jump to a random spot on screen, at least ~1.5 button widths away from (x, y).
  function jump(x, y) {
    if (!clone) makeClone();
    var w = clone.offsetWidth, h = clone.offsetHeight;
    // stay above HeyForm's bottom bar (~70px) and off the real buttons (Yes, Next, ...)
    var maxX = Math.max(MARGIN, innerWidth - w - MARGIN), maxY = Math.max(MARGIN, innerHeight - h - 80);
    var avoid = [].slice.call(document.querySelectorAll('button, .heyform-radio')).filter(function (el) {
      return el !== orig && el !== clone && !clone.contains(el) && visible(el);
    }).map(function (el) { return el.getBoundingClientRect(); });
    function bad(nx, ny) {
      if (x != null && Math.hypot(nx + w / 2 - x, ny + h / 2 - y) < Math.max(w, 120) * 1.5) return true;
      return avoid.some(function (r) { return nx < r.right + 8 && nx + w > r.left - 8 && ny < r.bottom + 8 && ny + h > r.top - 8; });
    }
    var nx, ny, tries = 0;
    do {
      nx = MARGIN + Math.random() * (maxX - MARGIN);
      ny = MARGIN + Math.random() * (maxY - MARGIN);
      tries++;
    } while (tries < 60 && bad(nx, ny));
    clone.style.left = nx + 'px';
    clone.style.top = ny + 'px';
  }

  function block(e) {
    e.preventDefault();
    e.stopPropagation();
    var p = e.touches && e.touches[0] ? e.touches[0] : e;
    jump(p.clientX, p.clientY);
  }

  function reset() {
    if (clone) clone.remove();
    clone = null;
    if (orig) { orig.style.visibility = ''; orig.style.opacity = ''; }
  }

  // Any press on the real "No" (before the copy exists) just makes it run.
  ['pointerdown', 'mousedown', 'touchstart', 'click'].forEach(function (type) {
    addEventListener(type, function (e) {
      if (orig && orig.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); block(e); }
    }, { capture: true, passive: false });
  });

  addEventListener('mousemove', function (e) {
    var el = clone || (visible(orig) ? orig : null);
    if (!el) return;
    var r = el.getBoundingClientRect();
    var dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right), dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
    if (Math.hypot(dx, dy) < (clone ? NEAR : NEAR / 2)) jump(e.clientX, e.clientY);
  }, true);

  // HeyForm's keyboard shortcut "N" would pick No.
  addEventListener('keydown', function (e) {
    if ((e.key === 'n' || e.key === 'N') && (clone || visible(orig)) && !/^(INPUT|TEXTAREA)$/.test((e.target.tagName || ''))) {
      e.preventDefault(); e.stopImmediatePropagation(); jump(null, null);
    }
  }, true);

  // Follow HeyForm moving between questions: attach to the date question's "No" when it shows up,
  // and remove the copy once that question is gone (answered with Yes, or scrolled away).
  setInterval(function () {
    var found = findNo();
    if (found !== orig) { reset(); orig = found; }
    if (clone && !visible(orig)) reset(); // (visibility:hidden keeps its size, so this still works)
  }, 300);
  addEventListener('resize', function () { if (clone) jump(null, null); });
})();
