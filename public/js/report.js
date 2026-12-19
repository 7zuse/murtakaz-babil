// Printable readiness report. /report.html = my own report; /report.html?id=N = staff printing a user's report.
(function () {
  const $ = function (id) { return document.getElementById(id); };
  const id = new URLSearchParams(location.search).get('id');
  const staffView = !!id && /^\d+$/.test(id);
  const locale = window.MB_LANG === 'en' ? 'en-GB' : 'ar-IQ';
  function fmt(iso) { return iso ? new Date(iso).toLocaleDateString(locale, { dateStyle: 'long' }) : '—'; }
  function age(b) {
    if (!b) return '—';
    const d = new Date(b + 'T00:00:00Z'), t = new Date();
    let a = t.getUTCFullYear() - d.getUTCFullYear();
    if (t.getUTCMonth() < d.getUTCMonth() || (t.getUTCMonth() === d.getUTCMonth() && t.getUTCDate() < d.getUTCDate())) a--;
    return String(a);
  }
  function rows(dl, list) {
    dl.textContent = '';
    list.forEach(function (r) {
      const dt = document.createElement('dt'); dt.textContent = r[0];
      const dd = document.createElement('dd'); dd.textContent = r[1] || '—';
      if (r[2]) dd.dir = 'ltr';
      dl.appendChild(dt); dl.appendChild(dd);
    });
  }

  $('printBtn').addEventListener('click', function () { window.print(); });
  if (staffView) { $('backLink').href = 'admin.html'; }

  async function load() {
    if (staffView) {
      const r = await MB.call('GET', '/api/admin/users/' + id);
      if (!r.ok) return { error: r.error };
      return { user: r.user, assessment: r.assessment, photo: '/api/admin/users/' + id + '/photo' };
    }
    const [me, a] = await Promise.all([MB.call('GET', '/api/me'), MB.call('GET', '/api/me/assessment')]);
    if (!me.ok) { location.href = '/login.html?next=/report.html'; return null; }
    return { user: me.user, assessment: a.assessment, photo: me.user.hasPhoto ? '/api/me/photo' : null };
  }

  load().then(function (d) {
    if (!d) return;
    if (d.error) { MB.alertBox($('reportAlert'), d.error); return; }
    const u = d.user, a = d.assessment;
    if (!a) {
      MB.alertBox($('reportAlert'), staffView ? 'لم يملأ استبيان المهارات بعد' : 'املأ استبيان المهارات أولاً ليظهر تقريرك.');
      return;
    }
    $('rName').textContent = u.fullName;
    $('rSub').textContent = u.status + ' · ' + u.field;
    if (d.photo) {
      const img = $('rPhoto');
      img.onload = function () { img.hidden = false; };
      img.src = d.photo + '?t=' + Date.now();
    }
    $('rScore').textContent = a.readiness + '%';
    $('rLevel').textContent = a.readinessLevel;
    $('rFill').style.width = Math.max(0, Math.min(100, a.readiness)) + '%';
    rows($('rPersonal'), [
      ['العمر', age(u.birthDate)],
      ['رقم الهاتف', u.phone, true],
      ['البريد الإلكتروني', u.email, true],
      ['تاريخ التسجيل', fmt(u.createdAt)]
    ]);
    rows($('rSkills'), [
      ['المهارات', a.skills.join('، ') + (a.otherSkills ? '، ' + a.otherSkills : '')],
      ['سنوات الخبرة', a.experienceYears],
      ['الخبرة', a.experience]
    ]);
    rows($('rGoal'), [
      ['الوظيفة المطلوبة', a.goalJob],
      ['المجال', a.goalField],
      ['نوع العمل', a.workType],
      ['ما يحتاجه', a.goalText]
    ]);
    rows($('rResults'), [
      ['نتيجة الاختبار', a.testScore + ' من ' + a.testTotal],
      ['التقييم الذاتي', a.selfRating + ' من 5'],
      ['آخر تحديث للاستبيان', fmt(a.updatedAt)]
    ]);
    $('rIssued').textContent = 'تاريخ الإصدار: ' + fmt(new Date().toISOString());
    document.title = (window.MB_T ? MB_T('تقرير الجاهزية') : 'تقرير الجاهزية') + ' — ' + u.fullName;
    $('sheet').hidden = false;
  });
})();
