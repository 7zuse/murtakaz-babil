(function () {
  const form = document.getElementById('loginForm');
  const alertEl = document.getElementById('formAlert');
  const submit = form.querySelector('.form-submit');
  const codeRow = document.getElementById('codeRow');
  const human = MB.human(document.getElementById('turnstileBox'));
  let ticket = null;          // set after a correct password when the account uses two-step verification

  // only follow same-site relative paths after login
  function safeNext() {
    const next = new URLSearchParams(location.search).get('next') || '';
    return /^\/[A-Za-z0-9_\-./]*$/.test(next) && !next.startsWith('//') ? next : null;
  }

  function done(res) {
    const next = safeNext();
    if (res.mustChange) { location.href = res.redirect; return; }
    location.href = next && (res.role !== 'user' || next.indexOf('admin') === -1) ? next : res.redirect;
  }

  function askForCode(t) {
    ticket = t;
    form.email.readOnly = true;
    form.password.closest('.form-row').hidden = true;
    codeRow.hidden = false;
    form.code.value = '';
    form.code.focus();
  }

  function restart(message) {
    ticket = null;
    form.email.readOnly = false;
    form.password.closest('.form-row').hidden = false;
    form.password.value = '';
    codeRow.hidden = true;
    document.getElementById('turnstileBox').hidden = false;
    MB.alertBox(alertEl, message);
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    MB.alertBox(alertEl, '');
    submit.disabled = true;
    let res;
    if (ticket) {
      res = await MB.call('POST', '/api/login-2fa', { ticket: ticket, code: MB.toLatinDigits(form.code.value.trim()) });
      submit.disabled = false;
      if (!res.ok) {
        if (res.status === 401 && !res.fields) { restart(res.error); return; }   // ticket expired or too many tries
        MB.alertBox(alertEl, res.error || 'رمز التحقق غير صحيح');
        form.code.select();
        return;
      }
      done(res);
      return;
    }
    res = await MB.call('POST', '/api/login', { email: form.email.value.trim(), password: form.password.value, turnstileToken: human.token() });
    submit.disabled = false;
    human.reset();                        // each check can be used once
    if (!res.ok) { MB.alertBox(alertEl, res.error || 'تعذّر تسجيل الدخول'); return; }
    document.getElementById('turnstileBox').hidden = true;
    if (res.need2fa) { askForCode(res.ticket); return; }
    done(res);
  });
})();
