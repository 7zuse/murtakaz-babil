// Arabic / English switch. Arabic (RTL) is the default; English (LTR) is remembered in localStorage.
// Pages are written in Arabic; in English mode every Arabic text node, placeholder and title that
// has an entry below is swapped, including text that scripts or the server add later.
(function () {
  var KEY = 'mb_lang';
  var lang = 'ar';
  try { lang = localStorage.getItem(KEY) === 'en' ? 'en' : 'ar'; } catch (e) {}

  var root = document.documentElement;
  root.lang = lang;
  root.dir = lang === 'en' ? 'ltr' : 'rtl';
  if (lang === 'en') root.classList.add('i18n-pending');

  var EN = {
    // brand, header, footer
    'مرتكز بابل': 'Murtakaz Babil',
    'القائمة الرئيسية': 'Main menu',
    'المجالات': 'Fields',
    'الفكرة': 'The idea',
    'ما يميّزنا': 'Why us',
    'دخول': 'Log in',
    'سجّل الآن': 'Register now',
    'تسجيل الخروج': 'Log out',
    'حسابي': 'My account',
    'لوحة التحكم': 'Dashboard',
    'منصة للتأهيل المهني لطلبة وشباب بابل، العراق': 'A career-training platform for students and young people in Babil, Iraq',
    'سياسة الخصوصية': 'Privacy policy',

    // page titles & meta
    'مرتكز بابل — منصة التأهيل المهني لشباب وطلبة بابل': 'Murtakaz Babil — career training for young people in Babil',
    'مرتكز بابل منصة لدورات التأهيل المهني لطلبة وشباب بابل: مهارات عملية، مدرّبون مختصون، وربط بسوق العمل.': 'Murtakaz Babil offers career-training courses for students and young people in Babil: practical skills, expert trainers and links to the job market.',
    'سجّل الآن — مرتكز بابل': 'Register — Murtakaz Babil',
    'سجّل اهتمامك بدورات التأهيل المهني في مرتكز بابل واحجز مقعدك في الدورة القادمة.': 'Register your interest in Murtakaz Babil career courses and book your seat in the next course.',
    'تسجيل الدخول — مرتكز بابل': 'Log in — Murtakaz Babil',
    'حسابي — مرتكز بابل': 'My account — Murtakaz Babil',
    'لوحة التحكم — مرتكز بابل': 'Dashboard — Murtakaz Babil',
    'إعداد المدير — مرتكز بابل': 'Admin setup — Murtakaz Babil',
    'سياسة الخصوصية — مرتكز بابل': 'Privacy policy — Murtakaz Babil',

    // home
    'مهارة تُتقنها': 'A skill you master,',
    'وفرصة تنتظرك': 'an opportunity that awaits',
    'مرتكز بابل منصة تأهيل مهني لطلبة وشباب بابل: تدريب عملي في التسويق والمحاسبة والبرمجة وغيرها، بمدرّبين مختصين.': 'Murtakaz Babil is a career-training platform for students and young people in Babil: hands-on training in marketing, accounting, programming and more, with expert trainers.',
    'تعرّف على المشروع': 'About the project',
    'حوّل مهارتك إلى فرصة': 'Turn your skill into an opportunity',
    'تعلّم، تدرّب، وانطلق إلى سوق العمل.': 'Learn, train, and step into the job market.',
    'من بابل إلى سوق العمل': 'From Babil to the job market',
    'دورات قريبة منك وبمتناول الجميع.': 'Courses near you, open to everyone.',
    'مصمَّمة لطلبة': 'Designed for students',
    'وشباب بابل.': 'and young people of Babil.',
    'مهارة أكثر.': 'More skills.',
    'فرص أوسع.': 'Wider opportunities.',
    'مهارة': 'Skill', 'أقوى': 'stronger', 'مستقبل': 'Future', 'أوضح': 'clearer', 'مرتكز': 'Murtakaz', 'بابل': 'Babil',
    'البرمجة': 'Programming',
    'ابنِ مواقع وتطبيقات': 'Build websites and apps',
    'التسويق الرقمي': 'Digital marketing',
    'أدِر حملاتك وأعلن': 'Run campaigns and advertise',
    'المحاسبة': 'Accounting',
    'قيود وقوائم مالية': 'Entries and financial statements',
    'التصميم': 'Design',
    'هوية بصرية ومحتوى': 'Visual identity and content',
    'اللغة الإنجليزية': 'English',
    'للعمل والمقابلات': 'For work and interviews',
    'مهارات التوظيف': 'Employability skills',
    'سيرة ذاتية ومقابلة': 'CV and interviews',
    'صورة شخصية': 'Portrait',
    'مجالات التدريب التي نعمل على تقديمها': 'Training fields we are preparing',
    'البرمجة والتقنية': 'Programming & technology',
    'التصميم والمحتوى': 'Design & content',
    'اللغات': 'Languages',
    'المحاسبة والأعمال': 'Accounting & business',
    'فكرة': 'Idea',
    'كثير من الشباب يملكون الشهادة والحماس وتنقصهم المهارة العملية التي تفتح باب العمل. «مرتكز» منصة تجعل المهارة نقطة الارتكاز التي ينطلق منها الشاب نحو عمله ومشروعه.': 'Many young people have the degree and the drive but lack the practical skill that opens the door to work. “Murtakaz” makes skill the anchor point from which young people move toward their job or their own project.',
    '١': '1', '٢': '2', '٣': '3',
    'طلبة الجامعات والإعدادية': 'University and secondary students',
    'مهارات إضافية بجانب الدراسة': 'Extra skills alongside study',
    'الخريجون الباحثون عن عمل': 'Graduates looking for work',
    'تأهيل يربطهم بسوق العمل': 'Training that connects them to the job market',
    'شباب بابل': 'Young people of Babil',
    'فرصة قريبة منهم وبمتناولهم': 'An opportunity close by and within reach',
    'ما يميّز التعلّم على مرتكز بابل': 'What makes learning at Murtakaz Babil different',
    'مهارات تُطلب فعلاً': 'Skills that are really in demand',
    'دورات تُختار بحسب حاجة سوق العمل في بابل.': 'Courses chosen by what the Babil job market needs.',
    'تطبيق قبل النظرية': 'Practice before theory',
    'كل دورة تنتهي بمشروع عملي يُضاف إلى سيرة المتدرّب الذاتية.': 'Every course ends with a real project for the trainee’s CV.',
    'مواعيد تناسب الطالب': 'Schedules that suit students',
    'جداول مسائية ونهاية الأسبوع حتى لا تتعارض مع الدراسة.': 'Evening and weekend sessions that don’t clash with study.',
    'مجموعات صغيرة': 'Small groups',
    'متابعة قريبة من المدرّب لكل متدرّب لضمان الفائدة.': 'Close follow-up from the trainer for every trainee.',
    'قريباً': 'Coming soon',
    'نعمل على إطلاق الدورات وفتح باب التسجيل. ترقّبوا الإعلان.': 'We are preparing the courses and opening registration. Stay tuned.',

    // register
    'احجز مقعدك': 'Book your seat',
    'في الدورة القادمة': 'in the next course',
    'سجّل بياناتك واختر المجال الذي يهمّك، ونتواصل معك عند فتح الحجز للدورة.': 'Enter your details and choose the field you are interested in. We will contact you when booking opens.',
    'التسجيل مجاني ولا يُلزمك بشيء': 'Registration is free and commits you to nothing',
    'أولوية الحجز للمسجّلين مبكراً': 'Early registrants get booking priority',
    'مجموعات صغيرة لضمان المتابعة': 'Small groups for close follow-up',
    'الاسم الثلاثي': 'Full name',
    'رقم الهاتف': 'Phone number',
    'تاريخ الميلاد': 'Date of birth',
    'البريد الإلكتروني': 'Email',
    'كلمة المرور': 'Password',
    'تأكيد كلمة المرور': 'Confirm password',
    '8 أحرف على الأقل، حروف وأرقام': 'At least 8 characters, letters and numbers',
    'أنت': 'You are',
    'المجال المطلوب': 'Field of interest',
    'طالب جامعي': 'University student',
    'طالب إعدادية': 'Secondary school student',
    'خريج باحث عن عمل': 'Graduate looking for work',
    'موظف يريد تطوير مهاراته': 'Employee developing skills',
    'اترك هذا الحقل فارغاً': 'Leave this field empty',
    'أوافق على جمع بياناتي واستخدامها لأغراض مشروع مرتكز بابل وفق': 'I agree to my data being collected and used for the Murtakaz Babil project under the',
    'أرسل طلب التسجيل': 'Submit registration',
    'لديك حساب؟': 'Have an account?',
    'سجّل الدخول': 'Log in',
    'تم استلام طلبك': 'We received your request',
    'اذهب إلى حسابي': 'Go to my account',
    'العودة إلى الصفحة الرئيسية': 'Back to home page',

    // login / setup
    'تسجيل الدخول': 'Log in',
    'إلى حسابك في مرتكز بابل': 'to your Murtakaz Babil account',
    'ليس لديك حساب؟': 'No account yet?',
    'نسيت كلمة المرور؟ تواصل مع فريق مرتكز بابل لإعادة تعيينها.': 'Forgot your password? Contact the Murtakaz Babil team to reset it.',
    'إنشاء حساب المدير': 'Create the admin account',
    'خطوة تُنفَّذ مرة واحدة فقط': 'A one-time step',
    'رمز الإعداد (SETUP_TOKEN)': 'Setup token (SETUP_TOKEN)',
    'الاسم': 'Name',
    'كلمة المرور (12 حرفاً على الأقل)': 'Password (at least 12 characters)',
    'إنشاء المدير': 'Create admin',

    // profile
    'بياناتك في مرتكز بابل': 'Your details at Murtakaz Babil',
    'يمكنك تعديل بياناتك في أي وقت. أي تعديل يُحفظ فوراً.': 'You can edit your details at any time. Changes are saved immediately.',
    'البيانات الشخصية': 'Personal details',
    'حفظ التعديلات': 'Save changes',
    'تغيير كلمة المرور': 'Change password',
    'كلمة المرور الحالية': 'Current password',
    'كلمة المرور الجديدة': 'New password',

    // privacy
    'ما البيانات التي نجمعها؟': 'What data do we collect?',
    'الاسم، رقم الهاتف، تاريخ الميلاد، البريد الإلكتروني، حالتك الدراسية أو المهنية، والمجال الذي يهمّك.': 'Your name, phone number, date of birth, email, study or work status, and the field you are interested in.',
    'لماذا نجمعها؟': 'Why do we collect it?',
    'لبناء قاعدة بيانات عن مهارات الشباب في بابل واحتياجات سوق العمل، والتواصل معك بشأن دورات التأهيل والتدريب وفرص العمل ضمن مشروع مرتكز بابل.': 'To build a database of young people’s skills and job-market needs in Babil, and to contact you about training courses and job opportunities within the Murtakaz Babil project.',
    'من يطّلع عليها؟': 'Who can see it?',
    'فريق مرتكز بابل المخوّل فقط. تُعرض الأرقام الإحصائية المجمّعة للشركاء والجهات الداعمة، ولا نبيع بياناتك لأي جهة.': 'Only the authorised Murtakaz Babil team. Partners and supporters see aggregated statistics only, and we never sell your data.',
    'حقوقك': 'Your rights',
    'يمكنك الاطلاع على بياناتك وتعديلها في أي وقت من صفحة حسابك، ويمكنك طلب حذف حسابك بالتواصل مع فريق المشروع.': 'You can view and edit your data at any time from your account page, and you can ask the project team to delete your account.',
    'الحماية': 'Security',
    'تُحفظ كلمات المرور مشفّرة، ويُسجَّل كل تعديل يجريه فريق الإدارة على بياناتك.': 'Passwords are stored hashed, and every change the admin team makes to your data is logged.',

    // dashboard
    'تصدير البيانات (CSV)': 'Export data (CSV)',
    'المؤشرات': 'Metrics',
    'المسجّلون': 'Registrants',
    'سجل التدقيق': 'Audit log',
    'التسجيلات اليومية (آخر 30 يوماً)': 'Daily sign-ups (last 30 days)',
    'حسب المجال': 'By field',
    'حسب الحالة': 'By status',
    'حسب العمر': 'By age',
    'بحث بالاسم أو البريد أو الهاتف': 'Search by name, email or phone',
    'بحث': 'Search',
    'الحالة': 'Status',
    'كل الحالات': 'All statuses',
    'المجال': 'Field',
    'كل المجالات': 'All fields',
    'الدور': 'Role',
    'المستخدمون': 'Users',
    'الكل': 'All',
    'مشاهد': 'Viewer',
    'مدير': 'Admin',
    'مستخدم': 'User',
    'من': 'From',
    'إلى': 'To',
    'الترتيب': 'Sort',
    'الأحدث': 'Newest',
    'الأقدم': 'Oldest',
    'الهاتف': 'Phone',
    'البريد': 'Email',
    'العمر': 'Age',
    'تاريخ التسجيل': 'Registered',
    'السابق': 'Previous',
    'التالي': 'Next',
    'الوقت': 'Time',
    'المنفّذ': 'By',
    'الإجراء': 'Action',
    'المستخدم': 'User',
    'التفاصيل': 'Details',
    'تعديل بيانات المستخدم': 'Edit user',
    'مشاهد (عرض وتصدير فقط)': 'Viewer (view and export only)',
    'كلمة مرور جديدة (اختياري)': 'New password (optional)',
    'حفظ': 'Save',
    'إغلاق': 'Close',
    'تعديل': 'Edit',
    'عرض': 'View',
    'لا توجد نتائج': 'No results',
    'لا توجد بيانات بعد': 'No data yet',
    'إجمالي المسجّلين': 'Total registrants',
    'اليوم': 'Today',
    'آخر 7 أيام': 'Last 7 days',
    'آخر 30 يوماً': 'Last 30 days',
    'عادوا وسجّلوا الدخول': 'Came back and logged in',
    'سجل التعديلات على هذا المستخدم:': 'Change history for this user:',
    'أقل من 18': 'Under 18',
    'أكثر من 30': 'Over 30',
    'تسجيل جديد': 'New registration',
    'تعديل ذاتي': 'Self edit',
    'تعديل من الإدارة': 'Admin edit',
    'تغيير الدور': 'Role change',
    'إعادة تعيين كلمة المرور': 'Password reset',
    'تصدير CSV': 'CSV export',
    'دخول فاشل': 'Failed login',
    'دخول موظف': 'Staff login',

    // messages from scripts and the server
    'يرجى كتابة الاسم الأول والثاني على الأقل': 'Please enter at least your first and second name',
    'أدخل رقماً عراقياً صحيحاً مثل 07701234567': 'Enter a valid Iraqi number, e.g. 07701234567',
    'أدخل تاريخ ميلاد صحيحاً': 'Enter a valid date of birth',
    'أدخل بريداً إلكترونياً صحيحاً مثل name@example.com': 'Enter a valid email, e.g. name@example.com',
    'كلمة المرور يجب أن تكون 8 أحرف على الأقل وتحتوي على حروف وأرقام': 'Password must be at least 8 characters with letters and numbers',
    'كلمتا المرور غير متطابقتين': 'Passwords do not match',
    'يجب الموافقة لإكمال التسجيل': 'You must agree to complete registration',
    'تعذّر إرسال الطلب': 'Could not send the request',
    'تم حفظ التعديلات': 'Changes saved',
    'تم تغيير كلمة المرور، وتم تسجيل الخروج من الأجهزة الأخرى': 'Password changed, and other devices were signed out',
    'تعذّر الإنشاء': 'Could not create',
    'تم إنشاء حساب المدير. احذف SETUP_TOKEN من إعدادات Cloudflare ثم سجّل الدخول.': 'Admin account created. Delete SETUP_TOKEN in Cloudflare settings, then log in.',
    'تعذّر الاتصال بالخادم، تحقّق من الإنترنت وحاول مجدداً': 'Could not reach the server. Check your connection and try again.',
    'تعذّر تسجيل الدخول': 'Could not log in',
    'قاعدة البيانات غير مربوطة (D1 binding "DB")': 'Database not connected (D1 binding "DB")',
    'طلب مرفوض': 'Request refused',
    'حدث خطأ غير متوقع، حاول مرة أخرى': 'Something went wrong, please try again',
    'يجب الموافقة على سياسة الخصوصية': 'You must accept the privacy policy',
    'الإعداد غير مفعّل': 'Setup is not enabled',
    'رمز الإعداد غير صحيح': 'Wrong setup token',
    'يوجد مدير مسبقاً. احذف SETUP_TOKEN من إعدادات Cloudflare.': 'An admin already exists. Delete SETUP_TOKEN in Cloudflare settings.',
    'أدخل الاسم': 'Enter the name',
    'أدخل بريداً صحيحاً': 'Enter a valid email',
    'أدخل رقم هاتف عراقياً صحيحاً': 'Enter a valid Iraqi phone number',
    'كلمة مرور المدير يجب أن تكون 12 حرفاً على الأقل': 'The admin password must be at least 12 characters',
    'البريد الإلكتروني أو كلمة المرور غير صحيحة': 'Wrong email or password',
    'تم إيقاف الدخول مؤقتاً بسبب محاولات خاطئة كثيرة، حاول بعد 5 دقائق': 'Login is paused after too many wrong attempts. Try again in 5 minutes.',
    'مستخدم غير موجود': 'User not found',
    'دور غير صالح': 'Invalid role',
    'لا يمكنك إزالة صلاحية المدير عن نفسك': 'You cannot remove your own admin role',
    'كلمة المرور الحالية غير صحيحة': 'Current password is wrong',
    'كلمة المرور يجب أن تكون 8 أحرف على الأقل': 'Password must be at least 8 characters',
    'كلمة المرور طويلة جداً': 'Password is too long',
    'كلمة المرور يجب أن تحتوي على حروف وأرقام': 'Password must contain letters and numbers',
    'الاسم طويل جداً': 'Name is too long',
    'الاسم يحتوي على رموز غير مسموحة': 'Name contains characters that are not allowed',
    'اختر حالة من القائمة': 'Choose a status from the list',
    'اختر مجالاً من القائمة': 'Choose a field from the list',
    'يرجى تصحيح الحقول المؤشّرة': 'Please correct the highlighted fields',
    'هذا البريد مسجّل مسبقاً': 'This email is already registered',
    'رقم الهاتف مسجّل مسبقاً': 'This phone number is already registered',
    'البيانات مسجّلة مسبقاً': 'Already registered',
    'نوع الطلب غير مدعوم': 'Unsupported request type',
    'الطلب كبير جداً': 'Request too large',
    'صيغة الطلب غير صحيحة': 'Malformed request',
    'محاولات كثيرة، يرجى المحاولة لاحقاً': 'Too many attempts, please try again later',
    'يجب تسجيل الدخول': 'Please log in',
    'ليست لديك صلاحية': 'You do not have permission',
    'غير موجود': 'Not found',
    'الطريقة غير مسموحة': 'Method not allowed'
  };

  // Text built from pieces in scripts: [pattern, replacement function]
  function tr(s) { return EN[s] !== undefined ? EN[s] : s; }
  var PATTERNS = [
    [/^شكراً (.+)، تم استلام طلبك$/, function (m) { return 'Thank you ' + m[1] + ', we received your request'; }],
    [/^سجّلنا اهتمامك بمجال «(.+)» وسنتواصل معك عند فتح الحجز\. يمكنك تعديل بياناتك في أي وقت من صفحة حسابك\.$/,
      function (m) { return 'We noted your interest in “' + tr(m[1]) + '” and will contact you when booking opens. You can edit your details any time from your account page.'; }],
    [/^يجب أن يكون عمرك (\d+) سنة على الأقل$/, function (m) { return 'You must be at least ' + m[1] + ' years old'; }],
    [/^أهلاً (.+)$/, function (m) { return 'Hello ' + m[1]; }],
    [/^تاريخ التسجيل: (.+)$/, function (m) { return 'Registered: ' + m[1]; }],
    [/^آخر تعديل: (.+)$/, function (m) { return 'Last updated: ' + m[1]; }],
    [/^(\d+) نتيجة · صفحة (\d+) من (\d+)$/, function (m) { return m[1] + ' results · page ' + m[2] + ' of ' + m[3]; }],
    [/^صفحة (\d+)$/, function (m) { return 'Page ' + m[1]; }],
    [/^تعديل: (.+)$/, function (m) { return 'Edit: ' + m[1]; }],
    [/^عرض: (.+)$/, function (m) { return 'View: ' + m[1]; }]
  ];

  function translate(text) {
    var t = text.trim();
    if (!t || !/[\u0600-\u06FF]/.test(t)) return null;
    var out = EN[t];
    if (out === undefined) {
      for (var i = 0; i < PATTERNS.length && out === undefined; i++) {
        var m = t.match(PATTERNS[i][0]);
        if (m) out = PATTERNS[i][1](m);
      }
    }
    if (out === undefined && t.indexOf('·') !== -1) {
      // "a · b · c": translate each known part
      var parts = t.split('·').map(function (p) { return p.trim(); });
      var changed = false;
      parts = parts.map(function (p) { if (EN[p] !== undefined) { changed = true; return EN[p]; } return p; });
      if (changed) out = parts.join(' · ').trim();
    }
    if (out === undefined) return null;
    var lead = text.match(/^\s*/)[0], trail = text.match(/\s*$/)[0];
    return lead + out + trail;
  }

  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  function translateNode(node) {
    if (node.nodeType === 3) {
      var p = node.parentNode;
      if (p && (p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE')) return;
      var r = translate(node.nodeValue);
      if (r !== null && r !== node.nodeValue) node.nodeValue = r;
      return;
    }
    if (node.nodeType !== 1) return;
    ATTRS.forEach(function (a) {
      var v = node.getAttribute(a);
      if (v) { var r = translate(v); if (r !== null) node.setAttribute(a, r); }
    });
    for (var c = node.firstChild; c; c = c.nextSibling) translateNode(c);
  }

  function translatePage() {
    var t = translate(document.title);
    if (t) document.title = t;
    var meta = document.querySelector('meta[name="description"]');
    if (meta) { var d = translate(meta.content); if (d) meta.content = d; }
    translateNode(document.body);
    new MutationObserver(function (list) {
      list.forEach(function (m) {
        if (m.type === 'characterData') translateNode(m.target);
        m.addedNodes && m.addedNodes.forEach(translateNode);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function addToggle() {
    var bar = document.querySelector('.header-actions');
    if (!bar) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'lang-toggle';
    b.lang = lang === 'en' ? 'ar' : 'en';
    b.textContent = lang === 'en' ? 'العربية' : 'English';
    b.setAttribute('aria-label', lang === 'en' ? 'التبديل إلى العربية' : 'Switch to English');
    b.addEventListener('click', function () {
      try { localStorage.setItem(KEY, lang === 'en' ? 'ar' : 'en'); } catch (e) {}
      location.reload();
    });
    bar.insertBefore(b, bar.firstChild);
  }

  document.addEventListener('DOMContentLoaded', function () {
    addToggle();                         // added before translating, so its label stays as written
    if (lang === 'en') translatePage();
    root.classList.remove('i18n-pending');
  });

  window.MB_LANG = lang;
  window.MB_T = function (s) { if (lang !== 'en') return s; var r = translate(s); return r === null ? s : r; };
})();
