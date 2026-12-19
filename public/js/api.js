// Tiny client for the site's API. Shared by every page.
window.MB = (function () {
  async function call(method, url, body) {
    const opts = { method: method, headers: {}, credentials: 'same-origin' };
    if (body !== undefined) {
      opts.headers['content-type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    let res, data;
    try {
      res = await fetch(url, opts);
      data = await res.json().catch(function () { return {}; });
    } catch (e) {
      return { ok: false, status: 0, error: 'تعذّر الاتصال بالخادم، تحقّق من الإنترنت وحاول مجدداً' };
    }
    data.status = res.status;
    // an admin reset this password: the person must choose their own first
    if (data.code === 'must_change_password' && location.pathname.indexOf('change-password') === -1) {
      location.href = '/change-password.html';
    }
    if (!res.ok) data.ok = false;
    return data;
  }

  function toLatinDigits(text) {
    return String(text).replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); });
  }

  // Shows server field errors under the matching inputs (<p id="{name}Error">).
  function showErrors(form, fields) {
    form.querySelectorAll('.form-error').forEach(function (p) { p.textContent = ''; });
    form.querySelectorAll('[aria-invalid]').forEach(function (i) { i.setAttribute('aria-invalid', 'false'); });
    let first = null;
    Object.keys(fields || {}).forEach(function (name) {
      const p = form.querySelector('#' + name + 'Error');
      const input = form.querySelector('[name="' + name + '"]');
      if (p) p.textContent = fields[name];
      if (input) { input.setAttribute('aria-invalid', 'true'); first = first || input; }
    });
    if (first) first.focus();
  }

  function alertBox(el, message, ok) {
    if (!el) return;
    el.textContent = message || '';
    el.classList.toggle('is-shown', !!message);
    el.classList.toggle('form-alert--ok', !!ok);
  }

  function fillSelect(select, options, current) {
    select.innerHTML = '';
    options.forEach(function (o) {
      const opt = document.createElement('option');
      opt.textContent = o;
      opt.value = o;
      if (o === current) opt.selected = true;
      select.appendChild(opt);
    });
  }

  async function logout() {
    await call('POST', '/api/logout');
    location.href = '/index.html';
  }

  // Footer: links to the pages admins create in the dashboard (/p/<slug>).
  document.addEventListener('DOMContentLoaded', async function () {
    const small = document.querySelector('.site-footer small');
    if (!small) return;
    const res = await call('GET', '/api/pages');
    (res.pages || []).forEach(function (p) {
      const a = document.createElement('a');
      a.href = '/p/' + encodeURIComponent(p.slug);
      a.textContent = p.title;
      small.appendChild(document.createTextNode(' · '));
      small.appendChild(a);
    });
  });

  // Header: "دخول" becomes "حسابي" / "لوحة التحكم" when signed in.
  document.addEventListener('DOMContentLoaded', async function () {
    const link = document.querySelector('.header-login');
    if (!link) return;
    const me = await call('GET', '/api/me');
    if (me.ok && me.user) {
      const staff = me.user.role === 'admin' || me.user.role === 'viewer';
      link.textContent = staff ? 'لوحة التحكم' : 'حسابي';
      link.href = staff ? '/admin.html' : '/profile.html';
    }
  });

  // Cloudflare Turnstile ("are you a person?") on login and registration.
  // Does nothing until the site key and secret are set in Cloudflare (see README).
  // Usage: const human = MB.human(containerElement); ... body.turnstileToken = human.token(); ... human.reset();
  function human(container) {
    let token = '', widget = null;
    const api = { token: function () { return token; }, reset: function () { token = ''; if (widget !== null && window.turnstile) window.turnstile.reset(widget); } };
    if (!container) return api;
    call('GET', '/api/config').then(function (cfg) {
      if (!cfg.turnstileSiteKey) return;
      const lang = document.documentElement.lang === 'en' ? 'en' : 'ar';
      function render() {
        widget = window.turnstile.render(container, {
          sitekey: cfg.turnstileSiteKey, language: lang, theme: 'auto',
          callback: function (t) { token = t; },
          'expired-callback': function () { token = ''; },
          'error-callback': function () { token = ''; }
        });
      }
      if (window.turnstile) { render(); return; }
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true;
      s.addEventListener('load', render);
      document.head.appendChild(s);
    });
    return api;
  }

  return { human: human, call: call, toLatinDigits: toLatinDigits, showErrors: showErrors, alertBox: alertBox, fillSelect: fillSelect, logout: logout };
})();
