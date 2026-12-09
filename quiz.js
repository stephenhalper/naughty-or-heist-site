/* What's Your Criminal Alter Ego? Five questions, six results, no email needed. */
(function () {
  'use strict';
  var box = document.getElementById('quiz-box');
  if (!box) return;
  var track = window.nohTrack || function () {};

  var R = {
    M: { name: 'The Mastermind', tag: 'Has a backup plan for their backup plan.', img: 'q-mastermind', color: '#211b35',
      desc: "You've already planned three betrayals, two escape routes, and what you're wearing to the victory party.", share: 'Would you trust me with the jewels?' },
    S: { name: 'The Smooth Criminal', tag: 'Lies so beautifully you almost thank them.', img: 'q-smooth', color: '#1f3129',
      desc: "You could talk your way out of a locked vault. Nobody knows whether you're lying, including you.", share: 'Would you believe a word I say?' },
    C: { name: 'The Chaos Agent', tag: 'The reason we have a backup plan.', img: 'q-chaos', color: '#3c2529',
      desc: 'Nobody remembers inviting you. Nobody regrets it. Nothing has gone according to plan.', share: 'Would you let me near the alarm?' },
    D: { name: 'The Double-Crosser', tag: 'Would sell your alibi for an upgrade.', img: 'q-double', color: '#342a1c',
      desc: "You're loyal, trustworthy, and dependable. At least, that's what you tell everyone.", share: 'Would you split the loot with me?' },
    G: { name: 'The Disguise Artist', tag: 'Your curtains are now a fashion statement.', img: 'q-disguise', color: '#2e2c45',
      desc: "A curtain, a questionable hat, and three minutes alone. Somehow, you're an entirely different person.", share: 'Would you recognize me at the party?' },
    W: { name: 'The Wild Card', tag: 'Not even they know their next move.', img: 'q-wild', color: '#332c27',
      desc: "Your crew has stopped asking what you're doing. They just hope it works.", share: 'Would you put me on your crew?' }
  };
  // Each answer scores two results (2 points primary, 1 point secondary); totals are balanced across all six.
  var Q = [
    { q: 'The lights go out mid-heist. You…', a: [
      ['Already counted the steps to the vault.', 'M', 'D'],
      ['Grab the nearest curtain and become someone new.', 'G', 'W'],
      ['Laugh, shriek, and knock over something priceless.', 'C', 'W'],
      ['Whisper "follow me" to a total stranger.', 'S', 'C']] },
    { q: 'Security stops you at the door. You…', a: [
      ['Charm them until they apologize to you.', 'S', 'D'],
      ['Insist you\'re the evening\'s entertainment. Then entertain.', 'W', 'G'],
      ['Point at your partner: "Ask them. They know everything."', 'C', 'D'],
      ['Produce an invitation you forged last Tuesday.', 'M', 'G']] },
    { q: 'Time to split the loot. You…', a: [
      ['Count it twice. Then count your partners.', 'M', 'D'],
      ['Suggest double or nothing on a coin flip.', 'W', 'C'],
      ['Hug everyone warmly while lifting a little extra.', 'D', 'S'],
      ['Blow your share on a fabulous getaway outfit.', 'G', 'W']] },
    { q: 'Your secret party skill?', a: [
      ['A poker face that never cracks.', 'M', 'S'],
      ['Turning a scarf, a belt and a lampshade into couture.', 'G', 'C'],
      ['Starting a dance-off nobody asked for.', 'C', 'W'],
      ['Remembering exactly who said what, and when.', 'D', 'M']] },
    { q: 'The Final Con: Trust or Double Cross?', a: [
      ['Trust. Loyalty is my best disguise.', 'G', 'S'],
      ['Double Cross. Obviously.', 'D', 'C'],
      ['Flip a coin and let fate decide.', 'W', 'C'],
      ['Smile, say Trust, decide at the last second.', 'S', 'M']] }
  ];

  var i, score, last, startedQ = false;

  function start() {
    i = 0; score = { M: 0, S: 0, C: 0, D: 0, G: 0, W: 0 }; last = null;
    if (!startedQ) { startedQ = true; track('quiz-start'); }
    ask();
  }

  function ask() {
    var item = Q[i];
    box.innerHTML =
      '<p class="q-count">Question ' + (i + 1) + ' of ' + Q.length + '</p>' +
      '<div class="q-bar" aria-hidden="true"><span style="width:' + (i / Q.length * 100) + '%"></span></div>' +
      '<h3 class="q-text" tabindex="-1">' + item.q + '</h3>' +
      '<div class="q-answers">' + item.a.map(function (a, k) {
        return '<button type="button" class="q-ans" data-k="' + k + '">' + a[0] + '</button>';
      }).join('') + '</div>';
    box.querySelector('.q-text').focus({ preventScroll: true });
    box.querySelectorAll('.q-ans').forEach(function (b) {
      b.addEventListener('click', function () {
        var a = item.a[+b.getAttribute('data-k')];
        score[a[1]] += 2; score[a[2]] += 1; last = a[1];
        i++;
        if (i < Q.length) ask(); else result();
      });
    });
  }

  function winner() {
    var best = -1, keys = [];
    Object.keys(score).forEach(function (k) {
      if (score[k] > best) { best = score[k]; keys = [k]; } else if (score[k] === best) keys.push(k);
    });
    if (keys.length === 1) return keys[0];
    if (keys.indexOf(last) >= 0) return last;          // tie: the last answer's main pick breaks it
    return keys[Math.floor(Math.random() * keys.length)];
  }

  var current, cardReady = null;
  function result() {
    var k = winner(); current = R[k];
    track('quiz-complete', current.name.replace(/^The /, '').toLowerCase().replace(/[^a-z]+/g, '-'));
    box.innerHTML =
      '<div class="result" style="--rc:' + current.color + '">' +
      '<img src="img/' + current.img + '.webp" width="240" height="240" alt="">' +
      '<p class="label">Your criminal alter ego</p>' +
      '<h3 tabindex="-1">' + current.name + '</h3>' +
      '<p class="r-tag">' + current.tag + '</p>' +
      '<p>' + current.desc + '</p>' +
      (window.nohShare ? window.nohShare.buttons('quiz').replace('Recruit an accomplice', 'Share my result') : '') +
      '</div>' +
      '<p class="inline-cta"><a class="cta" href="#join" data-cta="quiz">Join the Crew</a> <span>Every crew needs one of you.</span></p>' +
      '<button type="button" class="ghost" id="quiz-again">Retake the quiz</button>';
    box.querySelector('.result h3').focus({ preventScroll: false });
    if (window.nohShare) window.nohShare.wire(box, function () {
      return 'Apparently, I\'m ' + current.name + '. ' + current.share + ' Find out your criminal alter ego at';
    }, function () { return cardReady; });
    cardReady = null; cardFile().then(function (f) { cardReady = f; });
    document.getElementById('quiz-again').addEventListener('click', start);
  }

  // A branded result card image for share sheets that accept files (most phones).
  function cardFile() {
    return new Promise(function (resolve) {
      try {
        var W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
        var g = c.getContext('2d');
        var img = new Image();
        img.onload = function () {
          g.fillStyle = current.color; g.fillRect(0, 0, W, H);
          g.drawImage(img, 140, 110, 800, 800);
          var grd = g.createLinearGradient(0, 640, 0, 910); grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, current.color);
          g.fillStyle = grd; g.fillRect(140, 640, 800, 272);
          g.strokeStyle = 'rgba(217,190,132,0.7)'; g.lineWidth = 4; g.strokeRect(40, 40, W - 80, H - 80);
          g.textAlign = 'center'; g.fillStyle = '#bfae98'; g.font = '700 30px "Atkinson Hyperlegible Next", sans-serif';
          g.fillText('MY CRIMINAL ALTER EGO', W / 2, 960);
          g.fillStyle = '#d9be84'; g.font = '800 84px "Bodoni Moda", Georgia, serif'; g.fillText(current.name, W / 2, 1060);
          g.fillStyle = '#f3ead8'; g.font = '400 40px "Atkinson Hyperlegible Next", sans-serif'; g.fillText(current.tag, W / 2, 1130);
          g.fillStyle = '#d9be84'; g.font = '700 34px "Atkinson Hyperlegible Next", sans-serif'; g.fillText('NAUGHTYORHEIST.COM', W / 2, 1240);
          c.toBlob(function (b) { resolve(b ? [new File([b], 'criminal-alter-ego.jpg', { type: 'image/jpeg' })] : null); }, 'image/jpeg', 0.88);
        };
        img.onerror = function () { resolve(null); };
        img.src = 'img/' + current.img + '.webp';
      } catch (e) { resolve(null); }
    });
  }

  document.getElementById('quiz-start').addEventListener('click', start);
})();
