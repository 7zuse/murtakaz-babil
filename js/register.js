// Registration form (register.html)

(function () {
  const form = document.getElementById('registerForm');
  const done = document.getElementById('registerDone');
  if (!form || !done) return;

  const fullName = document.getElementById('fullName');
  const phone = document.getElementById('phone');
  const birthDate = document.getElementById('birthDate');
  const email = document.getElementById('email');

  const STORAGE_KEY = 'murtakaz_registrations';
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const PHONE_PATTERN = /^(07\d{9}|\+?9647\d{9})$/;   // 07XXXXXXXXX or +9647XXXXXXXXX

  // people type Arabic-Indic digits on phones, so normalise before checking
  function toLatinDigits(text) {
    return text.replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); });
  }

  function setError(input, message) {
    document.getElementById(input.id + 'Error').textContent = message;
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
  }

  // TODO: send the entry to the server once there is one.
  // For now it is only kept in this browser, so nothing reaches the team yet.
  function save(entry) {
    try {
      const all = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      all.push(entry);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    } catch (err) {
      // storage can be blocked (private mode); the form still completes
    }
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();

    const name = fullName.value.trim().replace(/\s+/g, ' ');
    const number = toLatinDigits(phone.value.trim()).replace(/[\s-]/g, '');
    let valid = true;

    if (name.split(' ').length < 2) {
      setError(fullName, 'يرجى كتابة الاسم الأول والثاني على الأقل');
      valid = false;
    } else {
      setError(fullName, '');
    }

    if (!PHONE_PATTERN.test(number)) {
      setError(phone, 'أدخل رقماً عراقياً صحيحاً مثل 07701234567');
      valid = false;
    } else {
      setError(phone, '');
    }

    const born = birthDate.value;   // yyyy-mm-dd from the date input
    const today = new Date().toISOString().slice(0, 10);
    if (!born || born < '1940-01-01' || born > today) {
      setError(birthDate, 'أدخل تاريخ ميلاد صحيحاً');
      valid = false;
    } else {
      setError(birthDate, '');
    }

    const mail = email.value.trim();
    if (!EMAIL_PATTERN.test(mail)) {
      setError(email, 'أدخل بريداً إلكترونياً صحيحاً مثل name@example.com');
      valid = false;
    } else {
      setError(email, '');
    }

    if (!valid) return;

    const entry = {
      name: name,
      phone: number,
      birthDate: born,
      email: mail,
      status: form.status.value,
      field: form.field.value,
      createdAt: new Date().toISOString()
    };
    save(entry);

    document.getElementById('doneTitle').textContent = 'شكراً ' + name.split(' ')[0] + '، تم استلام طلبك';
    document.getElementById('doneText').textContent =
      'سجّلنا اهتمامك بمجال «' + entry.field + '» وسنتواصل معك عند فتح الحجز.';

    form.hidden = true;
    done.hidden = false;
    done.scrollIntoView({ block: 'center' });
  });
})();
