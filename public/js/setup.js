(function () {
  const form = document.getElementById('setupForm');
  const alertEl = document.getElementById('formAlert');
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    const res = await MB.call('POST', '/api/setup', {
      token: form.token.value, fullName: form.fullName.value, email: form.email.value,
      phone: MB.toLatinDigits(form.phone.value), password: form.password.value
    });
    if (!res.ok) { MB.alertBox(alertEl, res.error || 'تعذّر الإنشاء'); return; }
    MB.alertBox(alertEl, 'تم إنشاء حساب المدير. احذف SETUP_TOKEN من إعدادات Cloudflare ثم سجّل الدخول.', true);
    form.querySelector('.form-submit').hidden = true;
    setTimeout(function () { location.href = '/login.html'; }, 3000);
  });
})();
