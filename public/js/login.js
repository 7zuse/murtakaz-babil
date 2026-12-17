(function () {
  const form = document.getElementById('loginForm');
  const alertEl = document.getElementById('formAlert');
  const submit = form.querySelector('.form-submit');

  // only follow same-site relative paths after login
  function safeNext() {
    const next = new URLSearchParams(location.search).get('next') || '';
    return /^\/[A-Za-z0-9_\-./]*$/.test(next) && !next.startsWith('//') ? next : null;
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    MB.alertBox(alertEl, '');
    submit.disabled = true;
    const res = await MB.call('POST', '/api/login', { email: form.email.value.trim(), password: form.password.value });
    submit.disabled = false;
    if (!res.ok) { MB.alertBox(alertEl, res.error || 'تعذّر تسجيل الدخول'); return; }
    const next = safeNext();
    location.href = next && (res.role !== 'user' || next.indexOf('admin') === -1) ? next : res.redirect;
  });
})();
