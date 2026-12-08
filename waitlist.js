// Waitlist sign-up: posts to the Kit form (double opt-in) without leaving the page.
document.querySelectorAll('form.tipoff').forEach(function (form) {
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    var btn = form.querySelector('button');
    var status = form.querySelector('.tip-status');
    btn.disabled = true;
    btn.textContent = 'Sending...';
    status.textContent = '';
    var data = new FormData(form);
    data.append('referrer', document.referrer);
    data.append('host', location.href);
    try {
      var res = await fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(res.status);
      var json = await res.json();
      if (json.status === 'success') {
        form.innerHTML = '<p class="tip-done">Check your inbox.</p>' +
          '<p class="tip-note">Confirm your email and you\'re on the crew list. If it isn\'t there in a few minutes, look in spam or promotions.</p>';
        return;
      }
      if (json.status === 'quarantined' && json.url) { location.href = json.url; return; }
      throw new Error('not accepted');
    } catch (err) {
      btn.disabled = false;
      btn.textContent = 'Get the Tip-Off';
      status.textContent = "That didn't go through. Check your email address and try again, or email shhh@naughtyorheist.com.";
    }
  });
});
