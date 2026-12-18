// Skills & readiness form.
(function () {
  const form = document.getElementById('skillsForm');
  const alertEl = document.getElementById('skillsAlert');
  document.getElementById('logoutBtn').addEventListener('click', MB.logout);

  function chip(type, name, value, label, checked) {
    const wrap = document.createElement('label');
    wrap.className = 'chip';
    const input = document.createElement('input');
    input.type = type; input.name = name; input.value = value; input.checked = !!checked;
    const span = document.createElement('span');
    span.textContent = label;
    wrap.appendChild(input); wrap.appendChild(span);
    return wrap;
  }

  function showResult(a) {
    document.getElementById('resultScore').textContent = a.readiness + '%';
    document.getElementById('resultLevel').textContent = a.readinessLevel;
    document.getElementById('resultTest').textContent = 'نتيجة الاختبار: ' + a.testScore + ' من ' + a.testTotal;
    document.getElementById('result').hidden = false;
  }

  MB.call('GET', '/api/me/assessment').then(function (r) {
    if (!r.ok) { location.href = '/login.html?next=/skills.html'; return; }
    const a = r.assessment || {};
    const chips = document.getElementById('skillChips');
    r.options.skills.forEach(function (s) { chips.appendChild(chip('checkbox', 'skills', s, s, (a.skills || []).indexOf(s) !== -1)); });
    const rating = document.getElementById('rating');
    for (let i = 1; i <= 5; i++) rating.appendChild(chip('radio', 'selfRating', String(i), String(i), a.selfRating === i));

    const empty = '— اختر —';
    MB.fillSelect(form.experienceYears, [empty].concat(r.options.experienceYears), a.experienceYears || empty);
    MB.fillSelect(form.goalField, [empty].concat(r.options.fields), a.goalField || empty);
    MB.fillSelect(form.workType, [empty].concat(r.options.workTypes), a.workType || empty);
    [form.experienceYears, form.goalField, form.workType].forEach(function (s) { s.options[0].value = ''; });

    form.otherSkills.value = a.otherSkills || '';
    form.experience.value = a.experience || '';
    form.goalJob.value = a.goalJob || '';
    form.goalText.value = a.goalText || '';

    const box = document.getElementById('questions');
    r.test.forEach(function (q, n) {
      const div = document.createElement('div');
      div.className = 'question';
      const p = document.createElement('p');
      p.textContent = (n + 1) + '. ' + q.text;
      div.appendChild(p);
      q.options.forEach(function (o) {
        const l = document.createElement('label');
        const i = document.createElement('input');
        i.type = 'radio'; i.name = q.id; i.value = o.id;
        i.checked = (a.answers || {})[q.id] === o.id;
        const t = document.createElement('span');
        t.textContent = o.text;
        l.appendChild(i); l.appendChild(t);
        div.appendChild(l);
      });
      box.appendChild(div);
    });
    form.dataset.questions = r.test.map(function (q) { return q.id; }).join(',');
    if (r.assessment) showResult(r.assessment);
  });

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    MB.alertBox(alertEl, '');
    MB.showErrors(form, {});
    const answers = {};
    form.dataset.questions.split(',').forEach(function (id) {
      const c = form.querySelector('input[name="' + id + '"]:checked');
      if (c) answers[id] = c.value;
    });
    const rating = form.querySelector('input[name="selfRating"]:checked');
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    const res = await MB.call('PUT', '/api/me/assessment', {
      skills: Array.prototype.map.call(form.querySelectorAll('input[name="skills"]:checked'), function (i) { return i.value; }),
      otherSkills: form.otherSkills.value,
      experienceYears: form.experienceYears.value,
      experience: form.experience.value,
      goalJob: form.goalJob.value,
      goalField: form.goalField.value,
      workType: form.workType.value,
      goalText: form.goalText.value,
      selfRating: rating ? Number(rating.value) : null,
      answers: answers
    });
    btn.disabled = false;
    if (!res.ok) { MB.showErrors(form, res.fields); MB.alertBox(alertEl, res.error); alertEl.scrollIntoView({ block: 'center' }); return; }
    showResult(res.assessment);
    MB.alertBox(alertEl, 'تم حفظ الاستبيان', true);
    document.getElementById('result').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
})();
