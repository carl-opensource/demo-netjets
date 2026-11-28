/* CarlHost demo sites: shared behaviour. Nothing a visitor types is ever sent anywhere.
   Hooks: [data-rv] reveal · [data-menu] toggles · form[data-demo] · cart ([data-add], [data-cart-*]) · [data-countdown] · window.Demo */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  root.classList.add('js');
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var eur = function (n, dec) {
    var s = Math.abs(Number(n)).toFixed(dec === 0 ? 0 : 2).split('.');
    return (n < 0 ? '− ' : '') + '€ ' + s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (s[1] ? ',' + s[1] : '');
  };
  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };

  /* Toast */
  var toastEl, toastT;
  function toast(html, ms) {
    if (!toastEl) { toastEl = d.createElement('div'); toastEl.className = 'ch-toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite'); d.body.appendChild(toastEl); }
    toastEl.innerHTML = html;
    requestAnimationFrame(function () { toastEl.classList.add('on'); });
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, ms || 3800);
  }
  var DEMO = '<b>Demo</b> · nessun dato viene inviato.';

  /* Reveal */
  var rv = $$('[data-rv]');
  if (rv.length && 'IntersectionObserver' in window && !calm) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });

  /* Toggles: <button data-menu="id"> opens/closes #id (adds .open, body.menu-open) */
  $$('[data-menu]').forEach(function (b) {
    var t = d.getElementById(b.getAttribute('data-menu')); if (!t) return;
    var set = function (open) { t.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open)); d.body.classList.toggle('menu-open', open); };
    b.addEventListener('click', function () { set(!t.classList.contains('open')); });
    $$('a', t).forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && t.classList.contains('open')) { set(false); b.focus(); } });
  });

  /* Demo forms */
  $$('form[data-demo]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (f.reportValidity && !f.reportValidity()) return;
      var msg = f.getAttribute('data-demo');
      toast((msg ? msg + ' ' : '') + DEMO);
      f.dispatchEvent(new CustomEvent('demo:sent', { bubbles: true }));
    });
  });

  /* Countdown: data-countdown="2027-03-01T09:00" or "+3d" (relative, stable per visitor) */
  $$('[data-countdown]').forEach(function (el) {
    var v = el.getAttribute('data-countdown'), end;
    var m = /^\+(\d+)d$/.exec(v);
    if (m) { var k = 'demo-cd-' + location.pathname; end = store.get(k); if (!end || end < Date.now()) { end = Date.now() + (+m[1]) * 864e5 - 37 * 6e4; store.set(k, end); } }
    else end = new Date(v).getTime();
    var parts = { d: $('[data-d]', el), h: $('[data-h]', el), m: $('[data-m]', el), s: $('[data-s]', el) };
    var pad = function (n) { return String(n).padStart(2, '0'); };
    var tick = function () {
      var t = Math.max(0, end - Date.now());
      if (parts.d) parts.d.textContent = pad(Math.floor(t / 864e5));
      if (parts.h) parts.h.textContent = pad(Math.floor(t / 36e5) % 24);
      if (parts.m) parts.m.textContent = pad(Math.floor(t / 6e4) % 60);
      if (parts.s) parts.s.textContent = pad(Math.floor(t / 1e3) % 60);
    };
    tick(); setInterval(tick, 1000);
  });

  /* Cart: buttons [data-add="id"] data-name data-price [data-meta]; panel [data-cart-panel] with
     [data-cart-list] [data-cart-total] [data-cart-count] [data-cart-open] [data-cart-close] [data-checkout] [data-cart-free="60"] */
  var cart = null;
  (function () {
    var panel = $('[data-cart-panel]');
    if (!panel && !$('[data-add]')) return;
    var key = 'demo-cart2-' + location.pathname;
    var items = store.get(key) || [];
    var listeners = [];
    var lastFocus = null;
    function total() { return items.reduce(function (a, x) { return a + x.p * x.q; }, 0); }
    function count() { return items.reduce(function (a, x) { return a + x.q; }, 0); }
    function render() {
      $$('[data-cart-count]').forEach(function (c) { c.textContent = count(); c.classList.toggle('has', count() > 0); });
      $$('[data-cart-total]').forEach(function (c) { c.textContent = eur(total()); });
      var list = panel && $('[data-cart-list]', panel);
      if (list) {
        list.innerHTML = items.length ? items.map(function (x, i) {
          return '<div class="cl"><div class="cl-t"><b>' + x.n.replace(/</g, '&lt;') + '</b>' + (x.m ? '<small>' + x.m.replace(/</g, '&lt;') + '</small>' : '') + '</div>' +
            '<span class="cl-p">' + eur(x.p * x.q) + '</span>' +
            '<span class="cl-q"><button type="button" data-dec="' + i + '" aria-label="Togli uno">−</button><span>' + x.q + '</span><button type="button" data-inc="' + i + '" aria-label="Aggiungi uno">+</button></span>' +
            '<button type="button" class="cl-rm" data-rm="' + i + '">Rimuovi</button></div>';
        }).join('') : '<p class="cl-empty">' + (list.getAttribute('data-empty') || 'Il carrello è vuoto.') + '</p>';
      }
      var free = panel && $('[data-cart-free]', panel);
      if (free) {
        var goal = +free.getAttribute('data-cart-free'), left = Math.max(0, goal - total());
        free.style.setProperty('--p', Math.min(1, total() / goal));
        var lbl = $('[data-free-label]', free);
        if (lbl) lbl.textContent = left > 0 ? 'Ancora ' + eur(left) + ' per la spedizione gratuita' : 'Spedizione gratuita sbloccata';
      }
      $$('[data-checkout]').forEach(function (b) { b.disabled = !items.length; });
      listeners.forEach(function (fn) { fn(items); });
    }
    function save() { store.set(key, items); render(); }
    function add(id, n, p, m, q) {
      var x = items.find(function (y) { return y.id === id; });
      if (x) x.q += q || 1; else items.push({ id: id, n: n, p: +p, m: m || '', q: q || 1 });
      save();
      $$('[data-cart-count]').forEach(function (c) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); });
    }
    function open() { if (!panel) return; lastFocus = d.activeElement; panel.classList.add('open'); panel.removeAttribute('inert'); d.body.style.overflow = 'hidden'; var x = $('[data-cart-close]', panel); if (x) x.focus(); }
    function close() { if (!panel) return; panel.classList.remove('open'); panel.setAttribute('inert', ''); d.body.style.overflow = ''; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
    if (panel) panel.setAttribute('inert', '');
    d.addEventListener('click', function (e) {
      var a = e.target.closest('[data-add]');
      if (a) { add(a.getAttribute('data-add'), a.getAttribute('data-name'), a.getAttribute('data-price'), a.getAttribute('data-meta')); if (!a.hasAttribute('data-quiet')) { if (panel && a.hasAttribute('data-open')) open(); else toast('<b>Aggiunto</b> · ' + a.getAttribute('data-name').replace(/</g, '&lt;')); } return; }
      if (e.target.closest('[data-cart-open]')) { open(); return; }
      if (e.target.closest('[data-cart-close]')) { close(); return; }
      var t = e.target.closest('[data-inc],[data-dec],[data-rm]');
      if (t && panel && panel.contains(t)) {
        var i = +(t.getAttribute('data-inc') || t.getAttribute('data-dec') || t.getAttribute('data-rm'));
        if (t.hasAttribute('data-inc')) items[i].q++;
        else if (t.hasAttribute('data-dec')) { items[i].q--; if (!items[i].q) items.splice(i, 1); }
        else items.splice(i, 1);
        save(); return;
      }
      if (e.target.closest('[data-checkout]')) { toast('<b>Checkout demo</b> · qui si apre il pagamento (carta, PayPal, Satispay).'); }
    });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel && panel.classList.contains('open')) close(); });
    render();
    cart = { add: add, open: open, close: close, items: function () { return items; }, total: total, onChange: function (fn) { listeners.push(fn); fn(items); }, clear: function () { items = []; save(); } };
  })();


  /* Gesture hints. <body data-hint-scroll="text"> and/or data-hint-drag="#target|text" */
  (function () {
    var b = d.body, touch = matchMedia('(pointer: coarse)').matches;
    var ICON = {
      mouse: '<svg viewBox="0 0 34 34" aria-hidden="true"><rect x="10" y="3" width="14" height="24" rx="7" fill="none" stroke="#fff" stroke-width="2"/><rect class="wheel" x="16" y="8" width="2" height="5" rx="1" fill="#fff"/></svg>',
      fingerV: '<svg viewBox="0 0 34 34" aria-hidden="true"><g class="finger-v"><path d="M14 30v-9.5a2.2 2.2 0 0 1 4.4 0V24m0-5.5a2.2 2.2 0 0 1 4.4 0V24m0-4a2.2 2.2 0 0 1 4.4 0v5.5c0 3.5-2.5 6-6 6h-2c-2.4 0-4-1-5.2-2.8L10 23.4a2 2 0 0 1 3.4-2.1L14 22.5V11a2.2 2.2 0 0 1 4.4 0v7.5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g><path d="M8 9l3-4 3 4M11 5v9" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/></svg>',
      fingerH: '<svg viewBox="0 0 34 34" aria-hidden="true"><path d="M4 8h8M4 8l3-3M4 8l3 3M30 8h-8M30 8l-3-3M30 8l-3 3" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/><g class="finger-h"><path d="M14 31v-9.5a2.2 2.2 0 0 1 4.4 0V25m0-5.5a2.2 2.2 0 0 1 4.4 0V25m0-4a2.2 2.2 0 0 1 4.4 0v5.5c0 3.5-2.5 6-6 6h-2c-2.4 0-4-1-5.2-2.8L10 24.4a2 2 0 0 1 3.4-2.1L14 23.5V14a2.2 2.2 0 0 1 4.4 0v7.5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g></svg>',
      mouseH: '<svg viewBox="0 0 34 34" aria-hidden="true"><path d="M3 17h6M3 17l2.5-2.5M3 17l2.5 2.5M31 17h-6M31 17l-2.5-2.5M31 17l-2.5 2.5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/><g class="mouse-h"><rect x="12" y="7" width="10" height="17" rx="5" fill="none" stroke="#fff" stroke-width="2"/><path d="M17 7v5" stroke="#fff" stroke-width="2"/></g></svg>',
    };
    function pill(html, host) { var el = d.createElement('div'); el.className = 'ch-hint' + (host ? ' in-box' : ''); el.setAttribute('role', 'note'); el.innerHTML = html; (host || b).appendChild(el); return el; }
    var sc = b.getAttribute('data-hint-scroll');
    if (sc !== null) {
      var parts = (sc || '').split('|');
      var el = pill((touch ? ICON.fingerV : ICON.mouse) + '<span>' + (touch ? (parts[1] || 'Scorri con il dito verso l’alto') : (parts[0] || 'Usa la rotella del mouse per scorrere')) + '<small>' + (parts[2] || 'La scena cambia mentre scorri') + '</small></span>');
      var t1 = setTimeout(function () { if (scrollY < 40) el.classList.add('on'); }, 1400);
      var off = function () { if (scrollY > 60) { clearTimeout(t1); el.classList.remove('on'); removeEventListener('scroll', off); setTimeout(function () { el.remove(); }, 700); } };
      addEventListener('scroll', off, { passive: true });
    }
    var dr = b.getAttribute('data-hint-drag');
    if (dr) {
      var p2 = dr.split('|'), target = d.querySelector(p2[0]); if (!target) return;
      var host = target.parentElement; if (getComputedStyle(host).position === 'static') host = null;
      var el2 = pill((touch ? ICON.fingerH : ICON.mouseH) + '<span>' + (touch ? (p2[2] || 'Trascina con il dito per girarlo') : (p2[1] || 'Tieni premuto e trascina per girarlo')) + (p2[3] ? '<small>' + p2[3] + '</small>' : '') + '</span>', host);
      var shown = false;
      var io2 = new IntersectionObserver(function (es) { if (es[0].isIntersecting && !shown) { shown = true; setTimeout(function () { el2.classList.add('on'); }, 900); setTimeout(done, 7500); } }, { threshold: 0.4 });
      io2.observe(target);
      var done = function () { el2.classList.remove('on'); setTimeout(function () { el2.remove(); }, 700); io2.disconnect(); target.removeEventListener('pointerdown', done); };
      target.addEventListener('pointerdown', done);
    }
  })();

  window.Demo = { $: $, $$: $$, toast: toast, eur: eur, store: store, calm: calm, cart: cart, DEMO: DEMO };
})();
