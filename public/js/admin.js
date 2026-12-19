// Dashboard: metrics, user list with filters, edit dialog, audit log.
(function () {
  let me = null;
  let cfg = null;
  let page = 1;
  let auditPage = 1;
  let editing = null;
  const PAGE_SIZE = 25;

  const $ = function (id) { return document.getElementById(id); };
  const filters = $('filters');
  const dialog = $('editDialog');
  const editForm = $('editForm');
  $('logoutBtn').addEventListener('click', MB.logout);

  function el(tag, text, cls) {
    const e = document.createElement(tag);
    if (text !== undefined && text !== null) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }
  function fmtDate(iso) { return iso ? iso.slice(0, 10) : '—'; }
  function fmtTime(iso) { return iso ? iso.replace('T', ' ').slice(0, 16) : '—'; }
  function age(b) {
    if (!b || b === '1970-01-01') return '—';
    const d = new Date(b + 'T00:00:00Z'), t = new Date();
    let a = t.getUTCFullYear() - d.getUTCFullYear();
    if (t.getUTCMonth() < d.getUTCMonth() || (t.getUTCMonth() === d.getUTCMonth() && t.getUTCDate() < d.getUTCDate())) a--;
    return a;
  }
  const ROLE_LABEL = { user: 'مستخدم', viewer: 'مشاهد', admin: 'مدير' };
  const ACTION_LABEL = {
    'user.register': 'تسجيل جديد', 'user.self_update': 'تعديل ذاتي', 'user.password_change': 'تغيير كلمة المرور',
    'admin.user_update': 'تعديل من الإدارة', 'admin.user_update_role': 'تغيير الدور', 'admin.password_reset': 'إعادة تعيين كلمة المرور', 'admin.password_reset_fail': 'محاولة إعادة تعيين بكلمة مرور مدير خاطئة', 'admin.recover': 'استعادة حساب المدير',
    'admin.setup': 'إنشاء المدير', 'export.csv': 'تصدير CSV', 'login.fail': 'دخول فاشل', 'login.staff': 'دخول موظف',
    'user.assessment': 'استبيان المهارات', 'user.data_export': 'تنزيل بياناته', 'user.self_delete': 'حذف حسابه',
    'admin.user_delete': 'حذف مستخدم', 'page.create': 'إنشاء صفحة', 'page.update': 'تعديل صفحة', 'page.delete': 'حذف صفحة',
    'login.locked': 'إيقاف دخول مؤقت', 'login.2fa_fail': 'رمز تحقق خاطئ', 'logout.staff': 'خروج موظف',
    'admin.user_view': 'عرض بيانات مستخدم', 'admin.2fa_reset': 'إعادة ضبط التحقق بخطوتين',
    '2fa.enable': 'تفعيل التحقق بخطوتين', '2fa.disable': 'إيقاف التحقق بخطوتين', 'export.token_fail': 'رمز تصدير خاطئ',
    'user.photo': 'رفع صورة شخصية', 'user.photo_delete': 'حذف الصورة الشخصية'
  };

  // ---------- tabs ----------
  document.querySelectorAll('[data-tab]').forEach(function (b) {
    b.addEventListener('click', function () { showTab(b.dataset.tab); });
  });
  function showTab(name) {
    document.querySelectorAll('[data-tab]').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.tab === name ? 'true' : 'false'); });
    document.querySelectorAll('[data-panel]').forEach(function (p) { p.hidden = p.dataset.panel !== name; });
    if (name === 'users') loadUsers();
    if (name === 'audit') loadAudit();
    if (name === 'stats') loadStats();
    if (name === 'pages') loadPages();
    if (name === 'security') loadSecurity();
  }

  // ---------- metrics ----------
  function bars(target, rows) {
    target.textContent = '';
    if (!rows.length) { target.appendChild(el('p', 'لا توجد بيانات بعد', 'empty')); return; }
    const max = Math.max.apply(null, rows.map(function (r) { return r.n; }));
    rows.forEach(function (r) {
      const row = el('div', null, 'bar');
      row.appendChild(el('span', r.label));
      const track = el('div', null, 'bar__track');
      const fill = el('div', null, 'bar__fill');
      fill.style.width = (r.n / max * 100) + '%';
      track.appendChild(fill);
      row.appendChild(track);
      row.appendChild(el('span', r.n, 'bar__n'));
      target.appendChild(row);
    });
  }

  function days(target, rows) {
    target.textContent = '';
    const byDay = {};
    rows.forEach(function (r) { byDay[r.day] = r.n; });
    const list = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
      list.push({ day: d, n: byDay[d] || 0 });
    }
    const max = Math.max(1, Math.max.apply(null, list.map(function (r) { return r.n; })));
    const wrap = el('div', null, 'days');
    list.forEach(function (r) {
      const b = el('div');
      b.style.height = Math.max(2, r.n / max * 100) + '%';
      b.title = r.day + ': ' + r.n;
      wrap.appendChild(b);
    });
    target.appendChild(wrap);
    const axis = el('div', null, 'days-axis');
    axis.appendChild(el('span', list[0].day));
    axis.appendChild(el('span', list[list.length - 1].day));
    target.appendChild(axis);
  }

  async function loadStats() {
    const s = await MB.call('GET', '/api/admin/stats');
    if (!s.ok) return;
    const k = $('kpis');
    k.textContent = '';
    [['total', 'إجمالي المسجّلين'], ['today', 'اليوم'], ['last7', 'آخر 7 أيام'], ['last30', 'آخر 30 يوماً'], ['loggedIn', 'عادوا وسجّلوا الدخول'], ['assessed', 'أكملوا استبيان المهارات'], ['completionRate', 'نسبة الإكمال'], ['avgReadiness', 'متوسط الجاهزية'], ['withPhoto', 'أضافوا صورة شخصية'], ['fullProfileRate', 'ملف مكتمل بالكامل']].forEach(function (x) {
      const d = el('div', null, 'kpi');
      const v = s.totals[x[0]];
      const isPct = x[0] === 'avgReadiness' || x[0] === 'completionRate' || x[0] === 'fullProfileRate';
      d.appendChild(el('b', isPct ? (v === null || v === undefined ? '—' : v + '%') : (v || 0)));
      d.appendChild(el('span', x[1]));
      k.appendChild(d);
    });
    days($('chartDays'), s.perDay);
    bars($('chartField'), s.perField);
    bars($('chartStatus'), s.perStatus);
    bars($('chartAge'), s.perAge);
    bars($('chartReadiness'), s.perReadiness);
    bars($('chartSkills'), s.perSkill);
  }

  // ---------- users ----------
  function query(extra) {
    const p = new URLSearchParams();
    new FormData(filters).forEach(function (v, k) { if (v) p.set(k, v); });
    Object.keys(extra || {}).forEach(function (k) { p.set(k, extra[k]); });
    return p;
  }

  function updateExportLink() {
    const p = query();
    p.delete('sort');
    $('exportBtn').href = '/api/admin/export?' + p.toString();
  }

  async function loadUsers() {
    updateExportLink();
    const res = await MB.call('GET', '/api/admin/users?' + query({ page: page, pageSize: PAGE_SIZE }).toString());
    const tbody = $('rows');
    tbody.textContent = '';
    if (!res.ok) return;
    res.users.forEach(function (u) {
      const tr = document.createElement('tr');
      tr.appendChild(el('td', u.id));
      const name = el('td', u.fullName + ' ');
      if (u.role !== 'user') name.appendChild(el('span', ROLE_LABEL[u.role], 'badge badge--' + u.role));
      tr.appendChild(name);
      const ph = el('td', u.phone); ph.dir = 'ltr'; tr.appendChild(ph);
      const em = el('td', u.email); em.dir = 'ltr'; tr.appendChild(em);
      tr.appendChild(el('td', age(u.birthDate)));
      tr.appendChild(el('td', u.status));
      tr.appendChild(el('td', u.field));
      tr.appendChild(el('td', fmtDate(u.createdAt)));
      const td = el('td');
      const btn = el('button', me.role === 'admin' ? 'تعديل' : 'عرض', 'btn btn--light btn--sm');
      btn.type = 'button';
      btn.addEventListener('click', function () { openEdit(u.id); });
      td.appendChild(btn);
      tr.appendChild(td);
      tbody.appendChild(tr);
    });
    if (!res.users.length) {
      const tr = document.createElement('tr');
      const td = el('td', 'لا توجد نتائج', 'empty'); td.colSpan = 9;
      tr.appendChild(td); tbody.appendChild(tr);
    }
    const pages = Math.max(1, Math.ceil(res.total / PAGE_SIZE));
    $('count').textContent = res.total + ' نتيجة · صفحة ' + page + ' من ' + pages;
    $('prev').disabled = page <= 1;
    $('next').disabled = page >= pages;
  }

  let timer = null;
  filters.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(function () { page = 1; loadUsers(); }, 300);
  });
  filters.addEventListener('submit', function (e) { e.preventDefault(); });
  filters.addEventListener('reset', function () { setTimeout(function () { page = 1; loadUsers(); }, 0); });
  $('prev').addEventListener('click', function () { page--; loadUsers(); });
  $('next').addEventListener('click', function () { page++; loadUsers(); });

  // ---------- edit dialog ----------
  async function openEdit(id) {
    const res = await MB.call('GET', '/api/admin/users/' + id);
    if (!res.ok) return;
    editing = res.user;
    const u = res.user;
    MB.alertBox($('editAlert'), '');
    MB.showErrors(editForm, {});
    $('editTitle').textContent = (me.role === 'admin' ? 'تعديل: ' : 'عرض: ') + u.fullName;
    editForm.fullName.value = u.fullName;
    editForm.phone.value = u.phone;
    editForm.birthDate.value = u.birthDate;
    editForm.email.value = u.email;
    MB.fillSelect(editForm.status, cfg.statuses.indexOf(u.status) === -1 ? [u.status].concat(cfg.statuses) : cfg.statuses, u.status);
    MB.fillSelect(editForm.field, cfg.fields.indexOf(u.field) === -1 ? [u.field].concat(cfg.fields) : cfg.fields, u.field);
    editForm.role.value = u.role;
    const readOnly = me.role !== 'admin';
    editForm.querySelectorAll('input, select').forEach(function (i) { i.disabled = readOnly; });

    $('reset2faBox').hidden = !(me.role === 'admin' && u.twoFactor);
    $('openResetBtn').disabled = me.role !== 'admin' || u.id === me.id;
    $('openResetBtn').title = u.id === me.id ? 'لحسابك أنت: تبويب الأمان ← تغيير كلمة مروري' : '';
    showAssessment(res.assessment);
    const photo = $('editPhoto');
    photo.hidden = true;
    photo.onerror = function () { photo.hidden = true; };
    photo.onload = function () { photo.hidden = false; };
    photo.src = '/api/admin/users/' + u.id + '/photo?t=' + Date.now();
    $('reportBox').hidden = !res.assessment;
    $('reportLink').href = '/report.html?id=' + u.id;

    const h = $('history');
    h.textContent = '';
    h.appendChild(el('li', 'سجل التعديلات على هذا المستخدم:'));
    res.history.forEach(function (a) {
      h.appendChild(el('li', fmtTime(a.created_at) + ' · ' + (ACTION_LABEL[a.action] || a.action) + (a.actor_email ? ' · ' + a.actor_email : '')));
    });
    if (!dialog.open) dialog.showModal();
  }

  $('cancelBtn').addEventListener('click', function () { dialog.close(); });

  function showAssessment(a) {
    const box = $('assessmentBox');
    box.textContent = '';
    if (!a) { box.appendChild(el('p', 'لم يملأ استبيان المهارات بعد', 'empty')); return; }
    const dl = el('dl');
    [
      ['الجاهزية', a.readiness + '% · ' + a.readinessLevel],
      ['نتيجة الاختبار', a.testScore + ' من ' + a.testTotal],
      ['المهارات', a.skills.join('، ') + (a.otherSkills ? '، ' + a.otherSkills : '')],
      ['الخبرة', a.experienceYears + (a.experience ? ' · ' + a.experience : '')],
      ['الهدف المهني', a.goalJob + ' · ' + a.goalField + ' · ' + a.workType],
      ['ما يحتاجه', a.goalText || '—'],
      ['التقييم الذاتي', a.selfRating + ' من 5']
    ].forEach(function (r) { dl.appendChild(el('dt', r[0])); dl.appendChild(el('dd', r[1])); });
    box.appendChild(el('h3', 'استبيان المهارات والجاهزية'));
    box.appendChild(dl);
  }

  $('deleteUserBtn').addEventListener('click', async function () {
    if (!editing || me.role !== 'admin') return;
    if (!confirm('حذف ' + editing.fullName + ' وكل بياناته نهائياً؟ لا يمكن التراجع.')) return;
    const res = await MB.call('DELETE', '/api/admin/users/' + editing.id);
    if (!res.ok) { MB.alertBox($('editAlert'), res.error); return; }
    dialog.close();
    loadUsers();
  });

  $('reset2faBtn').addEventListener('click', async function () {
    if (!editing || me.role !== 'admin') return;
    if (!confirm('إيقاف التحقق بخطوتين لـ ' + editing.fullName + '؟ سيُطلب منه إعداده من جديد.')) return;
    const res = await MB.call('PUT', '/api/admin/users/' + editing.id, { reset2fa: true });
    if (!res.ok) { MB.alertBox($('editAlert'), res.error); return; }
    editing = res.user;
    $('reset2faBox').hidden = true;
    MB.alertBox($('editAlert'), 'تم إيقاف التحقق بخطوتين لهذا الحساب', true);
  });

  // ---------- reset password panel ----------
  const resetDialog = $('resetDialog');
  const resetForm = $('resetForm');

  function resetMode() { return resetForm.querySelector('input[name="mode"]:checked').value; }
  resetForm.querySelectorAll('input[name="mode"]').forEach(function (r) {
    r.addEventListener('change', function () {
      $('resetTypedRow').hidden = resetMode() !== 'set';
      if (resetMode() === 'set') resetForm.resetPassword.focus();
    });
  });

  $('openResetBtn').addEventListener('click', function () {
    if (!editing || me.role !== 'admin' || editing.id === me.id) return;
    resetForm.reset();
    MB.alertBox($('resetAlert'), '');
    MB.showErrors(resetForm, {});
    $('resetTitle').textContent = 'إعادة تعيين كلمة المرور: ' + editing.fullName;
    $('resetTypedRow').hidden = true;
    $('resetInputs').hidden = false;
    $('resetResult').hidden = true;
    $('resetValue').textContent = '';
    resetDialog.showModal();
  });
  $('resetCancel').addEventListener('click', function () { resetDialog.close(); });

  resetForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (!editing || me.role !== 'admin') return;
    MB.alertBox($('resetAlert'), '');
    MB.showErrors(resetForm, {});
    const mode = resetMode();
    if (!resetForm.adminPassword.value) { MB.showErrors(resetForm, { adminPassword: 'اكتب كلمة مرورك للتأكيد' }); return; }
    $('resetSubmit').disabled = true;
    const res = await MB.call('POST', '/api/admin/users/' + editing.id + '/password', {
      mode: mode,
      newPassword: mode === 'set' ? resetForm.resetPassword.value : undefined,
      mustChange: resetForm.mustChange.checked,
      adminPassword: resetForm.adminPassword.value
    });
    $('resetSubmit').disabled = false;
    resetForm.adminPassword.value = '';
    if (!res.ok) { MB.showErrors(resetForm, res.fields); MB.alertBox($('resetAlert'), res.error || 'تعذّرت إعادة التعيين'); return; }
    let msg = 'تمت إعادة تعيين كلمة المرور وتسجيل خروجه من كل الأجهزة.';
    if (res.mustChange) msg += ' سيُطلب منه اختيار كلمة مرور جديدة عند الدخول.';
    if (res.needsMigration) msg += ' (لتفعيل «اختيار كلمة مرور جديدة عند الدخول» شغّل ملف الترحيل 0005 في D1.)';
    MB.alertBox($('resetAlert'), msg, true);
    $('resetInputs').hidden = true;
    $('resetResult').hidden = false;
    if (res.password) {
      $('resetValue').textContent = res.password;
      $('resetValue').closest('p').hidden = false;
      $('resetResult').querySelector('p').hidden = false;
      $('resetCopy').hidden = false;
      $('resetHint').hidden = false;
    } else {
      $('resetValue').closest('p').hidden = true;
      $('resetResult').querySelector('p').hidden = true;
      $('resetCopy').hidden = true;
      $('resetHint').hidden = true;
    }
  });

  $('resetCopy').addEventListener('click', async function () {
    try {
      await navigator.clipboard.writeText($('resetValue').textContent);
      $('resetCopy').textContent = 'تم النسخ ✓';
    } catch (e) {
      const range = document.createRange();
      range.selectNodeContents($('resetValue'));
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range);
    }
    setTimeout(function () { $('resetCopy').textContent = 'نسخ'; }, 2000);
  });
  $('resetDone').addEventListener('click', function () {
    $('resetValue').textContent = '';
    resetDialog.close();
    openEdit(editing.id);         // refresh the history list
  });
  resetDialog.addEventListener('close', function () { $('resetValue').textContent = ''; });

  editForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (!editing || me.role !== 'admin') return;
    const map = { fullName: 'fullName', phone: 'phone', birthDate: 'birthDate', email: 'email', status: 'status', field: 'field', role: 'role' };
    const body = {};
    Object.keys(map).forEach(function (k) {
      let v = editForm[k].value;
      if (k === 'phone') v = MB.toLatinDigits(v);
      if (String(v) !== String(editing[map[k]])) body[k] = v;   // send only what changed
    });
    if (!Object.keys(body).length) { dialog.close(); return; }
    const res = await MB.call('PUT', '/api/admin/users/' + editing.id, body);
    if (!res.ok) { MB.showErrors(editForm, res.fields); MB.alertBox($('editAlert'), res.error); return; }
    dialog.close();
    loadUsers();
  });

  // ---------- pages ----------
  const pageForm = $('pageForm');
  let editingPage = null;

  function resetPageForm(p) {
    editingPage = p || null;
    MB.alertBox($('pageAlert'), '');
    MB.showErrors(pageForm, {});
    pageForm.title.value = p ? p.title : '';
    pageForm.slug.value = p ? p.slug : '';
    pageForm.body.value = p ? p.body : '';
    pageForm.showInFooter.checked = p ? p.showInFooter : true;
    $('pageFormTitle').textContent = p ? 'تعديل: ' + p.title : 'صفحة جديدة';
  }

  async function loadPages() {
    const res = await MB.call('GET', '/api/admin/pages');
    const tbody = $('pageRows');
    tbody.textContent = '';
    if (!res.ok) return;
    res.pages.forEach(function (p) {
      const tr = document.createElement('tr');
      tr.appendChild(el('td', p.title));
      const link = el('td'); link.dir = 'ltr';
      const a = el('a', '/p/' + p.slug, 'link'); a.href = '/p/' + p.slug; a.target = '_blank';
      link.appendChild(a); tr.appendChild(link);
      tr.appendChild(el('td', fmtDate(p.updatedAt)));
      const td = el('td');
      const edit = el('button', 'تعديل', 'btn btn--light btn--sm'); edit.type = 'button';
      edit.addEventListener('click', function () { resetPageForm(p); pageForm.scrollIntoView({ behavior: 'smooth' }); });
      const del = el('button', 'حذف', 'btn btn--danger btn--sm'); del.type = 'button';
      del.addEventListener('click', async function () {
        if (!confirm('حذف الصفحة «' + p.title + '» نهائياً؟')) return;
        const r = await MB.call('DELETE', '/api/admin/pages/' + p.id);
        if (!r.ok) { MB.alertBox($('pageAlert'), r.error); return; }
        if (editingPage && editingPage.id === p.id) resetPageForm();
        loadPages();
      });
      td.appendChild(edit); td.appendChild(document.createTextNode(' ')); td.appendChild(del);
      tr.appendChild(td);
      tbody.appendChild(tr);
    });
    if (!res.pages.length) {
      const tr = document.createElement('tr');
      const td = el('td', 'لا توجد صفحات بعد', 'empty'); td.colSpan = 4;
      tr.appendChild(td); tbody.appendChild(tr);
    }
  }

  $('pageNew').addEventListener('click', function () { resetPageForm(); });
  pageForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    MB.alertBox($('pageAlert'), '');
    MB.showErrors(pageForm, {});
    const body = { title: pageForm.title.value, slug: pageForm.slug.value, body: pageForm.body.value, showInFooter: pageForm.showInFooter.checked };
    const res = editingPage
      ? await MB.call('PUT', '/api/admin/pages/' + editingPage.id, body)
      : await MB.call('POST', '/api/admin/pages', body);
    if (!res.ok) { MB.showErrors(pageForm, res.fields); MB.alertBox($('pageAlert'), res.error); return; }
    resetPageForm(res.page);
    MB.alertBox($('pageAlert'), 'تم حفظ الصفحة', true);
    loadPages();
  });

  // ---------- audit ----------
  const auditFilters = $('auditFilters');
  let auditActionsFilled = false;
  async function loadAudit() {
    const p = new URLSearchParams();
    new FormData(auditFilters).forEach(function (v, k) { if (v) p.set(k, v); });
    p.set('page', auditPage);
    const res = await MB.call('GET', '/api/admin/audit?' + p.toString());
    const tbody = $('auditRows');
    tbody.textContent = '';
    if (!res.ok) return;
    if (!auditActionsFilled && res.actions) {
      auditActionsFilled = true;
      res.actions.forEach(function (a) {
        auditFilters.action.appendChild(new Option((ACTION_LABEL[a.action] || a.action) + ' (' + a.n + ')', a.action));
      });
    }
    if (!res.entries.length) {
      const tr = document.createElement('tr');
      const td = el('td', 'لا توجد سجلات مطابقة', 'empty'); td.colSpan = 6;
      tr.appendChild(td); tbody.appendChild(tr);
    }
    res.entries.forEach(function (a) {
      const tr = document.createElement('tr');
      tr.appendChild(el('td', fmtTime(a.created_at)));
      const actor = el('td', a.actor_email || '—'); actor.dir = 'ltr'; tr.appendChild(actor);
      tr.appendChild(el('td', ACTION_LABEL[a.action] || a.action));
      tr.appendChild(el('td', a.target_name ? a.target_name + ' (#' + a.target_user_id + ')' : '—'));
      const d = el('td', null);
      if (a.details) d.appendChild(el('div', a.details, 'details'));
      tr.appendChild(d);
      const ip = el('td', a.ip); ip.dir = 'ltr'; tr.appendChild(ip);
      tbody.appendChild(tr);
    });
    const pages = Math.max(1, Math.ceil((res.total || 0) / 50));
    $('auditPage').textContent = (res.total || 0) + ' نتيجة · صفحة ' + auditPage + ' من ' + pages;
    $('auditPrev').disabled = auditPage <= 1;
    $('auditNext').disabled = auditPage >= pages;
  }
  $('auditPrev').addEventListener('click', function () { auditPage--; loadAudit(); });
  $('auditNext').addEventListener('click', function () { auditPage++; loadAudit(); });
  let auditTimer = null;
  auditFilters.addEventListener('input', function () {
    clearTimeout(auditTimer);
    auditTimer = setTimeout(function () { auditPage = 1; loadAudit(); }, 300);
  });
  auditFilters.addEventListener('submit', function (e) { e.preventDefault(); });
  auditFilters.addEventListener('reset', function () { setTimeout(function () { auditPage = 1; loadAudit(); }, 0); });

  // ---------- security: two-step verification ----------
  const tfaSetup = $('tfaSetupForm');
  const tfaDisable = $('tfaDisableForm');

  async function loadSecurity() {
    MB.showErrors(tfaSetup, {}); MB.showErrors(tfaDisable, {});
    const res = await MB.call('GET', '/api/me/2fa');
    if (!res.ok) { MB.alertBox($('tfaAlert'), res.error); return; }
    showTfa(res.enabled);
  }
  function showTfa(enabled) {
    me.twoFactor = enabled;
    $('tfaStatus').textContent = enabled ? 'الحالة: مفعّل ✓' : 'الحالة: غير مفعّل';
    $('tfaStartBox').hidden = enabled;
    tfaSetup.hidden = true;
    tfaDisable.hidden = !enabled;
  }
  $('tfaStart').addEventListener('click', async function () {
    MB.alertBox($('tfaAlert'), '');
    const res = await MB.call('POST', '/api/me/2fa', { action: 'setup' });
    if (!res.ok) { MB.alertBox($('tfaAlert'), res.error); return; }
    $('tfaSecret').textContent = res.secret.replace(/(.{4})/g, '$1 ').trim();
    $('tfaUri').href = res.uri;
    $('tfaStartBox').hidden = true;
    tfaSetup.hidden = false;
    tfaSetup.code.value = '';
    tfaSetup.code.focus();
  });
  tfaSetup.addEventListener('submit', async function (e) {
    e.preventDefault();
    const res = await MB.call('POST', '/api/me/2fa', { action: 'enable', code: MB.toLatinDigits(tfaSetup.code.value.trim()) });
    if (!res.ok) { MB.showErrors(tfaSetup, res.fields); MB.alertBox($('tfaAlert'), res.error); return; }
    MB.alertBox($('tfaAlert'), 'تم التفعيل. سيُطلب الرمز عند كل دخول.', true);
    showTfa(true);
  });
  tfaDisable.addEventListener('submit', async function (e) {
    e.preventDefault();
    const res = await MB.call('POST', '/api/me/2fa', {
      action: 'disable', password: tfaDisable.password.value, code: MB.toLatinDigits(tfaDisable.code.value.trim())
    });
    if (!res.ok) { MB.showErrors(tfaDisable, res.fields); MB.alertBox($('tfaAlert'), res.error); return; }
    tfaDisable.reset();
    MB.alertBox($('tfaAlert'), 'تم إيقاف التحقق بخطوتين', true);
    showTfa(false);
  });

  // ---------- start ----------
  Promise.all([MB.call('GET', '/api/me'), MB.call('GET', '/api/config')]).then(function (r) {
    me = r[0].user; cfg = r[1];
    if (!me) { location.href = '/login.html?next=/admin.html'; return; }
    $('whoami').textContent = me.fullName + ' · ' + ROLE_LABEL[me.role];
    cfg.statuses.forEach(function (s) { filters.status.appendChild(new Option(s, s)); });
    cfg.fields.forEach(function (s) { filters.field.appendChild(new Option(s, s)); });
    (cfg.readinessLevels || []).forEach(function (s) { filters.readiness.appendChild(new Option(s, s)); });
    if (me.role !== 'admin') {
      $('auditTab').hidden = true;
      document.querySelectorAll('.admin-only').forEach(function (n) { n.hidden = true; });
    }
    if (cfg.staff2faRequired && !me.twoFactor) {
      showTab('security');
      MB.alertBox($('tfaAlert'), 'يجب تفعيل التحقق بخطوتين قبل فتح لوحة التحكم.');
      return;
    }
    loadStats();
  });
})();
