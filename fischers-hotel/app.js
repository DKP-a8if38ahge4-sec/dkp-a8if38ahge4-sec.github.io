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
