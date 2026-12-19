// Choose a new password: required after an admin reset it, and used by staff to change their own.
(function () {
  const form = document.getElementById('changeForm');
  const alertEl = document.getElementById('formAlert');

  MB.call('GET', '/api/me').then(function (res) {
    if (!res.ok) { location.href = '/login.html?next=/change-password.html'; return; }
    if (!res.user.mustChangePassword) {
      document.getElementById('changeNote').textContent = 'اكتب كلمة مرورك الحالية ثم اختر كلمة مرور جديدة. سيتم تسجيل الخروج من أجهزتك الأخرى.';
      document.querySelector('label[for="currentPassword"]').textContent = 'كلمة المرور الحالية';
    }
  });

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    MB.alertBox(alertEl, '');
    MB.showErrors(form, {});
    if (form.newPassword.value !== form.confirmPassword.value) {
      MB.showErrors(form, { confirmPassword: 'كلمتا المرور غير متطابقتين' });
      return;
    }
    const res = await MB.call('POST', '/api/me/password', {
      currentPassword: form.currentPassword.value, newPassword: form.newPassword.value
    });
    if (!res.ok) { MB.showErrors(form, res.fields); MB.alertBox(alertEl, res.error); return; }
    MB.alertBox(alertEl, 'تم حفظ كلمة المرور الجديدة', true);
    form.querySelector('.form-submit').hidden = true;
    setTimeout(function () { location.href = res.redirect || '/profile.html'; }, 1200);
  });

  document.getElementById('logoutLink').addEventListener('click', async function (e) {
    e.preventDefault();
    await MB.call('POST', '/api/logout');
    location.href = '/login.html';
  });
})();
