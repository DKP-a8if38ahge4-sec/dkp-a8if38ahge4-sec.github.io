/* Remove broken images so the colored placeholder stays visible */
(function () {
  'use strict';
  var imgs = document.querySelectorAll('.media img');
  for (var i = 0; i < imgs.length; i++) {
    (function (img) {
      if (img.complete && img.naturalWidth === 0) { img.remove(); return; }
      img.addEventListener('error', function () { img.remove(); });
    })(imgs[i]);
  }
})();

/* Booking widget: guests, dates, room type and price summary */
(function () {
  'use strict';
  var MONTHS = ['Januar', 'Februar', 'M\u00e4rz', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  var SHORT = ['Jan', 'Feb', 'M\u00e4r', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  var RATES = { einzel: 80, doppel: 100, familie: 120 };
  var ADULT_RATE = 25.83;
  var CHILD_RATE = 12.5;
  var LIMITS = { adults: [1, 10], children: [0, 8] };
  var state = { adults: 3, children: 0, rooms: 1, type: 'familie' };

  var $ = function (id) { return document.getElementById(id); };
  var arrival = $('arrival');
  var departure = $('departure');

  function parseDate(s) {
    var p = (s || '').split('-');
    if (p.length !== 3) { return null; }
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function euro(v) {
    return v.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' \u20ac';
  }
  function formatRange(a, b) {
    if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()) {
      return a.getDate() + '. \u2013 ' + b.getDate() + '. ' + MONTHS[b.getMonth()] + ' ' + b.getFullYear();
    }
    if (a.getFullYear() === b.getFullYear()) {
      return a.getDate() + '. ' + MONTHS[a.getMonth()] + ' \u2013 ' + b.getDate() + '. ' + MONTHS[b.getMonth()] + ' ' + b.getFullYear();
    }
    return a.getDate() + '. ' + MONTHS[a.getMonth()] + ' ' + a.getFullYear() + ' \u2013 ' + b.getDate() + '. ' + MONTHS[b.getMonth()] + ' ' + b.getFullYear();
  }

  function render() {
    $('outAdults').textContent = state.adults;
    $('outChildren').textContent = state.children;
    var btns = document.querySelectorAll('.counter button');
    for (var i = 0; i < btns.length; i++) {
      var key = btns[i].getAttribute('data-key');
      var step = +btns[i].getAttribute('data-step');
      var v = state[key] + step;
      btns[i].disabled = v < LIMITS[key][0] || v > LIMITS[key][1];
    }
    $('roomLabel').textContent = state.rooms === 1 ? 'Zimmer 1' : state.rooms + ' Zimmer';
    $('removeRoom').hidden = state.rooms === 1;
    $('addRoom').disabled = state.rooms >= 4;

    var a = parseDate(arrival.value);
    var b = parseDate(departure.value);
    if (a) { $('heroArrDay').textContent = pad(a.getDate()); $('heroArrMon').textContent = SHORT[a.getMonth()]; }
    if (b) { $('heroDepDay').textContent = pad(b.getDate()); $('heroDepMon').textContent = SHORT[b.getMonth()]; }
    if (!a || !b) { $('selRange').textContent = 'Bitte Reisedaten w\u00e4hlen'; $('selSummary').textContent = ''; return; }

    var nights = Math.round((b - a) / 86400000);
    if (nights <= 0) {
      $('selRange').textContent = formatRange(a, a);
      $('selSummary').textContent = 'Die Abreise muss nach der Anreise liegen.';
      return;
    }
    var perNight = state.rooms * RATES[state.type] + state.adults * ADULT_RATE + state.children * CHILD_RATE;
    var parts = [
      nights + (nights === 1 ? ' Nacht' : ' N\u00e4chte'),
      state.adults + (state.adults === 1 ? ' Erwachsener' : ' Erwachsene')
    ];
    if (state.children > 0) { parts.push(state.children + (state.children === 1 ? ' Kind' : ' Kinder')); }
    parts.push(state.rooms + ' Zimmer');
    parts.push(euro(perNight * nights));
    $('selRange').textContent = formatRange(a, b);
    $('selSummary').textContent = parts.join(' \u00b7 ');
  }

  /* Counter buttons */
  var counterBtns = document.querySelectorAll('.counter button');
  for (var i = 0; i < counterBtns.length; i++) {
    counterBtns[i].addEventListener('click', function () {
      var key = this.getAttribute('data-key');
      var v = state[key] + (+this.getAttribute('data-step'));
      if (v >= LIMITS[key][0] && v <= LIMITS[key][1]) { state[key] = v; render(); }
    });
  }
  $('addRoom').addEventListener('click', function () { if (state.rooms < 4) { state.rooms++; render(); } });
  $('removeRoom').addEventListener('click', function () { if (state.rooms > 1) { state.rooms--; render(); $('addRoom').focus(); } });

  /* Guests panel toggle */
  $('guestsToggle').addEventListener('click', function () {
    var open = this.getAttribute('aria-expanded') === 'true';
    this.setAttribute('aria-expanded', open ? 'false' : 'true');
    this.setAttribute('aria-label', open ? 'G\u00e4steauswahl ausklappen' : 'G\u00e4steauswahl einklappen');
    $('guestsBody').hidden = open;
  });

  /* Accordions */
  function setAcc(btn, open) {
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    $(btn.getAttribute('aria-controls')).hidden = !open;
  }
  var accBtns = document.querySelectorAll('.acc-btn');
  for (var j = 0; j < accBtns.length; j++) {
    accBtns[j].addEventListener('click', function () {
      setAcc(this, this.getAttribute('aria-expanded') !== 'true');
    });
  }

  /* Inputs */
  arrival.addEventListener('change', function () {
    var a = parseDate(arrival.value);
    var b = parseDate(departure.value);
    if (a && b && b <= a) {
      var n = new Date(a.getTime() + 86400000);
      departure.value = n.getFullYear() + '-' + pad(n.getMonth() + 1) + '-' + pad(n.getDate());
    }
    render();
  });
  departure.addEventListener('change', render);
  var radios = document.querySelectorAll('input[name="roomType"]');
  for (var k = 0; k < radios.length; k++) {
    radios[k].addEventListener('change', function () { state.type = this.value; render(); });
  }

  /* Hero date buttons jump to the booking panel */
  var heroDates = document.querySelectorAll('[data-open-dates]');
  for (var m = 0; m < heroDates.length; m++) {
    heroDates[m].addEventListener('click', function () {
      setAcc($('accDatesBtn'), true);
      $('buchen').scrollIntoView();
      arrival.focus({ preventScroll: true });
    });
  }

  /* Action buttons (demo feedback, no booking engine connected yet) */
  var actions = document.querySelectorAll('[data-action]');
  for (var q = 0; q < actions.length; q++) {
    actions[q].addEventListener('click', function () {
      $('bookingStatus').textContent = 'Danke! Deine ' + this.getAttribute('data-action') + ' f\u00fcr ' + $('selRange').textContent + ' wurde vorgemerkt. (Demo - Buchungsstrecke folgt)';
    });
  }

  /* Video placeholder */
  $('videoBtn').addEventListener('click', function () {
    this.setAttribute('aria-label', 'Imagefilm folgt in K\u00fcrze');
    this.innerHTML = '<svg class="ic" aria-hidden="true" focusable="false"><use href="#i-clock"/></svg>';
  });

  render();
})();

/* Motion: headline splits, scroll reveals, parallax, room pans */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) { return; }
  root.classList.add('motion');

  function $all(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  /* Wrap every word of the text nodes in a span.w (keeps links and br) */
  function splitWords(el, cls) {
    var count = 0;
    function walk(node) {
      var kids = Array.prototype.slice.call(node.childNodes);
      for (var i = 0; i < kids.length; i++) {
        var k = kids[i];
        if (k.nodeType === 3) {
          /* split on normal whitespace only, nbsp keeps words together */
          var parts = k.nodeValue.split(/([ \t\r\n]+)/);
          var frag = document.createDocumentFragment();
          for (var j = 0; j < parts.length; j++) {
            var p = parts[j];
            if (!p) { continue; }
            if (/^[ \t\r\n]+$/.test(p)) { frag.appendChild(document.createTextNode(p)); continue; }
            var w = document.createElement('span');
            w.className = 'w';
            w.style.setProperty('--i', count);
            w.textContent = p;
            frag.appendChild(w);
            count++;
          }
          node.replaceChild(frag, k);
        } else if (k.nodeType === 1 && k.tagName !== 'BR' && k.tagName !== 'svg') {
          if (k.classList.contains('albcard')) {
            k.style.setProperty('--i', count);
            count++;
          } else {
            walk(k);
          }
        }
      }
    }
    walk(el);
    el.classList.add(cls);
    return el.querySelectorAll('.w');
  }

  /* One-shot reveal observer */
  var io = new IntersectionObserver(function (entries) {
    for (var i = 0; i < entries.length; i++) {
      if (entries[i].isIntersecting) {
        entries[i].target.classList.add('is-in');
        io.unobserve(entries[i].target);
      }
    }
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });

  /* Headlines */
  $all('.hero h1, main h2, main h3, .site-footer .claim').forEach(function (h) {
    splitWords(h, 'split');
    io.observe(h);
  });

  /* Text blocks and cards, staggered per group */
  function reveal(sel, cls, step) {
    var groups = [];
    $all(sel).forEach(function (el) {
      var parent = el.parentNode;
      var idx = groups.indexOf(parent);
      if (idx === -1) { groups.push(parent); parent._rvCount = 0; }
      el.classList.add(cls);
      el.style.setProperty('--d', (parent._rvCount * step).toFixed(2) + 's');
      parent._rvCount++;
      io.observe(el);
    });
  }
  reveal('.hero-book, .card, .story, .family-grid p, .house, .review, .score, .booking .panel, .footer-col > *', 'rv', 0.12);
  reveal('.lounge, .room .media, .story .media, .family .media, .collage .media, .footer-grid .media', 'rv-img', 0.08);

  /* Room pans only run while the room is on screen */
  var live = new IntersectionObserver(function (entries) {
    for (var i = 0; i < entries.length; i++) {
      entries[i].target.classList.toggle('is-live', entries[i].isIntersecting);
    }
  }, { threshold: 0 });
  $all('.room-a, .room-b, .room-d').forEach(function (r) { live.observe(r); });

  /* Count up the review scores (keeps comma or dot as in the design) */
  var countIo = new IntersectionObserver(function (entries) {
    for (var i = 0; i < entries.length; i++) {
      if (!entries[i].isIntersecting) { continue; }
      countUp(entries[i].target);
      countIo.unobserve(entries[i].target);
    }
  }, { threshold: 0.6 });
  function countUp(b) {
    var m = b.textContent.match(/^(\d+)([.,])(\d+)(.*)$/);
    if (!m) { return; }
    var target = parseFloat(m[1] + '.' + m[3]);
    var decimals = m[3].length;
    var sep = m[2];
    var rest = m[4];
    var start = null;
    var dur = 1400;
    function frame(t) {
      if (start === null) { start = t; }
      var k = Math.min(1, (t - start) / dur);
      var eased = 1 - Math.pow(1 - k, 3);
      b.textContent = (target * eased).toFixed(decimals).replace('.', sep) + rest;
      if (k < 1) { requestAnimationFrame(frame); }
    }
    b.setAttribute('aria-label', b.textContent);
    requestAnimationFrame(frame);
  }
  $all('.score b').forEach(function (b) { countIo.observe(b); });

  /* Intro words light up with scroll progress */
  var intro = document.querySelector('.intro p');
  var introWords = intro ? splitWords(intro, 'lit-text') : [];

  /* Parallax targets: [element, speed, move whole element instead of img] */
  var par = [];
  function addPar(sel, speed, whole) {
    $all(sel).forEach(function (el) {
      if (!whole) { el.setAttribute('data-parallax', ''); }
      par.push({ el: el, speed: speed, whole: whole });
    });
  }
  addPar('.lounge', 0.12, false);
  addPar('.family .media', 0.1, false);
  addPar('.footer-grid .media', 0.08, false);
  var collageSpeeds = [0.06, -0.05, 0.09, -0.04, 0.05, -0.08, 0.07, -0.06];
  $all('.collage .media').forEach(function (el, i) {
    par.push({ el: el, speed: collageSpeeds[i % collageSpeeds.length], whole: true });
  });
  var wide = window.matchMedia('(min-width: 721px)');

  var ticking = false;
  function update() {
    ticking = false;
    var vh = window.innerHeight;

    for (var i = 0; i < par.length; i++) {
      var p = par[i];
      var r = p.el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) { continue; }
      var offset = (r.top + r.height / 2) - vh / 2;
      var y = -offset * p.speed;
      if (p.whole) {
        if (!wide.matches) { p.el.style.transform = ''; continue; }
        y = Math.max(-40, Math.min(40, y));
        p.el.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0)';
      } else {
        var slack = r.height * 0.075;
        y = Math.max(-slack, Math.min(slack, y));
        p.el.style.setProperty('--py', y.toFixed(1) + 'px');
      }
    }

    if (introWords.length) {
      var ir = intro.getBoundingClientRect();
      var prog = (vh * 0.85 - ir.top) / (vh * 0.35 + ir.height);
      prog = Math.max(0, Math.min(1, prog));
      var lit = Math.round(prog * introWords.length);
      for (var j = 0; j < introWords.length; j++) {
        introWords[j].classList.toggle('on', j < lit);
      }
    }
  }
  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();
})();
