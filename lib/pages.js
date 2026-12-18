// Pages that admins create from the dashboard. They live at /p/<slug>.
// The body is plain text (never HTML), so nothing an admin types can run as code on the site:
//   "## Heading"   → heading
//   "- item"       → bullet list
//   blank line     → new paragraph
//   https://… links are made clickable.
import { HttpError } from './http.js';

export const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,58}[a-z0-9])?$/;

export function validatePage(body, { partial = false } = {}) {
  const out = {};
  const errors = {};
  const has = (k) => body[k] !== undefined;
  if (!partial || has('title')) {
    const t = String(body.title ?? '').trim().replace(/\s+/g, ' ');
    if (t.length < 2 || t.length > 120) errors.title = 'العنوان مطلوب (حتى 120 حرفاً)';
    else out.title = t;
  }
  if (!partial || has('slug')) {
    const s = String(body.slug ?? '').trim().toLowerCase();
    if (!SLUG_PATTERN.test(s)) errors.slug = 'الرابط: حروف إنجليزية صغيرة وأرقام وشرطة (-) فقط، مثل contact-us';
    else out.slug = s;
  }
  if (!partial || has('body')) {
    const b = String(body.body ?? '').replace(/\r\n/g, '\n').trim();
    if (b.length < 1 || b.length > 20000) errors.body = 'المحتوى مطلوب (حتى 20,000 حرف)';
    else out.body = b;
  }
  if (has('showInFooter')) out.show_in_footer = body.showInFooter ? 1 : 0;
  if (Object.keys(errors).length) throw new HttpError('يرجى تصحيح الحقول المؤشّرة', 422, { fields: errors });
  return out;
}

export function publicPage(row) {
  return {
    id: row.id, slug: row.slug, title: row.title, body: row.body, showInFooter: !!row.show_in_footer,
    createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function inline(text) {
  // escape first, then turn plain https:// URLs into links (the URL is already escaped)
  return escapeHtml(text).replace(/https:\/\/[^\s<>"']+/g, (u) => `<a class="link" href="${u}" rel="noopener nofollow">${u}</a>`);
}

export function renderBody(text) {
  const out = [];
  let para = [];
  let list = [];
  const flushPara = () => { if (para.length) out.push(`<p>${para.map(inline).join('<br>')}</p>`); para = []; };
  const flushList = () => { if (list.length) out.push(`<ul class="page-list">${list.map((i) => `<li>${inline(i)}</li>`).join('')}</ul>`); list = []; };
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) { flushPara(); flushList(); continue; }
    if (line.startsWith('## ')) { flushPara(); flushList(); out.push(`<h2>${inline(line.slice(3))}</h2>`); continue; }
    if (line.startsWith('- ')) { flushPara(); list.push(line.slice(2)); continue; }
    flushList();
    para.push(line);
  }
  flushPara(); flushList();
  return out.join('\n');
}

// Full HTML document for /p/<slug>, using the same header, footer and styles as the other pages.
export function renderPage(page) {
  const title = escapeHtml(page.title);
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="icon" href="/favicon.ico" sizes="48x48">
  <link rel="icon" href="/icons/favicon-32.png" type="image/png" sizes="32x32">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="manifest" href="/manifest.webmanifest">
  <meta name="theme-color" content="#0f365e">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-title" content="مرتكز بابل">
  <meta name="apple-mobile-web-app-status-bar-style" content="default">
  <title>${title} — مرتكز بابل</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@300;400;500;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/css/style.css">
  <link rel="stylesheet" href="/css/register.css">
  <link rel="stylesheet" href="/css/app.css">
  <script src="/js/i18n.js"></script>
</head>
<body>
  <svg width="0" height="0" style="position:absolute" aria-hidden="true">
    <defs><symbol id="i-arrow-up-left" viewBox="0 0 24 24"><path d="M17 7L7 17M7 8v9h9"/></symbol></defs>
  </svg>
  <header class="site-header">
    <div class="container site-header__inner">
      <a href="/index.html" class="brand">مرتكز بابل</a>
      <nav class="site-nav" aria-label="القائمة الرئيسية">
        <ul class="nav-pill">
          <li><a href="/index.html#fields">المجالات</a></li>
          <li><a href="/index.html#about">الفكرة</a></li>
          <li><a href="/index.html#features">ما يميّزنا</a></li>
        </ul>
      </nav>
      <div class="header-actions">
        <a href="/login.html" class="header-login">دخول</a>
        <a href="/register.html" class="header-cta">سجّل الآن <svg class="icon"><use href="#i-arrow-up-left"/></svg></a>
      </div>
    </div>
  </header>
  <main>
    <section class="page">
      <div class="container" style="max-width:820px">
        <div class="page__head"><h1>${title}<span>مرتكز بابل</span></h1></div>
        <article class="form-card legal custom-page" dir="auto">
${renderBody(page.body)}
        </article>
      </div>
    </section>
  </main>
  <footer class="site-footer">
    <div class="container site-footer__inner">
      <div class="brand">مرتكز بابل</div>
      <small>منصة للتأهيل المهني لطلبة وشباب بابل، العراق · <a href="/privacy.html">سياسة الخصوصية</a> · <a href="/terms.html">شروط الاستخدام</a></small>
    </div>
  </footer>
  <script src="/js/api.js"></script>
</body>
</html>`;
}

export function notFoundPage() {
  return renderPage({ title: 'الصفحة غير موجودة', body: 'لم نجد هذه الصفحة. ربما حُذفت أو تغيّر رابطها.' });
}
