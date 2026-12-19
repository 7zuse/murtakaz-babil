// Skills & readiness form: fixed lists, the short test, validation and the readiness score.
// The correct test answers stay on the server; the browser only gets questions and options.
import { HttpError } from './http.js';
import { FIELDS } from './validate.js';

export const SKILLS = [
  'استخدام الحاسوب (Word / Excel)', 'اللغة الإنجليزية', 'البرمجة', 'تصميم الجرافيك', 'التسويق الرقمي ومواقع التواصل',
  'المحاسبة', 'تحليل البيانات', 'كتابة المحتوى', 'خدمة العملاء والمبيعات', 'التواصل والعرض', 'العمل ضمن فريق', 'إدارة الوقت',
];
export const EXPERIENCE_YEARS = ['لا توجد خبرة', 'أقل من سنة', '1–2 سنة', '3–5 سنوات', 'أكثر من 5 سنوات'];
export const WORK_TYPES = ['دوام كامل', 'دوام جزئي', 'عمل حر', 'مشروع خاص', 'تدريب'];
const EXPERIENCE_POINTS = [0, 40, 70, 90, 100];

// Short work-readiness test. `answer` is the correct option id; never sent to the browser.
const TEST = [
  { id: 'q1', text: 'وصلك بريد إلكتروني من مدير العمل يطلب معلومة. ما أفضل تصرّف؟', answer: 'a', options: [
    ['a', 'أردّ خلال يوم العمل بأسلوب رسمي وواضح'], ['b', 'أردّ بعد أسبوع عندما أتفرّغ'],
    ['c', 'أردّ بلغة عامية ورموز تعبيرية'], ['d', 'لا أردّ وأنتظر أن يسألني مرة أخرى']] },
  { id: 'q2', text: 'في برنامج Excel، أي دالة تجمع قيم مجموعة من الخلايا؟', answer: 'b', options: [
    ['a', 'COUNT'], ['b', 'SUM'], ['c', 'IF'], ['d', 'VLOOKUP']] },
  { id: 'q3', text: 'لديك مهمتان بالموعد النهائي نفسه ولن تستطيع إنهاءهما معاً. ماذا تفعل؟', answer: 'c', options: [
    ['a', 'أنجز الأسهل وأترك الأخرى دون إخبار أحد'], ['b', 'أسلّم المهمتين ناقصتين'],
    ['c', 'أخبر المسؤول مبكراً ونتفق على الأولوية'], ['d', 'أطلب من زميل إنجازهما بدلاً عني']] },
  { id: 'q4', text: 'ما الهدف الأساسي من السيرة الذاتية (CV)؟', answer: 'a', options: [
    ['a', 'عرض مهاراتك وخبراتك باختصار لصاحب العمل'], ['b', 'سرد قصة حياتك بالتفصيل'],
    ['c', 'ذكر كل الدورات مهما كانت قديمة أو غير مرتبطة'], ['d', 'لا فائدة منها في العراق']] },
  { id: 'q5', text: 'وصلتك رسالة فيها رابط تطلب كلمة مرور حسابك المصرفي. ماذا تفعل؟', answer: 'd', options: [
    ['a', 'أفتح الرابط وأدخل كلمة المرور بسرعة'], ['b', 'أرسل كلمة المرور في رد على الرسالة'],
    ['c', 'أشاركها مع أصدقائي ليتحقّقوا منها'], ['d', 'لا أفتح الرابط ولا أشارك كلمة المرور، وأتواصل مع المصرف']] },
  { id: 'q6', text: 'في مقابلة عمل سُئلت عن نقطة ضعفك. ما أفضل إجابة؟', answer: 'b', options: [
    ['a', 'ليست لديّ نقاط ضعف'], ['b', 'أذكر نقطة حقيقية وما أفعله لتحسينها'],
    ['c', 'أذكر عيوب مديري السابق'], ['d', 'أرفض الإجابة']] },
];

export function publicTest() {
  return TEST.map((q) => ({ id: q.id, text: q.text, options: q.options.map(([id, text]) => ({ id, text })) }));
}

export const READINESS_LEVELS = ['جاهز لسوق العمل', 'قريب من الجاهزية', 'يحتاج إلى تأهيل'];

export function readinessLevel(score) {
  if (score >= 70) return READINESS_LEVELS[0];
  if (score >= 45) return READINESS_LEVELS[1];
  return READINESS_LEVELS[2];
}

function text(body, key, max, errors, { required = false, label } = {}) {
  const v = String(body[key] ?? '').trim().replace(/\s+/g, ' ');
  if (required && v.length < 2) { errors[key] = label; return null; }
  if (v.length > max) { errors[key] = `النص طويل جداً (الحد ${max} حرفاً)`; return null; }
  if (/[<>]/.test(v)) { errors[key] = 'النص يحتوي على رموز غير مسموحة'; return null; }
  return v || null;
}

// Validates the whole form and scores the test. Returns the row to store.
export function validateAssessment(body) {
  const errors = {};
  const out = {};

  const skills = Array.isArray(body.skills) ? [...new Set(body.skills)] : [];
  if (!skills.length && !String(body.otherSkills ?? '').trim()) errors.skills = 'اختر مهارة واحدة على الأقل أو اكتب مهاراتك';
  else if (skills.some((s) => !SKILLS.includes(s))) errors.skills = 'مهارة غير موجودة في القائمة';
  else out.skills = JSON.stringify(skills);
  out.other_skills = text(body, 'otherSkills', 300, errors);

  const expIndex = EXPERIENCE_YEARS.indexOf(body.experienceYears);
  if (expIndex === -1) errors.experienceYears = 'اختر مدة الخبرة';
  else out.experience_years = body.experienceYears;
  out.experience = text(body, 'experience', 1000, errors);

  out.goal_job = text(body, 'goalJob', 120, errors, { required: true, label: 'اكتب الوظيفة أو العمل الذي تطمح إليه' });
  if (!FIELDS.includes(body.goalField)) errors.goalField = 'اختر مجالاً من القائمة';
  else out.goal_field = body.goalField;
  if (!WORK_TYPES.includes(body.workType)) errors.workType = 'اختر نوع العمل';
  else out.work_type = body.workType;
  out.goal_text = text(body, 'goalText', 1000, errors);

  const rating = Number(body.selfRating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors.selfRating = 'اختر تقييماً من 1 إلى 5';
  else out.self_rating = rating;

  const answers = body.answers && typeof body.answers === 'object' && !Array.isArray(body.answers) ? body.answers : {};
  const clean = {};
  let score = 0;
  for (const q of TEST) {
    const a = answers[q.id];
    if (!q.options.some(([id]) => id === a)) { errors.test = 'أجب عن جميع أسئلة الاختبار'; continue; }
    clean[q.id] = a;
    if (a === q.answer) score++;
  }

  if (Object.keys(errors).length) throw new HttpError('يرجى تصحيح الحقول المؤشّرة', 422, { fields: errors });

  out.test_answers = JSON.stringify(clean);
  out.test_score = score;
  out.test_total = TEST.length;
  // readiness: half from the test, a quarter from experience, a quarter from how ready they feel
  out.readiness = Math.round(score / TEST.length * 50 + EXPERIENCE_POINTS[expIndex] / 4 + (rating - 1) / 4 * 25);
  out.readiness_level = readinessLevel(out.readiness);
  return out;
}

export function publicAssessment(row) {
  if (!row) return null;
  return {
    skills: JSON.parse(row.skills || '[]'),
    otherSkills: row.other_skills,
    experienceYears: row.experience_years,
    experience: row.experience,
    goalJob: row.goal_job,
    goalField: row.goal_field,
    workType: row.work_type,
    goalText: row.goal_text,
    selfRating: row.self_rating,
    answers: JSON.parse(row.test_answers || '{}'),
    testScore: row.test_score,
    testTotal: row.test_total,
    readiness: row.readiness,
    readinessLevel: row.readiness_level,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
