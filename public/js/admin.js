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
    'admin.user_update': 'تعديل من الإدارة', 'admin.user_update_role': 'تغيير الدور', 'admin.password_reset': 'إعادة تعيين كلمة المرور',
    'admin.setup': 'إنشاء المدير', 'export.csv': 'تصدير CSV', 'login.fail': 'دخول فاشل', 'login.staff': 'دخول موظف'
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
    [['total', 'إجمالي المسجّلين'], ['today', 'اليوم'], ['last7', 'آخر 7 أيام'], ['last30', 'آخر 30 يوماً'], ['loggedIn', 'عادوا وسجّلوا الدخول']].forEach(function (x) {
      const d = el('div', null, 'kpi');
      d.appendChild(el('b', s.totals[x[0]]));
      d.appendChild(el('span', x[1]));
      k.appendChild(d);
    });
    days($('chartDays'), s.perDay);
    bars($('chartField'), s.perField);
    bars($('chartStatus'), s.perStatus);
    bars($('chartAge'), s.perAge);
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
    editForm.newPassword.value = '';
    const readOnly = me.role !== 'admin';
    editForm.querySelectorAll('input, select').forEach(function (i) { i.disabled = readOnly; });

    const h = $('history');
    h.textContent = '';
    h.appendChild(el('li', 'سجل التعديلات على هذا المستخدم:'));
    res.history.forEach(function (a) {
      h.appendChild(el('li', fmtTime(a.created_at) + ' · ' + (ACTION_LABEL[a.action] || a.action) + (a.actor_email ? ' · ' + a.actor_email : '')));
    });
    dialog.showModal();
  }

  $('cancelBtn').addEventListener('click', function () { dialog.close(); });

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
    if (editForm.newPassword.value) body.newPassword = editForm.newPassword.value;
    if (!Object.keys(body).length) { dialog.close(); return; }
    const res = await MB.call('PUT', '/api/admin/users/' + editing.id, body);
    if (!res.ok) { MB.showErrors(editForm, res.fields); MB.alertBox($('editAlert'), res.error); return; }
    dialog.close();
    loadUsers();
  });

  // ---------- audit ----------
  async function loadAudit() {
    const res = await MB.call('GET', '/api/admin/audit?page=' + auditPage);
    const tbody = $('auditRows');
    tbody.textContent = '';
    if (!res.ok) return;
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
    $('auditPage').textContent = 'صفحة ' + auditPage;
    $('auditPrev').disabled = auditPage <= 1;
    $('auditNext').disabled = res.entries.length < 50;
  }
  $('auditPrev').addEventListener('click', function () { auditPage--; loadAudit(); });
  $('auditNext').addEventListener('click', function () { auditPage++; loadAudit(); });

  // ---------- start ----------
  Promise.all([MB.call('GET', '/api/me'), MB.call('GET', '/api/config')]).then(function (r) {
    me = r[0].user; cfg = r[1];
    if (!me) { location.href = '/login.html?next=/admin.html'; return; }
    $('whoami').textContent = me.fullName + ' · ' + ROLE_LABEL[me.role];
    cfg.statuses.forEach(function (s) { filters.status.appendChild(new Option(s, s)); });
    cfg.fields.forEach(function (s) { filters.field.appendChild(new Option(s, s)); });
    if (me.role !== 'admin') {
      $('auditTab').hidden = true;
      document.querySelectorAll('.admin-only').forEach(function (n) { n.hidden = true; });
    }
    loadStats();
  });
})();
