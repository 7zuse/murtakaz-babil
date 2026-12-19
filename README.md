# مرتكز بابل — Murtakaz Babil

Arabic (RTL) registration platform for young people in Babil, Iraq.
Users register, log in and edit their own profile. Staff see a dashboard with metrics,
search, edits (all logged in an audit log) and a CSV export for Power BI.

**Stack:** Cloudflare Pages (static pages in `public/`) + Pages Functions (API in `functions/`) + D1 (SQLite).
No build step, no framework. Everything runs on Cloudflare's free tier.

## What's where

| Path | What |
|---|---|
| `public/index.html`, `public/register.html`, `public/css/style.css`, `register.css` | The GUI as designed (look unchanged). `register.html` now saves to the server and has password + consent fields. |
| `public/login.html`, `profile.html`, `skills.html`, `admin.html`, `setup.html`, `privacy.html`, `terms.html` | New pages, built only from the GUI's own colours, fonts and components (`css/app.css`). |
| `functions/_middleware.js` | Security headers, CSRF check, page guards for `/profile` and `/admin`, error handling. |
| `functions/api/*` | The API (see below). |
| `lib/*` | Shared server code: validation, password hashing, sessions, rate limits, audit log. |
| `migrations/0001_init.sql` | Database schema. |
| `test/smoke.mjs` | End-to-end test against a running dev server. |

### Roles

| Role | Can do |
|---|---|
| `user` | Register, log in, view and edit **their own** profile, change password. |
| `viewer` | Dashboard: metrics, list/search, view users, export CSV. No edits. |
| `admin` | Everything a viewer can, plus edit any user, reset passwords, change roles, read the audit log. |

To give a customer team member access: they register normally on the site, then an admin opens
them in the dashboard and changes their role to `viewer` or `admin`.

### Night mode
The moon button in the header switches to a dark theme (sun switches back). The choice is remembered in the browser.
Colours live at the end of `public/css/app.css` under `html.theme-dark`.

### Languages
Arabic (RTL) is the default. The **English** button in the header switches to English (LTR) and the choice is remembered in the browser. All translations live in `public/js/i18n.js` (Arabic text → English); add a line there when you add new Arabic text.

### Security in place
- Passwords hashed with PBKDF2-SHA256 (100,000 iterations, random salt).
- Sessions: random 256-bit token in an `HttpOnly; Secure; SameSite=Lax` `__Host-` cookie; only its SHA-256 is stored. 7-day expiry for users, **12 hours for admins and viewers**. Changing a password or role, or turning on two-step verification, signs out the account's other sessions.
- **Two-step verification (staff):** dashboard → **الأمان** tab → turn on, type the key into Google/Microsoft Authenticator, confirm with a code. After that every login asks for the 6-digit code (a code can't be reused; 5 wrong codes cancel the login). An admin can reset it for a staff member who lost their phone (edit user → reset). Set `STAFF_2FA_REQUIRED=1` to block all admin data until each staff account has it on.
- **Hidden admin area:** to anyone who isn't signed in as admin/viewer, `/admin.html` and every `/api/admin/…` call answer "not found" (404). Staff sign in at `/login.html` and are taken to the dashboard. `/setup.html` also answers 404 once `SETUP_TOKEN` is removed.
- **Turnstile** (Cloudflare's "are you a person?" check) on login and registration, once `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET` are set (Cloudflare → Turnstile → Add widget, hostname = the site's hostname).
- **Per-IP limits counted by Cloudflare** (`ratelimits` in `wrangler.jsonc`, no database writes): 120 API calls a minute, and 20 login/register/setup tries a minute, on top of the D1 limits below.
- Weak passwords: common ones like `password1`, `abc12345`, `qwerty123` are refused.
- CSRF: every POST/PUT to `/api/` must come from the site's own origin.
- Rate limits (stored in D1): registration 15 tries per 5 min per IP, first-admin setup 10 per 5 min, login 30 per 5 min per IP, and an account is locked for 5 min after 8 wrong passwords. To clear all limits at once, run `DELETE FROM rate_limits;` in the D1 console. (Limits are generous per IP because Iraqi mobile carriers put many users behind one IP.)
- Validation on the server for every field (Iraqi phone `07XXXXXXXXX` / `+9647…`, Arabic digits accepted, email, age, fixed lists for status and field). Duplicates blocked: one account per email and per phone.
- Headers: strict Content-Security-Policy, HSTS, `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy, Permissions-Policy.
- Audit log: registrations, self-edits, every admin edit (old → new values), role changes, password resets, staff logins and logouts, failed logins (also for unknown emails), account lockouts, wrong 2FA codes, 2FA on/off/reset, **every time staff open a user's record**, CSV exports and wrong Power BI tokens (10 wrong tokens per hour per IP, then blocked).
- Daily clean-up (cron at 03:17 UTC): expired sessions, login tickets and old rate-limit rows are deleted. The audit log is kept.
- CSV export guards against spreadsheet formula injection.
- No secrets in the repo: tokens live only in Cloudflare environment variables.

**Cloudflare settings that matter (Worker → Settings → Builds):** *Production branch* must be `main`, and the production
*Deploy command* must be `npx wrangler deploy`. Other branches build as previews (`wrangler preview` is a beta command that
needs a separate preview database, so a red preview check on a branch is expected and does not block a merge).

## Two ways to deploy

The same code runs either as a **Cloudflare Worker** (Workers & Pages → Workers → Import a repository;
uses `wrangler.jsonc` + `src/worker.js`) or as a **Pages** project (uses `functions/`). Both serve the
same pages and API.

**If you use a Worker** (this is what the Cloudflare "Import a repository" flow creates):
1. `wrangler.jsonc` holds the D1 database name and **Database ID** (already filled in: `mortakaz`). If you ever
   recreate the database, update the ID there (D1 → your database → overview; it is not a secret).
2. Run the schema in the D1 console (step 1 below).
3. Worker → **Settings → Variables and Secrets**: add `MIN_AGE`, `SETUP_TOKEN` (and optional `EXPORT_TOKEN`) as in step 3 below.
   The D1 binding comes from `wrangler.jsonc`, so you don't add it in the dashboard.
4. Push to `main` (or merge a PR); Cloudflare builds and deploys. Then do step 4 below (`/setup.html`).

## Deploy on Cloudflare Pages (step by step)

You need: the Cloudflare account, the D1 database you already created, and this GitHub repo.

### 1. Create the tables in D1
Cloudflare dashboard → **Storage & Databases → D1** → open your database → **Console**.
Paste the whole content of [`migrations/0001_init_console.sql`](migrations/0001_init_console.sql) (same schema, no comments: the console joins lines, so `--` comments would hide the SQL) and click Execute.

Then do the same with [`migrations/0002_skills_pages_console.sql`](migrations/0002_skills_pages_console.sql) (skills form and admin pages).
Then [`migrations/0003_security_console.sql`](migrations/0003_security_console.sql) (two-step verification).
Then [`migrations/0004_photos_console.sql`](migrations/0004_photos_console.sql) (profile photos; safe to run any time, the site works without it but photos stay off).

Then [`migrations/0005_password_reset_console.sql`](migrations/0005_password_reset_console.sql) ("choose a new password at next login" after an admin reset; safe to run any time, resets work without it but the forced change is skipped).

**Forgot password:** an admin opens the person in *المسجّلون* → *إعادة تعيين كلمة المرور*, gets a temporary password (shown once) and sends it to them; they must pick their own at next login. If the admin password itself is lost, set `SETUP_TOKEN` in Cloudflare, open `/setup.html` → *نسيت كلمة مرور المدير؟*, then delete `SETUP_TOKEN` again.
**Already running the site?** Only run the files you haven't run yet. `0003` adds three columns to `users` and one table; run it **once** (running it twice gives "duplicate column", which is harmless).

(Or from a computer with Node.js: `npx wrangler d1 execute <your-db-name> --remote --file migrations/0001_init.sql`, then the same with `0002_skills_pages.sql`.)

### 2. Create the Pages project
**Workers & Pages → Create → Pages → Connect to Git** → pick `7zuse/murtakaz-babil`.

| Setting | Value |
|---|---|
| Production branch | `main` |
| Framework preset | None |
| Build command | *(leave empty)* |
| Build output directory | `public` |

Click **Save and Deploy**. The first deploy will show "قاعدة البيانات غير مربوطة" on the API until step 3 is done.

### 3. Bind the database and set variables
Pages project → **Settings → Bindings → Add → D1 database**:
- Variable name: **`DB`** (exactly this)
- D1 database: your database

Pages project → **Settings → Variables and Secrets** (Production):

| Name | Type | Value | Required |
|---|---|---|---|
| `MIN_AGE` | Text | Minimum age to register, e.g. `16` or `18`. Default `16`. | Recommended |
| `SETUP_TOKEN` | Secret | A long random string (16+ chars). Only used once, to create the first admin. | Yes, for step 4 |
| `EXPORT_TOKEN` | Secret | A long random string (32+ chars). Lets Power BI pull the CSV automatically. | Optional |
| `TURNSTILE_SITE_KEY` | Text | Site key of a Turnstile widget. Needs `TURNSTILE_SECRET` too. | Recommended |
| `TURNSTILE_SECRET` | Secret | Secret key of the same widget. | Recommended |
| `STAFF_2FA_REQUIRED` | Text | `1` = admins and viewers must turn on two-step verification before they can see any data. Set it after every staff member has turned it on. | Recommended |
| `PBKDF2_ITERATIONS` | Text | Only if logins fail with Cloudflare error 1102 (CPU limit on the free plan): set `50000`. | No |

Then **Deployments → … → Retry deployment** so the new bindings take effect.

Tip: generate random strings at a terminal with `openssl rand -hex 24`.

### 4. Create the first admin
Open `https://<your-site>/setup.html`, enter the `SETUP_TOKEN`, your name, email, phone and a
password of 12+ characters. This works only while no admin exists.
Afterwards **delete `SETUP_TOKEN`** in Cloudflare and redeploy. Log in at `/login.html`; admins land on `/admin.html`.

### 5. Custom domain (when bought)
Pages project → **Custom domains → Set up a custom domain**. HTTPS is automatic.

## Power BI

The export is UTF-8 CSV (with BOM, so Arabic shows correctly) with English column names:
`id, full_name, phone, email, birth_date, age, status, field, registered_at, last_login_at, updated_at`.
Dates are ISO (`2026-12-17` / `2026-12-17T10:30:00Z`). Filters on the dashboard's list (search, status,
field, dates) are applied to the export too.

**Option A — manual file (simplest):** Dashboard → **تصدير البيانات (CSV)** → in Power BI Desktop
**Get Data → Text/CSV** → pick the file → File origin `65001: Unicode (UTF-8)` → Load.
To refresh, download a new file and replace it.

**Option B — automatic refresh:** set `EXPORT_TOKEN` (step 3), then in Power BI Desktop
**Get Data → Web → Advanced**:
- URL: `https://<your-site>/api/admin/export`
- HTTP request header: `Authorization` = `Bearer <EXPORT_TOKEN>`
- Credentials: Anonymous.

Anyone with that token can download all users' data: keep it secret, and change it in Cloudflare if it leaks.
Every token download is written to the audit log as `powerbi-token`.

## Skills & readiness form
`/skills.html` (linked from the account page and after registration). Four parts plus a 6-question test:
skills (fixed list + free text), experience, career goals, how ready the user feels (1–5).
The correct test answers stay on the server (`lib/assessment.js`) and are never sent to the browser.

**Readiness score (0–100)** = test 50% + experience 25% + self-rating 25%.
70+ = «جاهز لسوق العمل», 45–69 = «قريب من الجاهزية», under 45 = «يحتاج إلى تأهيل».
To change questions, skills or weights, edit `lib/assessment.js` (add the English text to `public/js/i18n.js`).

The answers appear in the dashboard (user dialog, KPIs, readiness and top-skills charts) and as extra columns in the CSV export
for Power BI: `skills` (`a | b | c`), `experience_years`, `goal_job`, `goal_field`, `work_type`, `self_rating`, `test_score`, `readiness`, `readiness_level`, ….
In Power BI, after this update, open the query and click **Refresh preview** so it picks up the new columns.

## Site pages (admins)
Dashboard → **الصفحات**: create, edit and delete pages such as "Contact us" or "About". A page lives at `/p/<link>` and,
if ticked, gets a link in every page's footer. The content is plain text, never HTML (so nothing typed there can run as code):
blank line = new paragraph, `## ` = heading, `- ` = bullet, `https://…` links become clickable.

## User data: download and delete
- **Download my data** (account page): a JSON file with the profile, skills form, activity and sessions.
- **Delete my account** (account page, password required): removes the account, sessions and skills form for good, and
  removes personal values from the audit log (the log keeps that an action happened, without the details).
- **Admin delete** (dashboard → user → «حذف المستخدم وبياناته نهائياً»): the same, for requests that come by phone or in person.
  Staff accounts can't delete themselves; another admin does it.

## Local development

```bash
npm install
npm run dev            # starts http://localhost:8788 with a local D1
npm run db:local       # first time only, in another terminal: creates the tables locally (all migrations)
BASE=http://localhost:8788 node test/smoke.mjs
```
(`db:local` needs the dev server to have answered one request first, e.g. open `/api/me`.) Local admin: open
`/setup.html` with the token `local-setup-token-123` (set in `package.json`, local only).

## Not done yet / open points
- **Minimum age** is the `MIN_AGE` setting (default 16) until the customer decides.
- **Forgotten password:** there is no email service, so an admin resets it from the dashboard
  (edit user → new password). Email-based reset needs a mail provider.
- **Privacy policy and terms** (`privacy.html`, `terms.html`) are a sensible starting text, not legal advice: the customer
  should review them and add a contact (e.g. an admin page "تواصل معنا").
- **Test questions and readiness weights** are a first version; the customer may want their own.
