// Registration form (register.html): validates in the browser, then saves to the server.

(function () {
  const form = document.getElementById('registerForm');
  const done = document.getElementById('registerDone');
  if (!form || !done) return;
  const human = MB.human(document.getElementById('turnstileBox'));

  const fullName = document.getElementById('fullName');
  const phone = document.getElementById('phone');
  const birthDate = document.getElementById('birthDate');
  const email = document.getElementById('email');
  const password = document.getElementById('password');
  const password2 = document.getElementById('password2');
  const consent = document.getElementById('consent');
  const alertEl = document.getElementById('formAlert');
  const submit = form.querySelector('.form-submit');

  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const PHONE_PATTERN = /^(07\d{9}|(\+|00)?9647\d{9})$/;   // 07XXXXXXXXX or +9647XXXXXXXXX
  let minAge = 16;

  MB.call('GET', '/api/config').then(function (cfg) {
    if (cfg && typeof cfg.minAge === 'number') minAge = cfg.minAge;
    const max = new Date();
    max.setFullYear(max.getFullYear() - minAge);
    birthDate.max = max.toISOString().slice(0, 10);
  });

  function setError(input, message) {
    document.getElementById(input.id + 'Error').textContent = message;
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
  }

  function ageOf(born) {
    const b = new Date(born + 'T00:00:00Z');
    const t = new Date();
    let age = t.getUTCFullYear() - b.getUTCFullYear();
    if (t.getUTCMonth() < b.getUTCMonth() || (t.getUTCMonth() === b.getUTCMonth() && t.getUTCDate() < b.getUTCDate())) age--;
    return age;
  }

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    MB.alertBox(alertEl, '');

    const name = fullName.value.trim().replace(/\s+/g, ' ');
    const number = MB.toLatinDigits(phone.value.trim()).replace(/[\s-]/g, '');
    let valid = true;

    if (name.split(' ').length < 2) { setError(fullName, 'يرجى كتابة الاسم الأول والثاني على الأقل'); valid = false; }
    else setError(fullName, '');

    if (!PHONE_PATTERN.test(number)) { setError(phone, 'أدخل رقماً عراقياً صحيحاً مثل 07701234567'); valid = false; }
    else setError(phone, '');

    const born = birthDate.value;   // yyyy-mm-dd from the date input
    const today = new Date().toISOString().slice(0, 10);
    if (!born || born < '1940-01-01' || born > today) { setError(birthDate, 'أدخل تاريخ ميلاد صحيحاً'); valid = false; }
    else if (ageOf(born) < minAge) { setError(birthDate, 'يجب أن يكون عمرك ' + minAge + ' سنة على الأقل'); valid = false; }
    else setError(birthDate, '');

    const mail = email.value.trim();
    if (!EMAIL_PATTERN.test(mail)) { setError(email, 'أدخل بريداً إلكترونياً صحيحاً مثل name@example.com'); valid = false; }
    else setError(email, '');

    const pw = password.value;
    if (pw.length < 8 || !/[0-9٠-٩]/.test(pw) || !/[A-Za-z\u0600-\u06FF]/.test(pw)) {
      setError(password, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل وتحتوي على حروف وأرقام'); valid = false;
    } else setError(password, '');

    if (password2.value !== pw) { setError(password2, 'كلمتا المرور غير متطابقتين'); valid = false; }
    else setError(password2, '');

    if (!consent.checked) { setError(consent, 'يجب الموافقة لإكمال التسجيل'); valid = false; }
    else setError(consent, '');

    if (!valid) return;

    submit.disabled = true;
    const res = await MB.call('POST', '/api/register', {
      turnstileToken: human.token(),
      fullName: name,
      phone: number,
      birthDate: born,
      email: mail,
      password: pw,
      status: form.status.value,
      field: form.field.value,
      consent: true,
      website: form.website.value
    });
    submit.disabled = false;
    human.reset();

    if (!res.ok) {
      if (res.fields) MB.showErrors(form, res.fields);
      MB.alertBox(alertEl, res.error || 'تعذّر إرسال الطلب');
      return;
    }

    document.getElementById('doneTitle').textContent = 'شكراً ' + res.firstName + '، تم استلام طلبك';
    document.getElementById('doneText').textContent =
      'سجّلنا اهتمامك بمجال «' + res.field + '» وسنتواصل معك عند فتح الحجز. يمكنك تعديل بياناتك في أي وقت من صفحة حسابك.';

    form.hidden = true;
    done.hidden = false;
    done.scrollIntoView({ block: 'center' });
  });
})();
