/* Text edit mode for grosses-vor.
   Open the page with #edit at the end of the URL.
   Edits are stored in localStorage of this browser only.
   Export downloads a clean index.html with all edits applied. */
(function () {
  'use strict';

  var KEY = 'grosses-vor-text-v1';
  var MODE_KEY = KEY + '-mode';
  var SELECTOR = '.label, .h1, .h2, .h3, .body, .row-title, .row-desc, .row-quote, .row-more, .list li, ' +
    '.hero-meta-label, .hero-meta-value, .caption, .compare-title, .compare-desc, ' +
    '.timeline-date, .timeline-title, .timeline-desc, .timeline-value, ' +
    '.perspektive-label, .perspektive-title, .perspektive-desc, .big-number, .footer-copy, .wall-hint';
  var EXCLUDE = '#total, .header, .wall-notes, .toggle, .ed-bar, .ed-note';

  /* Collect editable elements in document order, skipping nested matches */
  function collect(root) {
    var found = [];
    Array.prototype.forEach.call(root.querySelectorAll(SELECTOR), function (el) {
      if (el.closest(EXCLUDE)) { return; }
      for (var i = 0; i < found.length; i++) {
        if (found[i].contains(el)) { return; }
      }
      found.push(el);
    });
    return found;
  }

  function read() {
    try { return JSON.parse(window.localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }

  function write() {
    try {
      if (Object.keys(edits).length) {
        window.localStorage.setItem(KEY, JSON.stringify(edits));
      } else {
        window.localStorage.removeItem(KEY);
      }
      return true;
    } catch (e) { return false; }
  }

  var nodes = collect(document);
  var originals = nodes.map(function (el) { return el.innerHTML; });
  var edits = read();
  var active = false;
  var bar = null;
  var countEl = null;
  var statusEl = null;

  /* Apply stored edits only where the original text still matches */
  var dropped = false;
  Object.keys(edits).forEach(function (k) {
    var i = parseInt(k, 10);
    var item = edits[k];
    if (nodes[i] && item && item.o === originals[i]) {
      nodes[i].innerHTML = item.n;
    } else {
      delete edits[k];
      dropped = true;
    }
  });
  if (dropped) { write(); }

  /* Styles for edit mode, toolbar and local note */
  var css = [
    '.ed-on [data-ed]{cursor:text;outline:1px dashed transparent;outline-offset:4px;transition:outline-color .15s}',
    '.ed-on [data-ed]:hover{outline-color:rgba(255,0,60,.6)}',
    '.ed-on [data-ed]:focus{outline:2px solid #FF003C;outline-offset:4px}',
    '.ed-on .section--red [data-ed]:hover,.ed-on .section--red [data-ed]:focus{outline-color:#fff}',
    '.ed-on .ed-changed{background:rgba(255,0,60,.08)}',
    '.ed-on .section--red .ed-changed,.ed-on .section--dark .ed-changed{background:rgba(255,255,255,.14)}',
    '.ed-on .reveal{opacity:1!important;transform:none!important}',
    '.ed-bar,.ed-note{position:fixed;bottom:16px;z-index:500;display:flex;flex-wrap:wrap;align-items:center;gap:8px;',
    'background:#1D1D1D;color:#fff;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.12em;border-radius:59px}',
    '.ed-bar{right:16px;max-width:calc(100% - 32px);padding:8px 8px 8px 20px}',
    '.ed-note{left:16px;padding:12px 20px}',
    '.ed-note a{color:#FF003C;text-decoration:underline}',
    '.ed-count{color:#FF003C}',
    '.ed-status{opacity:.6;font-weight:400}',
    '.ed-bar button{padding:10px 16px;border:1px solid rgba(255,255,255,.3);border-radius:59px;background:transparent;',
    'color:#fff;font:inherit;letter-spacing:inherit;text-transform:inherit;cursor:pointer}',
    '.ed-bar button:hover{background:#fff;color:#1D1D1D}',
    '.ed-bar .ed-primary{background:#FF003C;border-color:#FF003C}',
    '.ed-bar .ed-primary:hover{background:#fff;color:#FF003C;border-color:#fff}',
    '@media (max-width:640px){.ed-bar{left:16px;border-radius:20px}}',
    '@media print{.ed-bar,.ed-note{display:none}}'
  ].join('');
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  function count() {
    if (!countEl) { return; }
    var n = Object.keys(edits).length;
    countEl.textContent = n === 1 ? '1 \u00c4nderung' : n + ' \u00c4nderungen';
  }

  function status(text) {
    if (statusEl) { statusEl.textContent = text; }
  }

  function hostOf(node) {
    var el = node && node.nodeType === 3 ? node.parentElement : node;
    return el && el.closest ? el.closest('[data-ed]') : null;
  }

  /* Store the current state of one edited element */
  function sync(el) {
    var i = parseInt(el.getAttribute('data-ed'), 10);
    if (el.innerHTML === originals[i]) {
      delete edits[i];
    } else {
      edits[i] = { o: originals[i], n: el.innerHTML };
    }
    el.classList.toggle('ed-changed', !!edits[i]);
    status(write() ? 'Gespeichert' : 'Speichern nicht m\u00f6glich');
    count();
  }

  /* Insert a line break or plain text at the cursor */
  function insert(isBreak, text) {
    var ok = false;
    try { ok = document.execCommand(isBreak ? 'insertHTML' : 'insertText', false, isBreak ? '<br>' : text); } catch (e) { ok = false; }
    if (ok) { return; }
    var sel = window.getSelection();
    if (!sel || !sel.rangeCount) { return; }
    var r = sel.getRangeAt(0);
    r.deleteContents();
    var n = isBreak ? document.createElement('br') : document.createTextNode(text);
    r.insertNode(n);
    r.setStartAfter(n);
    r.collapse(true);
    sel.removeAllRanges();
    sel.addRange(r);
    var host = hostOf(n);
    if (host) { sync(host); }
  }

  function onInput(e) {
    var host = hostOf(e.target);
    if (host) { sync(host); }
  }

  function onKey(e) {
    if (!hostOf(e.target)) { return; }
    if (e.key === 'Enter') {
      e.preventDefault();
      insert(true, '');
    } else if (e.key === 'Escape') {
      e.target.blur();
    }
  }

  function onPaste(e) {
    if (!hostOf(e.target)) { return; }
    e.preventDefault();
    var data = e.clipboardData || window.clipboardData;
    var text = data ? data.getData('text') : '';
    insert(false, (text || '').replace(/\s+/g, ' '));
  }

  /* Prevent link navigation while editing text inside links */
  function onClick(e) {
    var a = e.target.closest ? e.target.closest('a') : null;
    if (a && (a.closest('[data-ed]') || a.querySelector('[data-ed]'))) { e.preventDefault(); }
  }

  /* Build a clean index.html from the original source plus edits */
  function exportFile() {
    status('Export l\u00e4uft ...');
    fetch(window.location.pathname, { cache: 'no-store' }).then(function (res) {
      if (!res.ok) { throw new Error('HTTP ' + res.status); }
      return res.text();
    }).then(function (src) {
      var doc = new DOMParser().parseFromString(src, 'text/html');
      var list = collect(doc);
      var applied = 0;
      Object.keys(edits).forEach(function (k) {
        var i = parseInt(k, 10);
        if (list[i] && list[i].innerHTML === edits[k].o) {
          list[i].innerHTML = edits[k].n;
          applied++;
        }
      });
      var html = '<!DOCTYPE html>\n' + doc.documentElement.outerHTML + '\n';
      /* Encode all non ASCII characters as numeric entities */
      html = html.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[^\x00-\x7F]/g, function (ch) {
        return '&#' + ch.codePointAt(0) + ';';
      });
      var blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'index.html';
      document.body.appendChild(a);
      a.click();
      window.setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      status('index.html heruntergeladen (' + applied + ' \u00c4nderungen)');
    }).catch(function () {
      status('Export fehlgeschlagen - bitte Seite online \u00f6ffnen');
    });
  }

  function resetAll() {
    if (!window.confirm('Alle lokalen Text\u00e4nderungen verwerfen?')) { return; }
    nodes.forEach(function (el, i) {
      el.innerHTML = originals[i];
      el.classList.remove('ed-changed');
    });
    edits = {};
    write();
    count();
    status('Zur\u00fcckgesetzt');
  }

  function button(label, fn, primary) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    if (primary) { b.className = 'ed-primary'; }
    b.addEventListener('click', fn);
    return b;
  }

  function removeNote() {
    var n = document.querySelector('.ed-note');
    if (n) { n.remove(); }
  }

  /* Small hint for the editor when local edits exist outside edit mode */
  function showNote() {
    if (!Object.keys(edits).length || document.querySelector('.ed-note')) { return; }
    var note = document.createElement('div');
    note.className = 'ed-note';
    note.appendChild(document.createTextNode('Lokale Text\u00e4nderungen aktiv'));
    var link = document.createElement('a');
    link.href = '#edit';
    link.textContent = 'Bearbeiten';
    note.appendChild(link);
    document.body.appendChild(note);
  }

  function enter() {
    if (active) { return; }
    active = true;
    try { window.sessionStorage.setItem(MODE_KEY, '1'); } catch (e) { /* ignore */ }
    document.body.classList.add('ed-on');
    nodes.forEach(function (el, i) {
      el.setAttribute('data-ed', String(i));
      el.setAttribute('contenteditable', 'true');
      el.setAttribute('spellcheck', 'true');
      el.classList.toggle('ed-changed', !!edits[i]);
    });
    document.addEventListener('input', onInput);
    document.addEventListener('keydown', onKey);
    document.addEventListener('paste', onPaste);
    document.addEventListener('click', onClick, true);
    removeNote();

    bar = document.createElement('div');
    bar.className = 'ed-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Textbearbeitung');
    var info = document.createElement('span');
    info.textContent = 'Bearbeiten';
    countEl = document.createElement('span');
    countEl.className = 'ed-count';
    statusEl = document.createElement('span');
    statusEl.className = 'ed-status';
    statusEl.setAttribute('aria-live', 'polite');
    bar.appendChild(info);
    bar.appendChild(countEl);
    bar.appendChild(statusEl);
    bar.appendChild(button('Exportieren', exportFile, true));
    bar.appendChild(button('Zur\u00fccksetzen', resetAll, false));
    bar.appendChild(button('Beenden', exit, false));
    document.body.appendChild(bar);
    count();
    status('Text anklicken und tippen');
  }

  function exit() {
    if (!active) { return; }
    active = false;
    try { window.sessionStorage.removeItem(MODE_KEY); } catch (e) { /* ignore */ }
    document.body.classList.remove('ed-on');
    nodes.forEach(function (el) {
      el.removeAttribute('data-ed');
      el.removeAttribute('contenteditable');
      el.removeAttribute('spellcheck');
      el.classList.remove('ed-changed');
    });
    document.removeEventListener('input', onInput);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('paste', onPaste);
    document.removeEventListener('click', onClick, true);
    if (bar) { bar.remove(); bar = null; countEl = null; statusEl = null; }
    if (window.location.hash === '#edit' && window.history.replaceState) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    showNote();
  }

  window.addEventListener('hashchange', function () {
    if (window.location.hash === '#edit') { enter(); }
  });

  var start = window.location.hash === '#edit';
  try { if (window.sessionStorage.getItem(MODE_KEY) === '1') { start = true; } } catch (e) { /* ignore */ }
  if (start) { enter(); } else { showNote(); }
})();
