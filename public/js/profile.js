(function () {
  const form = document.getElementById('profileForm');
  const pwForm = document.getElementById('passwordForm');
  const alertEl = document.getElementById('profileAlert');
  const pwAlert = document.getElementById('passwordAlert');
  document.getElementById('logoutBtn').addEventListener('click', MB.logout);

  function fmt(iso) { return iso ? new Date(iso).toLocaleString(window.MB_LANG === 'en' ? 'en-GB' : 'ar-IQ', { dateStyle: 'medium', timeStyle: 'short' }) : '—'; }

  function fill(u) {
    form.fullName.value = u.fullName;
    form.phone.value = u.phone;
    form.birthDate.value = u.birthDate;
    form.email.value = u.email;
    form.status.value = u.status;
    form.field.value = u.field;
    document.getElementById('hello').firstChild.textContent = 'أهلاً ' + u.fullName.split(' ')[0];
    const meta = document.getElementById('meta');
    meta.textContent = '';
    [['تاريخ التسجيل: ', u.createdAt], ['آخر تعديل: ', u.updatedAt]].forEach(function (r) {
      const s = document.createElement('span'); s.textContent = r[0] + fmt(r[1]); meta.appendChild(s);
    });
  }

  Promise.all([MB.call('GET', '/api/config'), MB.call('GET', '/api/me')]).then(function (r) {
    const cfg = r[0], me = r[1];
    if (!me.ok) { location.href = '/login.html?next=/profile.html'; return; }
    if (me.user.role !== 'user') { location.href = '/admin.html'; return; }
    MB.fillSelect(form.status, cfg.statuses, me.user.status);
    MB.fillSelect(form.field, cfg.fields, me.user.field);
    fill(me.user);
  });

  // skills & readiness summary
  MB.call('GET', '/api/me/assessment').then(function (r) {
    if (!r.ok || !r.assessment) return;
    const a = r.assessment;
    document.getElementById('skillsStatus').textContent = 'آخر تحديث للاستبيان: ' + fmt(a.updatedAt);
    document.getElementById('readinessScore').textContent = a.readiness + '%';
    document.getElementById('readinessLevel').textContent = a.readinessLevel;
    document.getElementById('readinessTest').textContent = 'نتيجة الاختبار: ' + a.testScore + ' من ' + a.testTotal;
    document.getElementById('readiness').hidden = false;
    document.getElementById('skillsBtn').textContent = 'تعديل الاستبيان';
  });

  // delete my account
  const delForm = document.getElementById('deleteForm');
  const delAlert = document.getElementById('deleteAlert');
  delForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    MB.alertBox(delAlert, '');
    MB.showErrors(delForm, {});
    if (!delForm.deleteConfirm.checked) { MB.alertBox(delAlert, 'ضع علامة على «أفهم أن الحذف نهائي» للمتابعة'); return; }
    if (!delForm.deletePassword.value) { MB.showErrors(delForm, { deletePassword: 'اكتب كلمة المرور' }); return; }
    const res = await MB.call('POST', '/api/me/delete', { password: delForm.deletePassword.value });
    if (!res.ok) { MB.showErrors(delForm, res.fields); MB.alertBox(delAlert, res.error); return; }
    location.href = '/index.html?deleted=1';
  });

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    MB.alertBox(alertEl, '');
    MB.showErrors(form, {});
    const res = await MB.call('PUT', '/api/me', {
      fullName: form.fullName.value, phone: MB.toLatinDigits(form.phone.value), birthDate: form.birthDate.value,
      email: form.email.value, status: form.status.value, field: form.field.value
    });
    if (!res.ok) { MB.showErrors(form, res.fields); MB.alertBox(alertEl, res.error); return; }
    fill(res.user);
    MB.alertBox(alertEl, 'تم حفظ التعديلات', true);
  });

  pwForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    MB.alertBox(pwAlert, '');
    MB.showErrors(pwForm, {});
    const res = await MB.call('POST', '/api/me/password', {
      currentPassword: pwForm.currentPassword.value, newPassword: pwForm.newPassword.value
    });
    if (!res.ok) { MB.showErrors(pwForm, res.fields); MB.alertBox(pwAlert, res.error); return; }
    pwForm.reset();
    MB.alertBox(pwAlert, 'تم تغيير كلمة المرور، وتم تسجيل الخروج من الأجهزة الأخرى', true);
  });
})();
