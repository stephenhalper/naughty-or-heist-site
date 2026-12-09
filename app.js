/* Naughty or Heist site: attribution, analytics, waitlist, sticky CTA, sharing, mission preview. No dependencies. */
(function () {
  'use strict';

  /* ---------- Analytics (GoatCounter, free and cookie-free) ----------
     Set GOATCOUNTER_CODE to the code chosen at goatcounter.com (e.g. 'naughtyorheist').
     While it is empty nothing is sent anywhere; events are only kept in window.nohEvents. */
  var GOATCOUNTER_CODE = 'naughtyorheist';
  var SITE = 'https://naughtyorheist.com/';
  window.nohEvents = [];

  if (GOATCOUNTER_CODE && !/[?&]notrack/.test(location.search)) {
    var gc = document.createElement('script');
    gc.async = true;
    gc.src = 'https://gc.zgo.at/count.js';
    gc.setAttribute('data-goatcounter', 'https://' + GOATCOUNTER_CODE + '.goatcounter.com/count');
    document.head.appendChild(gc);
  }

  // Events are named "<event>/<source>" so the dashboard can be read per traffic source.
  function track(name, extra) {
    var path = name + '/' + attr.source + (extra ? '/' + extra : '');
    window.nohEvents.push(path);
    function send() { window.goatcounter.count({ path: path, title: name, event: true }); }
    if (window.goatcounter && window.goatcounter.count) send();
    else if (GOATCOUNTER_CODE) { (window._nohQueue = window._nohQueue || []).push(send); }
  }
  // flush events queued before count.js loaded
  setInterval(function () {
    if (window._nohQueue && window.goatcounter && window.goatcounter.count) {
      var q = window._nohQueue; window._nohQueue = []; q.forEach(function (f) { f(); });
    }
  }, 1000);
  window.nohTrack = track;

  /* ---------- Attribution: ?from=tiktok and utm_* (first touch, kept for the visit) ---------- */
  var attr = (function () {
    var KEY = 'noh_attr';
    var saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) {}
    var p = new URLSearchParams(location.search);
    var src = p.get('utm_source') || p.get('from') || p.get('ref');
    if (!saved || src) {
      var refHost = '';
      try { refHost = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
      if (refHost === location.hostname) refHost = '';
      saved = {
        source: (src || refHost.replace(/^www\./, '') || 'direct').toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 40) || 'direct',
        medium: p.get('utm_medium') || '',
        campaign: p.get('utm_campaign') || '',
        content: p.get('utm_content') || '',
        landing: location.href.split('#')[0],
        isNew: true
      };
      try { sessionStorage.setItem(KEY, JSON.stringify(Object.assign({}, saved, { isNew: false }))); } catch (e) {}
    }
    return saved;
  })();
  window.nohAttr = attr;
  if (attr.isNew) track('land', attr.content ? attr.content.replace(/[^a-z0-9_-]/gi, '').slice(0, 40) : '');

  /* ---------- Waitlist forms (Kit, double opt-in) ---------- */
  // Instant phone alert for the owner via ntfy.sh. Sends only an event line and the traffic source, never the email address.
  var NTFY_TOPIC = 'noh-signups-cc4995954cf5';
  function ping(msg) {
    if (!NTFY_TOPIC) return;
    try { fetch('https://ntfy.sh/' + NTFY_TOPIC, { method: 'POST', body: msg + ' (from ' + attr.source + ')', keepalive: true }); } catch (e) {}
  }
  var JOINED = 'noh_joined';
  function joinedBefore() { try { return localStorage.getItem(JOINED) === '1'; } catch (e) { return false; } }

  document.querySelectorAll('form.tipoff').forEach(function (form) {
    var where = form.getAttribute('data-form');
    var btn = form.querySelector('button[type=submit]');
    var btnHTML = btn.innerHTML;
    var status = form.querySelector('.tip-status');
    var email = form.querySelector('input[type=email]');
    var started = false, sending = false;

    function open() { form.classList.add('open'); }
    form.addEventListener('focusin', function () {
      open();
      if (!started) { started = true; track('form-start', where); }
    });

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (sending) return;
      open();
      status.textContent = '';
      var v = email.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return fail('Please enter a valid email address.', email);
      if (!form.querySelector('input[name="fields[phone]"]:checked')) return fail('Pick your phone so we know which store to tip you off about.', form.querySelector('input[name="fields[phone]"]'));
      var age = form.querySelector('input[name=age_ok]');
      if (!age.checked) return fail('Please confirm you are 18 or older.', age);

      sending = true;
      btn.disabled = true;
      btn.textContent = 'Recruiting...';
      var data = new FormData(form);
      data.delete('age_ok');
      // Kit stores this as the subscriber's referrer, so each signup keeps its traffic source.
      data.append('referrer', attr.landing);
      try {
        var res = await fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(res.status);
        var json = await res.json();
        if (json.status === 'success') { return done(); }
        if (json.status === 'quarantined' && json.url) { track('signup-check', where); ping('Waitlist signup sent to Kit robot check'); location.href = json.url; return; }
        throw new Error('not accepted');
      } catch (err) {
        sending = false;
        btn.disabled = false;
        btn.innerHTML = btnHTML;
        track('signup-error', where);
        ping('Waitlist signup FAILED: ' + String(err && err.message || err).slice(0, 60));
        status.textContent = "That didn't go through. Check your email address and try again, or write to shhh@naughtyorheist.com.";
      }
    });

    function fail(msg, el) {
      status.textContent = msg;
      if (el) el.focus();
      return false;
    }

    function done() {
      // Only the first successful signup from this browser counts as a new conversion.
      ping('New Naughty or Heist waitlist signup');
      if (!joinedBefore()) { track('signup', where); }
      else { track('signup-repeat', where); }
      try { localStorage.setItem(JOINED, '1'); } catch (e) {}
      form.innerHTML =
        '<div class="done">' +
        '<p class="tip-done">You\'re in, accomplice.</p>' +
        '<p>Your identity has been recorded. Your alibi is being prepared.</p>' +
        '<p class="tip-note"><b>One last step:</b> confirm your email from the message we just sent. Not there in a few minutes? Check spam or promotions.</p>' +
        '<p>We\'ll be in touch when it\'s time to assemble the crew. In the meantime, recruit someone you definitely shouldn\'t trust.</p>' +
        shareButtons('signup') + '</div>';
      wireShare(form);
      var first = form.querySelector('.tip-done');
      first.setAttribute('tabindex', '-1'); first.focus();
    }
  });

  /* ---------- Sharing (native share sheet, copy-link fallback) ---------- */
  function shareURL(medium) {
    return SITE + '?utm_source=share&utm_medium=' + medium + '&utm_campaign=prelaunch';
  }
  function shareButtons(kind) {
    return '<div class="share-row" data-share="' + kind + '">' +
      '<button type="button" class="ghost" data-act="share">Recruit an accomplice</button>' +
      '<button type="button" class="ghost" data-act="copy">Copy link</button></div>';
  }
  async function share(kind, text, url, files) {
    var payload = { title: 'Naughty or Heist', text: text, url: url };
    try {
      if (files && navigator.canShare && navigator.canShare({ files: files })) {
        await navigator.share({ files: files, text: text + ' ' + url, title: 'Naughty or Heist' });
        track('share', kind); return 'shared';
      }
      if (navigator.share) { await navigator.share(payload); track('share', kind); return 'shared'; }
    } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
    return copy(kind, text + ' ' + url);
  }
  async function copy(kind, str) {
    try { await navigator.clipboard.writeText(str); }
    catch (e) {
      var t = document.createElement('textarea'); t.value = str; t.setAttribute('readonly', '');
      t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); } catch (e2) {} t.remove();
    }
    track('share-copy', kind);
    return 'copied';
  }
  function wireShare(root, textFn, filesFn) {
    root.querySelectorAll('.share-row').forEach(function (row) {
      var kind = row.getAttribute('data-share');
      row.addEventListener('click', async function (e) {
        var b = e.target.closest('button'); if (!b) return;
        var text = textFn ? textFn() : 'I just joined the crew for Naughty or Heist, the adult party game with a criminal streak. Want in?';
        var url = shareURL(kind);
        var r = b.getAttribute('data-act') === 'copy' ? await copy(kind, text + ' ' + url)
          : await share(kind, text, url, filesFn ? await filesFn() : null);
        if (r === 'copied') { var old = b.textContent; b.textContent = 'Link copied'; setTimeout(function () { b.textContent = old; }, 2200); }
      });
    });
  }
  window.nohShare = { buttons: shareButtons, wire: wireShare };

  /* ---------- In-page CTAs: go straight to the final form ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href="#join"]');
    if (!a) return;
    e.preventDefault();
    track('cta', a.getAttribute('data-cta') || 'link');
    var f = document.querySelector('#join form');
    document.getElementById('join').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    if (f) {
      f.classList.add('open');
      var em = f.querySelector('input[type=email]');
      if (em) setTimeout(function () { em.focus({ preventScroll: true }); }, 450);
    }
  });

  /* ---------- Sticky mobile CTA: only after the hero form is gone and before the final form ---------- */
  var sticky = document.getElementById('sticky');
  if (sticky && 'IntersectionObserver' in window) {
    var heroGone = false, finalSeen = false;
    var upd = function () { sticky.hidden = joinedBefore() || !heroGone || finalSeen; document.body.classList.toggle('has-sticky', !sticky.hidden); };
    new IntersectionObserver(function (en) { heroGone = !en[0].isIntersecting && en[0].boundingClientRect.top < 0; upd(); })
      .observe(document.getElementById('join-top'));
    new IntersectionObserver(function (en) { finalSeen = en[0].isIntersecting; upd(); }, { rootMargin: '0px 0px -10% 0px' })
      .observe(document.getElementById('join'));
  }

  /* ---------- Section engagement ---------- */
  if ('IntersectionObserver' in window) {
    [['modes', 'view-modes'], ['assignment', 'view-mission'], ['quiz', 'view-quiz'], ['join', 'view-final']].forEach(function (p) {
      var el = document.getElementById(p[0]); if (!el) return;
      var io = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { track(p[1]); io.disconnect(); }
      }, { threshold: 0.35 });
      io.observe(el);
    });
  }

  /* ---------- Your First Assignment (a taste of The Final Con) ---------- */
  var mission = document.getElementById('mission');
  if (mission) {
    var verdict = mission.querySelector('.verdict');
    var choices = mission.querySelectorAll('.choice');
    var startedM = false;
    var LINES = {
      'trust-trust': ['$5,000 each', 'Honor among thieves. Who knew? You both played fair and split it down the middle.'],
      'trust-cross': ['You: $2,000. Them: $7,000', 'Your partner thanks you for your trust. They\'ll be spending it on something shiny.'],
      'cross-trust': ['You: $7,000. Them: $2,000', 'Cold. Calculated. Magnificent. You may want to sit with your back to the wall for a while.'],
      'cross-cross': ['$0 each', 'Two double-crossers walk into a vault. Nobody walks out rich.']
    };
    choices.forEach(function (b) {
      b.addEventListener('click', function () {
        if (!startedM) { startedM = true; track('mission-start'); }
        var you = b.getAttribute('data-pick');
        var them = Math.random() < 0.5 ? 'trust' : 'cross';
        choices.forEach(function (c) { c.classList.toggle('picked', c === b); c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); });
        var l = LINES[you + '-' + them];
        verdict.innerHTML =
          '<p class="reveal">Your partner chose <b>' + (them === 'trust' ? 'Trust' : 'Double Cross') + '</b>.</p>' +
          '<p class="payout">' + l[0] + '</p><p>' + l[1] + '</p>' +
          '<p class="small">Your partner here was our test accomplice, choosing at random. Your real ones will be far more devious.</p>' +
          '<p class="inline-cta"><a class="cta" href="#join" data-cta="mission">Join the Crew</a> <span>Think your accomplices could do better?</span></p>' +
          '<button type="button" class="ghost again">Try again</button>';
        verdict.hidden = false;
        track('mission-complete', you + '-' + them);
        verdict.querySelector('.again').addEventListener('click', function () {
          verdict.hidden = true; choices.forEach(function (c) { c.classList.remove('picked'); c.removeAttribute('aria-pressed'); });
          choices[0].focus();
        });
      });
    });
  }
})();
