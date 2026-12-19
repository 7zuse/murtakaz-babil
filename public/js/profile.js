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

  // ---------- profile progress ----------
  const state = { basics: false, photo: false, form: false };
  function paintProgress() {
    const steps = [
      [state.basics, 'البيانات الأساسية', null],
      [state.photo, 'الصورة الشخصية', 'photoInput'],
      [state.form, 'استبيان المهارات والجاهزية', 'skills.html']
    ];
    const done = steps.filter(function (s) { return s[0]; }).length;
    const pct = Math.round(done / steps.length * 100);
    document.getElementById('progressFill').style.width = pct + '%';
    document.getElementById('progressBar').setAttribute('aria-valuenow', pct);
    document.getElementById('progressPct').textContent = pct === 100 ? 'ملفك مكتمل ✓' : 'اكتمل ' + pct + '%';
    const ul = document.getElementById('progressSteps');
    ul.textContent = '';
    steps.forEach(function (s) {
      const li = document.createElement('li');
      li.className = s[0] ? 'is-done' : '';
      if (!s[0] && s[2] === 'skills.html') {
        const a = document.createElement('a'); a.href = 'skills.html'; a.textContent = s[1]; li.appendChild(a);
      } else if (!s[0] && s[2]) {
        const l = document.createElement('label'); l.htmlFor = s[2]; l.textContent = s[1]; li.appendChild(l);
      } else li.textContent = s[1];
      ul.appendChild(li);
    });
  }

  // ---------- profile photo ----------
  const photoImg = document.getElementById('photoImg');
  const photoAlert = document.getElementById('photoAlert');
  function showPhoto(on) {
    state.photo = on;
    photoImg.hidden = !on;
    document.getElementById('photoEmpty').hidden = on;
    document.getElementById('photoDelete').hidden = !on;
    document.getElementById('photoBtn').textContent = on ? 'تغيير الصورة' : 'إضافة صورة شخصية';
    if (on) photoImg.src = '/api/me/photo?t=' + Date.now();
    paintProgress();
  }
  // shrink to a 320×320 square JPEG in the browser, so uploads stay small
  function squareJpeg(file) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = function () {
        const img = new Image();
        img.onerror = reject;
        img.onload = function () {
          const side = Math.min(img.naturalWidth, img.naturalHeight);
          const c = document.createElement('canvas');
          c.width = c.height = 320;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 320, 320);
          ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 320, 320);
          c.toBlob(function (b) { b ? resolve(b) : reject(new Error('blob')); }, 'image/jpeg', 0.85);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }
  document.getElementById('photoInput').addEventListener('change', async function (e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    MB.alertBox(photoAlert, '');
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { MB.alertBox(photoAlert, 'يجب أن تكون الصورة بصيغة JPG أو PNG أو WebP'); return; }
    if (file.size > 15 * 1024 * 1024) { MB.alertBox(photoAlert, 'الصورة كبيرة جداً'); return; }
    let blob;
    try { blob = await squareJpeg(file); } catch (err) { MB.alertBox(photoAlert, 'تعذّرت قراءة الصورة، جرّب صورة أخرى'); return; }
    let res;
    try {
      res = await fetch('/api/me/photo', { method: 'PUT', credentials: 'same-origin', headers: { 'content-type': 'image/jpeg' }, body: blob });
    } catch (err) { MB.alertBox(photoAlert, 'تعذّر الاتصال بالخادم، تحقّق من الإنترنت وحاول مجدداً'); return; }
    if (!res.ok) { const d = await res.json().catch(function () { return {}; }); MB.alertBox(photoAlert, d.error || 'تعذّر رفع الصورة'); return; }
    showPhoto(true);
    MB.alertBox(photoAlert, 'تم حفظ الصورة', true);
  });
  document.getElementById('photoDelete').addEventListener('click', async function () {
    const res = await MB.call('DELETE', '/api/me/photo');
    if (!res.ok) { MB.alertBox(photoAlert, res.error); return; }
    showPhoto(false);
    MB.alertBox(photoAlert, 'تم حذف الصورة', true);
  });

  Promise.all([MB.call('GET', '/api/config'), MB.call('GET', '/api/me')]).then(function (r) {
    const cfg = r[0], me = r[1];
    if (!me.ok) { location.href = '/login.html?next=/profile.html'; return; }
    if (me.user.role !== 'user') { location.href = '/admin.html'; return; }
    MB.fillSelect(form.status, cfg.statuses, me.user.status);
    MB.fillSelect(form.field, cfg.fields, me.user.field);
    fill(me.user);
    state.basics = true;
    showPhoto(!!me.user.hasPhoto);
  });

  // skills & readiness summary
  MB.call('GET', '/api/me/assessment').then(function (r) {
    if (!r.ok || !r.assessment) return;
    state.form = true;
    paintProgress();
    document.getElementById('reportBtn').hidden = false;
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
