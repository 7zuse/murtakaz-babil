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

  const rForm = document.getElementById('recoverForm');
  const rAlert = document.getElementById('recoverAlert');
  rForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    MB.alertBox(rAlert, '');
    MB.showErrors(rForm, {});
    const res = await MB.call('POST', '/api/setup', {
      mode: 'recover', token: rForm.token.value, email: rForm.email.value,
      password: rForm.password.value, reset2fa: rForm.reset2fa.checked
    });
    if (!res.ok) { MB.showErrors(rForm, res.fields); MB.alertBox(rAlert, res.error || 'تعذّرت الاستعادة'); return; }
    MB.alertBox(rAlert, 'تم تغيير كلمة مرور المدير. احذف SETUP_TOKEN من إعدادات Cloudflare ثم سجّل الدخول.', true);
    rForm.querySelector('.form-submit').hidden = true;
  });
})();
