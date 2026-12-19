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
    // password reset panel, forced password change, admin recovery
    'إعادة تعيين كلمة المرور': 'Reset password',
    'إعادة تعيين كلمة المرور: ': 'Reset password: ',
    'استخدمها عندما ينسى الشخص كلمة مروره. سيتم تسجيل خروجه من كل أجهزته، ويُسجَّل الإجراء في سجل التدقيق.': 'Use this when someone forgets their password. They are signed out of every device, and the action is recorded in the audit log.',
    'إنشاء كلمة مرور مؤقتة عشوائية (مستحسن)': 'Create a random temporary password (recommended)',
    'كتابة كلمة مرور بنفسي': 'Type a password myself',
    'يجب عليه اختيار كلمة مرور خاصة به عند الدخول القادم': 'They must choose their own password at next sign-in',
    'للتأكيد: اكتب كلمة مرورك أنت (المدير)': 'To confirm, type your own (admin) password',
    'إعادة التعيين': 'Reset',
    'إلغاء': 'Cancel',
    'كلمة المرور المؤقتة الجديدة:': 'New temporary password:',
    'أرسلها للشخص بنفسك (اتصال أو واتساب). لن تظهر مرة أخرى، ولا تُحفظ في أي مكان.': 'Send it to the person yourself (call or WhatsApp). It will not be shown again and is not stored anywhere.',
    'نسخ': 'Copy',
    'تم النسخ ✓': 'Copied ✓',
    'تم': 'Done',
    'كلمة مروري': 'My password',
    'تغيير كلمة مروري': 'Change my password',
    'غيّر كلمة مرور حسابك أنت. لإعادة تعيين كلمة مرور مستخدم أو موظف آخر افتح حسابه من تبويب «المسجّلون» ثم «إعادة تعيين كلمة المرور».': 'Change the password of your own account. To reset another user’s or staff member’s password, open their account in the “Registrants” tab, then “Reset password”.',
    'لحسابك أنت: تبويب الأمان ← تغيير كلمة مروري': 'For your own account: Security tab → Change my password',
    'اكتب كلمة مرورك للتأكيد': 'Type your password to confirm',
    'تعذّرت إعادة التعيين': 'Could not reset the password',
    'كلمة مرورك غير صحيحة': 'Your password is incorrect',
    'لتغيير كلمة مرورك استخدم «تغيير كلمة المرور» من تبويب الأمان': 'To change your own password, use “Change my password” in the Security tab',
    'محاولة إعادة تعيين بكلمة مرور مدير خاطئة': 'Reset attempt with wrong admin password',
    'استعادة حساب المدير': 'Admin account recovery',
    'اختيار كلمة مرور جديدة — مرتكز بابل': 'Choose a new password — Murtakaz Babil',
    'اختر كلمة مرور جديدة': 'Choose a new password',
    'لحماية حسابك في مرتكز بابل': 'to protect your Murtakaz Babil account',
    'أُعيد تعيين كلمة مرورك من قبل فريق مرتكز بابل. اكتب كلمة المرور المؤقتة التي وصلتك، ثم اختر كلمة مرور خاصة بك لا يعرفها أحد غيرك.': 'Your password was reset by the Murtakaz Babil team. Type the temporary password you were given, then choose your own password that only you know.',
    'اكتب كلمة مرورك الحالية ثم اختر كلمة مرور جديدة. سيتم تسجيل الخروج من أجهزتك الأخرى.': 'Type your current password, then choose a new one. Your other devices will be signed out.',
    'كلمة المرور الحالية (المؤقتة)': 'Current (temporary) password',
    'أعد كتابة كلمة المرور الجديدة': 'Type the new password again',
    'حفظ كلمة المرور': 'Save password',
    'تم حفظ كلمة المرور الجديدة': 'New password saved',
    'اختر كلمة مرور مختلفة عن الحالية': 'Choose a password different from the current one',
    'يجب اختيار كلمة مرور جديدة أولاً': 'You must choose a new password first',
    'نسيت كلمة مرور المدير؟': 'Forgot the admin password?',
    'استعادة حساب المدير برمز الإعداد': 'Recover the admin account with the setup token',
    'بريد حساب المدير': 'Admin account email',
    'كلمة المرور الجديدة (12 حرفاً على الأقل)': 'New password (at least 12 characters)',
    'فقدت هاتفي أيضاً: أوقف التحقق بخطوتين لهذا الحساب': 'I also lost my phone: turn off two-step verification for this account',
    'تعيين كلمة المرور الجديدة': 'Set the new password',
    'لا يوجد حساب مدير بهذا البريد': 'No admin account with this email',
    'تعذّرت الاستعادة': 'Recovery failed',
    'تم تغيير كلمة مرور المدير. احذف SETUP_TOKEN من إعدادات Cloudflare ثم سجّل الدخول.': 'The admin password was changed. Delete SETUP_TOKEN from the Cloudflare settings, then sign in.',
    // profile photo, progress, readiness report, dashboard filters
    'تقرير الجاهزية — مرتكز بابل': 'Readiness report — Murtakaz Babil',
    'تقرير الجاهزية': 'Readiness report',
    'رجوع': 'Back',
    'لحفظه ملف PDF: اضغط «طباعة» ثم اختر «حفظ بتنسيق PDF».': 'To save it as a PDF: press “Print”, then choose “Save as PDF”.',
    'طباعة / حفظ PDF': 'Print / save PDF',
    'تقرير الجاهزية لسوق العمل': 'Job-market readiness report',
    'مرتكز بابل · منصة للتأهيل المهني لطلبة وشباب بابل، العراق': 'Murtakaz Babil · a career-training platform for students and young people in Babil, Iraq',
    'الصورة الشخصية': 'Profile photo',
    'المهارات والخبرة': 'Skills and experience',
    'النتائج': 'Results',
    'طريقة الحساب: نصف الدرجة من الاختبار، وربعها من سنوات الخبرة، وربعها من التقييم الذاتي.': 'How it is calculated: half from the test, a quarter from years of experience, a quarter from the self-rating.',
    'سنوات الخبرة': 'Years of experience',
    'الوظيفة المطلوبة': 'Desired job',
    'نوع العمل': 'Work type',
    'آخر تحديث للاستبيان': 'Form last updated',
    'املأ استبيان المهارات أولاً ليظهر تقريرك.': 'Fill in the skills form first to see your report.',
    'إضافة صورة شخصية': 'Add a profile photo',
    'تغيير الصورة': 'Change photo',
    'حذف الصورة': 'Remove photo',
    'اكتمال ملفك': 'Profile completion',
    'ملفك مكتمل ✓': 'Your profile is complete ✓',
    'البيانات الأساسية': 'Basic details',
    'يجب أن تكون الصورة بصيغة JPG أو PNG أو WebP': 'The photo must be a JPG, PNG or WebP file',
    'الصورة كبيرة جداً': 'The photo is too large',
    'تعذّرت قراءة الصورة، جرّب صورة أخرى': 'Could not read the photo, try another one',
    'تعذّر رفع الصورة': 'Could not upload the photo',
    'تم حفظ الصورة': 'Photo saved',
    'تم حذف الصورة': 'Photo removed',
    'لا توجد صورة': 'No photo',
    'تقرير الجاهزية (طباعة / PDF)': 'Readiness report (print / PDF)',
    'طباعة تقرير الجاهزية (PDF)': 'Print readiness report (PDF)',
    'الاستبيان: الكل': 'Form: all',
    'أكملوا الاستبيان': 'Completed the form',
    'لم يكملوا الاستبيان': 'Have not completed the form',
    'كل مستويات الجاهزية': 'All readiness levels',
    'مسح الفلاتر': 'Clear filters',
    'بحث بالبريد أو اسم المستخدم أو IP': 'Search by email, user name or IP',
    'كل الإجراءات': 'All actions',
    'لا توجد سجلات مطابقة': 'No matching entries',
    'نسبة الإكمال': 'Completion rate',
    'أضافوا صورة شخصية': 'Added a profile photo',
    'ملف مكتمل بالكامل': 'Fully complete profile',
    'رفع صورة شخصية': 'Uploaded profile photo',
    'حذف الصورة الشخصية': 'Removed profile photo',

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
    'الطريقة غير مسموحة': 'Method not allowed',

    // privacy & terms
    'شروط الاستخدام': 'Terms of use',
    'شروط الاستخدام — مرتكز بابل': 'Terms of use — Murtakaz Babil',
    'مرتكز بابل · آخر تحديث: كانون الأول 2026': 'Murtakaz Babil · Last updated: December 2026',
    'و': ' and ',
    'توضّح هذه الصفحة ما البيانات التي يجمعها موقع مرتكز بابل، ولماذا، ومن يطّلع عليها، وكيف تتحكّم بها.': 'This page explains what data the Murtakaz Babil site collects, why, who can see it, and how you control it.',
    'بيانات التسجيل: الاسم، رقم الهاتف، البريد الإلكتروني، تاريخ الميلاد، حالتك الدراسية أو المهنية، والمجال الذي يهمّك.': 'Registration details: name, phone number, email, date of birth, your study or work status, and the field you are interested in.',
    'استبيان المهارات والجاهزية (اختياري): مهاراتك، خبرتك، أهدافك المهنية، تقييمك لجاهزيتك، وإجاباتك في الاختبار القصير ونتيجته.': 'Skills & readiness form (optional): your skills, experience, career goals, how ready you feel, and your short-test answers and score.',
    'بيانات تقنية للحماية: عنوان IP، نوع المتصفح، وأوقات الدخول والتعديلات.': 'Technical data for security: IP address, browser type, and times of logins and edits.',
    'لا نجمع بيانات الموقع الجغرافي، ولا نستخدم أدوات تتبّع إعلانية.': 'We do not collect your location and we do not use advertising trackers.',
    'لبناء قاعدة بيانات عن مهارات الشباب في بابل واحتياجات سوق العمل، واقتراح الدورات المناسبة لك، والتواصل معك بشأن التدريب وفرص العمل ضمن مشروع مرتكز بابل. نعتمد على موافقتك التي تعطيها عند التسجيل.': 'To build a picture of young people’s skills in Babil and the needs of the job market, suggest suitable courses, and contact you about training and job opportunities within the Murtakaz Babil project. We rely on the consent you give when you register.',
    'فريق مرتكز بابل المخوّل فقط، وكل عملية يجريها الفريق على بياناتك تُسجَّل في سجل تدقيق. تُعرض للشركاء والجهات الداعمة أرقام وإحصاءات مجمّعة لا تكشف هويتك. لا نبيع بياناتك ولا نشاركها لأغراض إعلانية.': 'Only the authorised Murtakaz Babil team, and every action the team takes on your data is recorded in an audit log. Partners and funders see only combined figures that do not identify you. We never sell your data or share it for advertising.',
    'أين تُحفظ؟': 'Where is it stored?',
    'تُحفظ البيانات على خدمات Cloudflare السحابية، وقد تكون الخوادم خارج العراق. الاتصال بالموقع مشفّر (HTTPS)، وكلمات المرور تُحفظ مشفّرة ولا يستطيع أحد قراءتها، بما في ذلك فريق الإدارة.': 'Data is stored on Cloudflare’s cloud services, and the servers may be outside Iraq. Connections to the site are encrypted (HTTPS), and passwords are stored hashed so nobody can read them, including the admin team.',
    'كم نحتفظ بها؟': 'How long do we keep it?',
    'ما دام حسابك موجوداً. يمكنك حذفه في أي وقت.': 'As long as your account exists. You can delete it at any time.',
    'الاطلاع والتعديل:': 'View and edit:',
    'من صفحة «حسابي» في أي وقت.': 'from the “My account” page at any time.',
    'تنزيل بياناتك:': 'Download your data:',
    'زر «تنزيل بياناتي» في صفحة حسابك يعطيك نسخة كاملة من كل ما نحفظه عنك.': 'the “Download my data” button on your account page gives you a full copy of everything we hold about you.',
    'حذف حسابك:': 'Delete your account:',
    'زر «حذف حسابي» في صفحة حسابك يحذف حسابك وبياناتك نهائياً. ويمكنك أيضاً طلب الحذف من فريق المشروع.': 'the “Delete my account” button on your account page removes your account and data for good. You can also ask the project team to delete it.',
    'سحب الموافقة:': 'Withdraw consent:',
    'بحذف حسابك.': 'by deleting your account.',
    'ملفات تعريف الارتباط (Cookies)': 'Cookies',
    'نستخدم ملف ارتباط واحداً ضرورياً لإبقائك مسجّلاً للدخول، ونحفظ اختيار اللغة في متصفحك. لا نستخدم ملفات ارتباط إعلانية.': 'We use one essential cookie to keep you logged in, and we save your language choice in your browser. We do not use advertising cookies.',
    'التغييرات على هذه السياسة': 'Changes to this policy',
    'إذا غيّرنا هذه السياسة تغييراً مهماً سنوضّح ذلك في الموقع. اطّلع أيضاً على': 'If we make an important change to this policy we will say so on the site. See also the',
    'باستخدامك موقع مرتكز بابل وإنشاء حساب فيه، فإنك توافق على هذه الشروط.': 'By using the Murtakaz Babil site and creating an account, you agree to these terms.',
    'الحساب': 'Your account',
    'حساب واحد لكل شخص، ببيانات صحيحة وحقيقية.': 'One account per person, with true and accurate details.',
    'أنت مسؤول عن سرّية كلمة المرور. لا تشاركها مع أحد، وغيّرها فوراً إذا شككت أن أحداً عرفها.': 'You are responsible for keeping your password secret. Do not share it, and change it straight away if you think someone knows it.',
    'يجب أن يكون عمرك ضمن الحدّ الأدنى المذكور في صفحة التسجيل.': 'You must meet the minimum age shown on the registration page.',
    'الاستخدام المقبول': 'Acceptable use',
    'لا تُدخل بيانات شخص آخر دون إذنه.': 'Do not enter another person’s details without their permission.',
    'لا تحاول الوصول إلى حسابات الآخرين أو تعطيل الموقع أو الالتفاف على وسائل الحماية.': 'Do not try to access other people’s accounts, disrupt the site, or get around its security.',
    'لا تنشر محتوى مسيئاً أو مخالفاً للقانون في أي حقل.': 'Do not enter offensive or unlawful content in any field.',
    'الاستبيان والاختبار': 'The form and the test',
    'استبيان المهارات والاختبار القصير يساعداننا على فهم احتياجاتك واقتراح الدورات المناسبة. النتيجة تقديرية للتوجيه فقط، وليست شهادة رسمية، ولا تُستخدم وحدها لاتخاذ قرار بشأنك.': 'The skills form and short test help us understand your needs and suggest suitable courses. The result is an estimate for guidance only, not an official certificate, and is never used on its own to make a decision about you.',
    'الخدمة': 'The service',
    'نعمل على أن يبقى الموقع متاحاً وآمناً، لكن قد يتوقف مؤقتاً للصيانة. قد نعلّق أو نحذف حساباً يخالف هذه الشروط.': 'We work to keep the site available and secure, but it may pause for maintenance. We may suspend or delete an account that breaks these terms.',
    'بياناتك': 'Your data',
    'طريقة جمع بياناتك وحمايتها وحقوقك في تنزيلها وحذفها موضّحة في': 'How we collect and protect your data, and your rights to download and delete it, are explained in the',
    'التعديلات': 'Changes',
    'قد نحدّث هذه الشروط، وسننشر النسخة الجديدة في هذه الصفحة.': 'We may update these terms and will publish the new version on this page.',

    // profile: skills summary, data, delete
    'استبيان المهارات والجاهزية': 'Skills & readiness form',
    'أخبرنا عن مهاراتك وخبرتك وأهدافك المهنية، وأجب عن اختبار قصير (6 أسئلة) لنعرف مدى جاهزيتك لسوق العمل.': 'Tell us about your skills, experience and career goals, and take a short test (6 questions) so we can see how ready you are for the job market.',
    'ابدأ الاستبيان': 'Start the form',
    'تعديل الاستبيان': 'Edit the form',
    'بياناتك وخصوصيتك': 'Your data and privacy',
    'يمكنك تنزيل نسخة كاملة من كل ما نحفظه عنك.': 'You can download a full copy of everything we hold about you.',
    'تنزيل بياناتي': 'Download my data',
    'حذف حسابي': 'Delete my account',
    'سيُحذف حسابك وكل بياناتك نهائياً ولا يمكن استرجاعها.': 'Your account and all your data will be deleted for good and cannot be recovered.',
    'اكتب كلمة المرور للتأكيد': 'Enter your password to confirm',
    'أفهم أن الحذف نهائي': 'I understand this is permanent',
    'حذف حسابي نهائياً': 'Delete my account for good',
    'ضع علامة على «أفهم أن الحذف نهائي» للمتابعة': 'Tick “I understand this is permanent” to continue',
    'اكتب كلمة المرور': 'Enter your password',
    'كلمة المرور غير صحيحة': 'Wrong password',
    'حسابات الفريق تُحذف من لوحة التحكم بواسطة مدير آخر': 'Staff accounts are deleted from the dashboard by another admin',
    'أكمل استبيان المهارات': 'Fill in the skills form',

    // skills form
    'استبيان المهارات — مرتكز بابل': 'Skills form — Murtakaz Babil',
    'مهاراتك، خبرتك، أهدافك، واختبار قصير': 'Your skills, experience, goals, and a short test',
    'يستغرق نحو 5 دقائق. يمكنك تعديله لاحقاً من صفحة حسابك.': 'Takes about 5 minutes. You can edit it later from your account page.',
    '1. مهاراتك': '1. Your skills',
    'اختر كل ما تجيده.': 'Pick everything you are good at.',
    'مهارات أخرى (اختياري)': 'Other skills (optional)',
    '2. خبرتك': '2. Your experience',
    'مدة خبرتك في العمل': 'How long have you worked?',
    'صف خبرتك أو تدريبك باختصار (اختياري)': 'Briefly describe your experience or training (optional)',
    '3. أهدافك المهنية': '3. Your career goals',
    'الوظيفة أو العمل الذي تطمح إليه': 'The job or work you are aiming for',
    'نوع العمل المفضّل': 'Preferred type of work',
    'ما الذي تحتاجه لتحقيق هدفك؟ (اختياري)': 'What do you need to reach your goal? (optional)',
    '4. كم تشعر أنك جاهز لسوق العمل؟': '4. How ready do you feel for the job market?',
    'غير جاهز': 'Not ready',
    'جاهز تماماً': 'Fully ready',
    '5. اختبار قصير': '5. Short test',
    'ستة أسئلة عن مهارات العمل الأساسية. اختر الإجابة الأنسب.': 'Six questions on basic work skills. Pick the best answer.',
    'حفظ وإظهار النتيجة': 'Save and show my result',
    'تم حفظ الاستبيان': 'Form saved',
    '— اختر —': '— choose —',
    'اختر مهارة واحدة على الأقل أو اكتب مهاراتك': 'Pick at least one skill or write your skills',
    'مهارة غير موجودة في القائمة': 'Skill not in the list',
    'اختر مدة الخبرة': 'Choose how long you have worked',
    'اكتب الوظيفة أو العمل الذي تطمح إليه': 'Write the job or work you are aiming for',
    'اختر نوع العمل': 'Choose the type of work',
    'اختر تقييماً من 1 إلى 5': 'Choose a rating from 1 to 5',
    'أجب عن جميع أسئلة الاختبار': 'Answer all the test questions',
    'النص يحتوي على رموز غير مسموحة': 'The text contains characters that are not allowed',
    'جاهز لسوق العمل': 'Ready for the job market',
    'قريب من الجاهزية': 'Nearly ready',
    'يحتاج إلى تأهيل': 'Needs training',
    'استخدام الحاسوب (Word / Excel)': 'Computer use (Word / Excel)',
    'تصميم الجرافيك': 'Graphic design',
    'التسويق الرقمي ومواقع التواصل': 'Digital marketing & social media',
    'تحليل البيانات': 'Data analysis',
    'كتابة المحتوى': 'Content writing',
    'خدمة العملاء والمبيعات': 'Customer service & sales',
    'التواصل والعرض': 'Communication & presenting',
    'العمل ضمن فريق': 'Teamwork',
    'إدارة الوقت': 'Time management',
    'لا توجد خبرة': 'No experience',
    'أقل من سنة': 'Less than a year',
    '1–2 سنة': '1–2 years',
    '3–5 سنوات': '3–5 years',
    'أكثر من 5 سنوات': 'More than 5 years',
    'دوام كامل': 'Full-time',
    'دوام جزئي': 'Part-time',
    'عمل حر': 'Freelance',
    'مشروع خاص': 'Own business',
    'تدريب': 'Internship',
    'وصلك بريد إلكتروني من مدير العمل يطلب معلومة. ما أفضل تصرّف؟': 'Your manager emails you asking for some information. What is the best thing to do?',
    'أردّ خلال يوم العمل بأسلوب رسمي وواضح': 'Reply within the working day, clearly and politely',
    'أردّ بعد أسبوع عندما أتفرّغ': 'Reply in a week when I have time',
    'أردّ بلغة عامية ورموز تعبيرية': 'Reply in slang with emojis',
    'لا أردّ وأنتظر أن يسألني مرة أخرى': 'Don’t reply and wait to be asked again',
    'في برنامج Excel، أي دالة تجمع قيم مجموعة من الخلايا؟': 'In Excel, which function adds up a range of cells?',
    'لديك مهمتان بالموعد النهائي نفسه ولن تستطيع إنهاءهما معاً. ماذا تفعل؟': 'You have two tasks with the same deadline and can’t finish both. What do you do?',
    'أنجز الأسهل وأترك الأخرى دون إخبار أحد': 'Do the easier one and drop the other without telling anyone',
    'أسلّم المهمتين ناقصتين': 'Hand in both unfinished',
    'أخبر المسؤول مبكراً ونتفق على الأولوية': 'Tell my manager early and agree on the priority',
    'أطلب من زميل إنجازهما بدلاً عني': 'Ask a colleague to do them for me',
    'ما الهدف الأساسي من السيرة الذاتية (CV)؟': 'What is the main purpose of a CV?',
    'عرض مهاراتك وخبراتك باختصار لصاحب العمل': 'To show an employer your skills and experience briefly',
    'سرد قصة حياتك بالتفصيل': 'To tell your life story in detail',
    'ذكر كل الدورات مهما كانت قديمة أو غير مرتبطة': 'To list every course, however old or unrelated',
    'لا فائدة منها في العراق': 'It is useless in Iraq',
    'وصلتك رسالة فيها رابط تطلب كلمة مرور حسابك المصرفي. ماذا تفعل؟': 'You get a message with a link asking for your bank password. What do you do?',
    'أفتح الرابط وأدخل كلمة المرور بسرعة': 'Open the link and enter the password quickly',
    'أرسل كلمة المرور في رد على الرسالة': 'Send the password in a reply',
    'أشاركها مع أصدقائي ليتحقّقوا منها': 'Share it with friends so they can check',
    'لا أفتح الرابط ولا أشارك كلمة المرور، وأتواصل مع المصرف': 'Don’t open the link or share the password, and contact the bank',
    'في مقابلة عمل سُئلت عن نقطة ضعفك. ما أفضل إجابة؟': 'In a job interview you are asked about your weakness. What is the best answer?',
    'ليست لديّ نقاط ضعف': 'I have no weaknesses',
    'أذكر نقطة حقيقية وما أفعله لتحسينها': 'Name a real one and what I am doing to improve it',
    'أذكر عيوب مديري السابق': 'Talk about my previous manager’s faults',
    'أرفض الإجابة': 'Refuse to answer',

    // dashboard additions
    'الصفحات': 'Pages',
    'أكملوا استبيان المهارات': 'Filled in skills form',
    'متوسط الجاهزية': 'Average readiness',
    'مستوى الجاهزية': 'Readiness level',
    'أكثر المهارات انتشاراً': 'Most common skills',
    'صفحة جديدة': 'New page',
    'العنوان': 'Title',
    'الرابط': 'Link',
    'المحتوى': 'Content',
    'حروف إنجليزية صغيرة وأرقام وشرطة. ستظهر الصفحة على /p/الرابط': 'Lowercase English letters, numbers and hyphens. The page will be at /p/link',
    'سطر فارغ = فقرة جديدة · ## في بداية السطر = عنوان · - في بداية السطر = نقطة في قائمة · الروابط التي تبدأ بـ https:// تصبح قابلة للنقر': 'Blank line = new paragraph · ## at line start = heading · - at line start = list item · links starting with https:// become clickable',
    'إظهار رابط الصفحة في أسفل الموقع': 'Show a link to this page in the site footer',
    'حفظ الصفحة': 'Save page',
    'آخر تعديل': 'Last updated',
    'حذف': 'Delete',
    'لا توجد صفحات بعد': 'No pages yet',
    'تم حفظ الصفحة': 'Page saved',
    'العنوان مطلوب (حتى 120 حرفاً)': 'Title is required (up to 120 characters)',
    'الرابط: حروف إنجليزية صغيرة وأرقام وشرطة (-) فقط، مثل contact-us': 'Link: lowercase English letters, numbers and hyphens (-) only, e.g. contact-us',
    'المحتوى مطلوب (حتى 20,000 حرف)': 'Content is required (up to 20,000 characters)',
    'هذا الرابط مستخدم لصفحة أخرى': 'This link is already used by another page',
    'الصفحة غير موجودة': 'Page not found',
    'لم نجد هذه الصفحة. ربما حُذفت أو تغيّر رابطها.': 'We couldn’t find this page. It may have been deleted or its link changed.',
    'حذف المستخدم وبياناته نهائياً': 'Delete this user and their data for good',
    'لا يمكنك حذف حسابك من هنا': 'You can’t delete your own account here',
    'لم يملأ استبيان المهارات بعد': 'Has not filled in the skills form yet',
    'الجاهزية': 'Readiness',
    'نتيجة الاختبار': 'Test score',
    'المهارات': 'Skills',
    'الخبرة': 'Experience',
    'الهدف المهني': 'Career goal',
    'ما يحتاجه': 'What they need',
    'التقييم الذاتي': 'Self-rating',
    'استبيان المهارات': 'Skills form',
    'تنزيل بياناته': 'Downloaded their data',
    'حذف حسابه': 'Deleted their account',
    'حذف مستخدم': 'User deleted',
    'إنشاء صفحة': 'Page created',
    'تعديل صفحة': 'Page edited',
    'حذف صفحة': 'Page deleted',

    // security: two-step verification
    'رمز التحقق': 'Verification code',
    'افتح تطبيق المصادقة على هاتفك واكتب الرمز المكوّن من 6 أرقام.': 'Open the authenticator app on your phone and type the 6-digit code.',
    'رمز التحقق غير صحيح': 'Wrong verification code',
    'انتهت مهلة التحقق، سجّل الدخول من جديد': 'Verification timed out, please log in again',
    'الأمان': 'Security',
    'التحقق بخطوتين': 'Two-step verification',
    'عند التفعيل يطلب الموقع عند كل دخول رمزاً من 6 أرقام من تطبيق مصادقة على هاتفك (Google Authenticator أو Microsoft Authenticator)، فلا يكفي أن يعرف أحد كلمة مرورك.': 'When on, every login also asks for a 6-digit code from an authenticator app on your phone (Google Authenticator or Microsoft Authenticator), so knowing your password is not enough.',
    'تفعيل التحقق بخطوتين': 'Turn on two-step verification',
    'ثبّت تطبيق المصادقة على هاتفك وافتحه.': 'Install an authenticator app on your phone and open it.',
    'اختر «إضافة حساب» ثم «إدخال مفتاح الإعداد» واكتب المفتاح التالي (نوع الحساب: يعتمد على الوقت):': 'Choose “Add account”, then “Enter a setup key”, and type this key (type: time-based):',
    'أو افتح هذا الرابط على الهاتف نفسه:': 'Or open this link on the phone itself:',
    'اكتب الرمز الذي يظهر في التطبيق': 'Type the code the app shows',
    'تأكيد التفعيل': 'Confirm',
    'إيقاف التحقق بخطوتين': 'Turn off two-step verification',
    'الحالة: مفعّل ✓': 'Status: on ✓',
    'الحالة: غير مفعّل': 'Status: off',
    'تم التفعيل. سيُطلب الرمز عند كل دخول.': 'Turned on. The code will be asked at every login.',
    'تم إيقاف التحقق بخطوتين': 'Two-step verification turned off',
    'يجب تفعيل التحقق بخطوتين قبل فتح لوحة التحكم.': 'Turn on two-step verification before using the dashboard.',
    'يجب تفعيل التحقق بخطوتين من تبويب الأمان أولاً': 'Turn on two-step verification in the Security tab first',
    'إعادة ضبط التحقق بخطوتين (فقد هاتفه)': 'Reset two-step verification (lost phone)',
    'تم إيقاف التحقق بخطوتين لهذا الحساب': 'Two-step verification turned off for this account',
    'التحقق بخطوتين مفعّل مسبقاً': 'Two-step verification is already on',
    'ابدأ الإعداد أولاً': 'Start the setup first',
    'كلمة المرور سهلة التخمين، اختر كلمة أخرى': 'This password is too easy to guess, choose another',
    'التحقق بخطوتين غير جاهز بعد: يجب تشغيل ملف التحديث 0003 في قاعدة البيانات': 'Two-step verification is not ready: run database update 0003 first',
    'إيقاف دخول مؤقت': 'Login locked',
    'رمز تحقق خاطئ': 'Wrong 2FA code',
    'خروج موظف': 'Staff logout',
    'عرض بيانات مستخدم': 'User record viewed',
    'إعادة ضبط التحقق بخطوتين': '2FA reset',
    'رمز تصدير خاطئ': 'Wrong export token'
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
    [/^اكتمل (\d+)%$/, function (m) { return m[1] + '% complete'; }],
    [/^تاريخ الإصدار: (.+)$/, function (m) { return 'Issued: ' + m[1]; }],
    [/^(.+) \((\d+)\)$/, function (m) { var t = tr(m[1]); return t === m[1] ? undefined : t + ' (' + m[2] + ')'; }],
    [/^صفحة (\d+)$/, function (m) { return 'Page ' + m[1]; }],
    [/^تعديل: (.+)$/, function (m) { return 'Edit: ' + m[1]; }],
    [/^عرض: (.+)$/, function (m) { return 'View: ' + m[1]; }],
    [/^آخر تحديث للاستبيان: (.+)$/, function (m) { return 'Form last updated: ' + m[1]; }],
    [/^نتيجة الاختبار: (\d+) من (\d+)$/, function (m) { return 'Test score: ' + m[1] + ' of ' + m[2]; }],
    [/^(\d+)\. (.+)$/, function (m) { var t = tr(m[2]); return t === m[2] ? undefined : m[1] + '. ' + t; }],
    [/^(\d+) من (\d+)$/, function (m) { return m[1] + ' of ' + m[2]; }],
    [/^(\d+)% · (.+)$/, function (m) { return m[1] + '% · ' + tr(m[2]); }],
    [/^النص طويل جداً \(الحد (\d+) حرفاً\)$/, function (m) { return 'Text too long (max ' + m[1] + ' characters)'; }]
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

  // Night mode: applied before the page paints, remembered in localStorage.
  var THEME_KEY = 'mb_theme';
  var dark = false;
  try { dark = localStorage.getItem(THEME_KEY) === 'dark'; } catch (e) {}
  if (dark) root.classList.add('theme-dark');

  var MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  function addThemeToggle() {
    var bar = document.querySelector('.header-actions');
    if (!bar) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'theme-toggle';
    function paint() {
      var on = root.classList.contains('theme-dark');
      b.innerHTML = on ? SUN : MOON;
      var label = on ? 'الوضع النهاري' : 'الوضع الليلي';
      b.setAttribute('aria-label', lang === 'en' ? (on ? 'Day mode' : 'Night mode') : label);
      b.title = b.getAttribute('aria-label');
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    b.addEventListener('click', function () {
      var on = root.classList.toggle('theme-dark');
      try { localStorage.setItem(THEME_KEY, on ? 'dark' : 'light'); } catch (e) {}
      paint();
    });
    paint();
    bar.insertBefore(b, bar.firstChild);
  }

  document.addEventListener('DOMContentLoaded', function () {
    addThemeToggle();
    addToggle();                         // added before translating, so its label stays as written
    if (lang === 'en') translatePage();
    root.classList.remove('i18n-pending');
  });

  window.MB_LANG = lang;
  window.MB_T = function (s) { if (lang !== 'en') return s; var r = translate(s); return r === null ? s : r; };
})();
