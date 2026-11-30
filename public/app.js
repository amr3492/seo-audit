import { groupIssues, moduleScores, toMarkdown, WP_PLUGINS } from '/audit.mjs';

const T = {
 ar: { dir: 'rtl', title: 'فحص السيو لأي موقع', sub: 'حط لينك الموقع، وخد تقرير بدرجات لكل موديول ومشاكل مرتبة بالخطورة، وكل مشكلة معاها الحل جاهز للنسخ ومكانه.', ph: 'example.com', go: 'افحص', busy: 'جاري الفحص... ممكن ياخد حوالي دقيقة', health: 'صحة الموقع', pages: 'صفحات', critical: 'حرجة', warning: 'تحذيرات', info: 'ملاحظات', mods: 'درجات الموديولات', top: 'أهم المشاكل للإصلاح الأول', crawled: 'الصفحات التي تم فحصها', copyFix: 'انسخ الحل', copied: 'تم النسخ', where: 'مكانه', affects: 'يؤثر على', whole: 'الموقع كله', pdf: 'تنزيل التقرير PDF', md: 'تنزيل Markdown', html: 'تنزيل HTML', lang: 'English', issues: 'مشكلة', limits: 'ما لا تقيسه الأداة', limitsTxt: 'الباك لينكس، حجم البحث عن الكلمات، وتتبع الترتيب (بيانات مدفوعة من Ahrefs وSemrush). الصفحات المبنية بالجافاسكربت فقط قد تظهر فارغة. الفحص حتى 8 صفحات في المرة.', paidT: 'النسخة المدفوعة: اربط موقع العميل وطبّق الإصلاحات', paidTxt: 'تدعم حاليًا مواقع ووردبريس. الأداة تعرض لك قبل وبعد كل تغيير، وتطبق اللي توافق عليه بس، وفيه زر تراجع. كلمة المرور بتتبعت للتطبيق لحظيًا ومش بتتخزن.', code: 'كود الاشتراك', site: 'رابط موقع ووردبريس', user: 'اسم المستخدم', appPw: 'Application Password', conn: 'اتصال', plan: 'اعرض التغييرات المتاحة', apply: 'طبّق المحدد', undo: 'تراجع عن آخر تطبيق', matrix: 'إيه اللي بيتطبق تلقائي وإيه يدوي', auto: 'تلقائي', manual: 'يدوي', tagline: 'نص جديد لوصف الموقع (اختياري)', none: 'مفيش تغييرات تلقائية متاحة حاليًا', locked: 'مقفول: محتاج كود الاشتراك', mkt: 'الموديول', sev: { high: 'حرج', medium: 'تحذير', low: 'ملاحظة' } },
 en: { dir: 'ltr', title: 'SEO audit for any website', sub: 'Paste a site address. Get a score per module and issues ranked by severity, each with a copy-paste fix and where it goes.', ph: 'example.com', go: 'Analyze', busy: 'Analyzing... this can take about a minute', health: 'Site health', pages: 'pages', critical: 'critical', warning: 'warnings', info: 'info', mods: 'Module scores', top: 'Top issues to fix first', crawled: 'Pages crawled', copyFix: 'Copy fix', copied: 'Copied', where: 'Where it goes', affects: 'Affects', whole: 'whole site', pdf: 'Download PDF report', md: 'Download Markdown', html: 'Download HTML', lang: 'العربية', issues: 'issues', limits: 'What this tool does not measure', limitsTxt: 'Backlinks, keyword volumes and rank tracking (paid data from Ahrefs and Semrush). JavaScript-only pages may look empty. Up to 8 pages per run.', paidT: 'Paid plan: connect a client site and apply fixes', paidTxt: 'WordPress sites for now. You see before and after for every change, only approved items are applied, and there is an undo. The password is sent for this request only and is never stored.', code: 'Plan code', site: 'WordPress site address', user: 'Username', appPw: 'Application Password', conn: 'Connect', plan: 'Show available changes', apply: 'Apply selected', undo: 'Undo last apply', matrix: 'What applies automatically and what stays manual', auto: 'Auto', manual: 'Manual', tagline: 'New site tagline (optional)', none: 'No automatic changes available right now', locked: 'Locked: plan code required', mkt: 'Module', sev: { high: 'Critical', medium: 'Warning', low: 'Info' } },
};
const MOD_AR = { 'Site health': 'صحة الموقع', Crawlability: 'الزحف والأرشفة', 'Meta tags': 'الوسوم الوصفية', Headings: 'العناوين', Content: 'المحتوى', Images: 'الصور', Links: 'الروابط', Performance: 'السرعة', Security: 'الأمان', Accessibility: 'سهولة الوصول', 'Structured data': 'البيانات المنظمة', Social: 'السوشيال', 'AI visibility': 'ظهور الذكاء الاصطناعي', 'Local SEO': 'السيو المحلي' };
// [pattern on English title, Arabic title, Arabic reason]
const AR = [
 [/^Missing title/, 'عنوان الصفحة (title) غير موجود', 'العنوان هو أهم نص يظهر في نتائج جوجل وعامل ترتيب رئيسي.'],
 [/^Title is short/, 'عنوان الصفحة قصير', 'استخدم 50 إلى 60 حرف مع الكلمة المفتاحية في البداية.'],
 [/^Title is long/, 'عنوان الصفحة طويل', 'جوجل يقص العنوان بعد حوالي 60 حرف.'],
 [/^Missing meta description/, 'وصف الميتا (meta description) غير موجود', 'من غيره جوجل يختار نص عشوائي وده بيقلل النقرات.'],
 [/^Meta description is short/, 'وصف الميتا قصير', 'استخدم 140 إلى 155 حرف.'],
 [/^Meta description is long/, 'وصف الميتا طويل', 'هيتقص بعد حوالي 160 حرف.'],
 [/^No H1/, 'مفيش عنوان H1', 'كل صفحة محتاجة H1 واحد يوضح الموضوع.'],
 [/H1 headings/, 'أكتر من H1 في الصفحة', 'استخدم H1 واحد وحوّل الباقي لـ H2.'],
 [/Heading levels skip/, 'مستويات العناوين متخطية', 'رتّب العناوين H2 تحت H1 ثم H3 بدون تخطي.'],
 [/^No canonical/, 'مفيش رابط canonical', 'يمنع مشاكل المحتوى المكرر.'],
 [/viewport/, 'وسم viewport غير موجود', 'جوجل يرتب حسب نسخة الموبايل، والصفحة من غيره غير متوافقة.'],
 [/lang attribute/, 'خاصية lang غير موجودة', 'تعرّف محركات البحث بلغة الصفحة.'],
 [/noindex/, 'الصفحة مضبوطة noindex', 'جوجل لن يعرضها في النتائج.'],
 [/Open Graph/, 'وسوم Open Graph ناقصة', 'تتحكم في شكل المشاركة على فيسبوك وواتساب ولينكدإن.'],
 [/Twitter/, 'وسم بطاقة تويتر/X غير موجود', 'يعطي معاينة بصورة كبيرة.'],
 [/JSON-LD structured data/, 'مفيش بيانات منظمة JSON-LD', 'تفتح نتائج غنية في جوجل.'],
 [/invalid JSON/, 'بلوك JSON-LD فيه خطأ', 'جوجل يتجاهل البيانات المكسورة.'],
 [/favicon/, 'الأيقونة (favicon) غير معرّفة', 'تظهر في نتائج البحث على الموبايل.'],
 [/alt text/, 'صور بدون نص بديل (alt)', 'النص البديل يساعد بحث الصور وسهولة الوصول.'],
 [/width and height/, 'معظم الصور بدون عرض وارتفاع', 'يسبب قفزة في التصميم (CLS).'],
 [/Thin content/, 'محتوى قليل', 'الصفحات أقل من 300 كلمة نادرًا ما تتصدر.'],
 [/links have no text/, 'روابط بدون نص', 'نص الرابط يوضح لجوجل محتوى الصفحة المستهدفة.'],
 [/generic text/, 'روابط بنص عام مثل "اقرأ المزيد"', 'النص الوصفي يحسن الترتيب.'],
 [/Mixed content/, 'محتوى مختلط http داخل صفحة https', 'المتصفح قد يحجبه ويعرض تحذير.'],
 [/Outdated HTML/, 'وسوم HTML قديمة', 'استخدم CSS بدلها.'],
 [/Large HTML/, 'ملف HTML كبير', 'يبطّئ العرض الأول على الموبايل.'],
 [/render-blocking/, 'سكربتات تعطل ظهور الصفحة', 'تؤخر أول عرض للصفحة.'],
 [/lazy-loaded/, 'صور بدون تحميل كسول', 'التحميل الكسول يوفر بيانات ويسرّع الصفحة.'],
 [/separate CSS/, 'ملفات CSS كثيرة', 'كل ملف طلب إضافي. ادمجها.'],
 [/form fields have no label/, 'حقول نموذج بدون label', 'قارئات الشاشة لا تستطيع قراءتها.'],
 [/buttons have no accessible name/, 'أزرار بدون اسم', 'الأزرار بأيقونة فقط تحتاج نص.'],
 [/main> landmark/, 'مفيش وسم <main>', 'يساعد المستخدمين على القفز للمحتوى.'],
 [/iframes without/, 'iframe بدون title', 'أعط كل iframe عنوانًا وصفيًا.'],
 [/tabindex/, 'استخدام tabindex موجب', 'يكسر ترتيب لوحة المفاتيح.'],
 [/No robots.txt/, 'ملف robots.txt غير موجود', 'يحدد للزواحف ما يتم تجاهله وأين الـ sitemap.'],
 [/blocks the whole site/, 'robots.txt يمنع الموقع كله', 'سطر Disallow: / يوقف الأرشفة تمامًا.'],
 [/does not point to a sitemap/, 'robots.txt لا يشير إلى sitemap', 'ذكر الـ sitemap يساعد الزواحف.'],
 [/No sitemap/, 'ملف sitemap.xml غير موجود', 'يعرّف جوجل بصفحاتك. ارفعه في Search Console.'],
 [/http, not https/, 'الموقع على http وليس https', 'HTTPS عامل ترتيب والمتصفحات تعرض "غير آمن".'],
 [/AI crawlers/, 'robots.txt يمنع زواحف الذكاء الاصطناعي', 'الزواحف المحجوبة لا تستطيع ذكر موقعك في إجابات الذكاء الاصطناعي.'],
 [/llms.txt/, 'ملف llms.txt غير موجود', 'يوجّه أدوات الذكاء الاصطناعي لأهم صفحاتك. إضافة رخيصة.'],
 [/share the same/, 'صفحات تشارك نفس العنوان/الوصف', 'كل صفحة تحتاج عنوانًا ووصفًا خاصًا بها.'],
 [/speed score/, 'درجة سرعة الموبايل منخفضة', 'الصفحات البطيئة تخسر ترتيبًا وزوارًا.'],
];
const WHERE_AR = { 'Meta tags': 'داخل <head> في قالب الصفحة (أي منصة: HTML أو React Helmet أو Next.js أو Laravel أو Shopify theme.liquid)', Headings: 'في كود الصفحة أو محرر المحتوى', 'Site health': 'داخل <head> أو وسم <html> في قالب الصفحة', Crawlability: 'ملف في جذر الموقع: /robots.txt أو /sitemap.xml (ارفعه من الاستضافة أو FTP)', Images: 'على وسم <img> في الصفحة أو حقل alt في مكتبة الوسائط', Performance: 'وسوم <head>/script في القالب، وإعدادات السيرفر أو CDN', Security: 'إعدادات السيرفر/الاستضافة وروابط الموارد في القوالب', Accessibility: 'في كود الصفحة بجانب العنصر المعني', 'Structured data': 'قبل </head> أو </body> في القالب كوسم script', Social: 'داخل <head> في قالب الصفحة', 'AI visibility': 'ملف في جذر الموقع (robots.txt أو /llms.txt)', Links: 'على وسوم <a> المعنية', Content: 'نص الصفحة من لوحة التحكم أو الملفات', 'Local SEO': 'قالب الصفحة وملف نشاطك على جوجل' };
const trIssue = (g, L) => { if (L === 'en') return { title: g.title, why: g.why }; const m = AR.find(a => a[0].test(g.title)); return m ? { title: m[1], why: m[2] } : { title: g.title, why: g.why }; };

const $ = (s, r = document) => r.querySelector(s);
let L = localStorage.getItem('lang') || 'ar';
let report = null, plan = { paid: false, matrix: [] }, planCode = sessionStorage.getItem('code') || '', wpItems = [], backup = null, status = '';
const t = () => T[L];
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const modName = (m) => (L === 'ar' ? MOD_AR[m] || m : m);

async function post(url, data) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-plan-code': planCode }, body: JSON.stringify(data) });
  const j = await r.json(); if (!r.ok) throw new Error(j.message || j.error || 'error'); return j;
}
function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); URL.revokeObjectURL(a.href); }

function reportHtml() {
  const gs = groupIssues(report), ms = moduleScores(report), c = (s) => gs.filter(g => g.sev === s).length, x = t();
  const card = (g, k) => { const i = trIssue(g, L); return `<div class="issue ${g.sev}"><div><span class="tag ${g.sev === 'high' ? 'hi' : g.sev === 'medium' ? 'md' : 'lo'}">${x.sev[g.sev]}</span><b>${esc(i.title)}</b></div><div class="mut">${esc(i.why)}</div><div class="mut"><b>${x.where}:</b> ${esc(L === 'ar' ? (WHERE_AR[g.module] || g.where) : g.where)}</div><div class="mut">${x.affects}: ${g.pages.length ? esc(g.pages.slice(0, 4).join(' , ')) + (g.pages.length > 4 ? ' ...' : '') : x.whole}</div><pre>${esc(g.fix)}</pre><button class="noprint" data-copy="${k}">${x.copyFix}</button></div>`; };
  const byMod = ms.map(m => { const g = gs.filter(q => q.module === m.module); return g.length ? `<h2>${esc(modName(m.module))} (${g.length})</h2>${g.map(q => card(q, gs.indexOf(q))).join('')}` : ''; }).join('');
  return `<div class="card"><div class="mut" dir="ltr">${esc(report.site)} · ${report.when}${report.cms ? ' · ' + report.cms : ''}</div><div><span class="score">${report.score}</span>/100 ${x.health} · ${report.pages.length} ${x.pages}</div><div class="counts"><span class="hi">${c('high')} ${x.critical}</span><span class="md">${c('medium')} ${x.warning}</span><span class="lo">${c('low')} ${x.info}</span></div>${report.lighthouse ? `<div class="mut">Lighthouse (mobile): ${report.lighthouse.performance} / ${report.lighthouse.accessibility} / ${report.lighthouse.seo} / ${report.lighthouse.bestPractices}</div>` : ''}
  <div class="row noprint" style="margin-top:10px"><button class="primary" id="pdf">${x.pdf}</button><button id="dmd">${x.md}</button><button id="dhtml">${x.html}</button></div></div>
  <h2>${x.mods}</h2><div class="mods">${ms.map(m => `<div class="mod ${m.score >= 90 ? 'a' : m.score >= 60 ? 'b' : 'c'}"><b>${m.score}</b>${esc(modName(m.module))}<div class="mut">${m.issues} ${x.issues}</div></div>`).join('')}</div>
  <h2>${x.top}</h2>${gs.slice(0, 5).map(g => card(g, gs.indexOf(g))).join('')}
  <h2>${x.crawled}</h2><div class="card">${report.pages.map(p => `<div class="pg"><a href="${esc(p.url)}" target="_blank" rel="noreferrer"><bdi>${esc(p.url)}</bdi></a><div class="mut">${esc(p.title || '-')} · ${p.words} · ${p.issues.length}</div></div>`).join('')}</div>
  ${byMod}<div class="card"><b>${x.limits}</b><div class="mut">${x.limitsTxt}</div></div>`;
}

function paidHtml() {
  const x = t();
  const rows = plan.matrix.map(m => `<tr><td>${esc(m.fix)}</td><td class="${m.mode}">${m.mode === 'auto' ? x.auto : x.manual}</td><td class="mut">${esc(m.why)}</td></tr>`).join('');
  const items = wpItems.map((it, i) => `<tr><td><input type="checkbox" data-i="${i}" checked style="width:auto"></td><td>${esc(it.label)}<div class="mut" dir="ltr">${esc(it.target || '')}</div></td><td dir="ltr">${esc(it.before) || '-'}</td><td dir="ltr"><input data-edit="${i}" value="${esc(it.after)}"></td></tr>`).join('');
  return `<div class="card paid noprint"><b>${x.paidT}</b><p class="mut">${x.paidTxt}</p>
  <div class="row"><input id="code" placeholder="${x.code}" value="${esc(planCode)}" type="password"><button id="setcode">OK</button></div><div class="mut">${plan.paid ? '' : x.locked}</div>
  <div class="row" style="margin-top:8px"><input id="wpsite" placeholder="${x.site}"><input id="wpuser" placeholder="${x.user}"><input id="wppw" type="password" placeholder="${x.appPw}"></div>
  <div class="row" style="margin-top:8px"><input id="wptag" placeholder="${x.tagline}"><button id="wpplan" ${plan.paid ? '' : 'disabled'}>${x.plan}</button></div>
  <div class="mut" id="wpstatus">${esc(status)}</div>
  ${wpItems.length ? `<table class="tbl"><tr><th></th><th>${x.mkt}</th><th>Before</th><th>After</th></tr>${items}</table><div class="row"><button class="primary" id="wpapply">${x.apply}</button>${backup ? `<button id="wpundo">${x.undo}</button>` : ''}</div>` : ''}
  <h2 style="font-size:16px">${x.matrix}</h2><table class="tbl">${rows}</table></div>`;
}

function render() {
  const x = t(); document.documentElement.lang = L; document.documentElement.dir = x.dir;
  $('#app').innerHTML = `<div class="wrap"><header class="noprint"><h1>${x.title}</h1><button id="lang">${x.lang}</button></header><p class="mut noprint">${x.sub}</p>
  <div class="card noprint"><div class="row"><input id="url" placeholder="${x.ph}" value="${esc(window.__url || '')}"><button class="primary" id="go">${x.go}</button></div><div id="msg" class="mut"></div></div>
  <div id="out">${report ? reportHtml() : ''}</div>${paidHtml()}</div>`;
  $('#lang').onclick = () => { L = L === 'ar' ? 'en' : 'ar'; localStorage.setItem('lang', L); render(); };
  const run = async () => {
    window.__url = $('#url').value; $('#go').disabled = true; $('#msg').textContent = x.busy; $('#msg').className = 'mut';
    try { report = await post('/api/audit', { url: window.__url }); render(); } catch (e) { $('#msg').textContent = e.message; $('#msg').className = 'err'; $('#go').disabled = false; }
  };
  $('#go').onclick = run; $('#url').onkeydown = (e) => { if (e.key === 'Enter') run(); };
  if (report) {
    const gs = groupIssues(report);
    document.querySelectorAll('[data-copy]').forEach(b => b.onclick = async () => { await navigator.clipboard.writeText(gs[Number(b.dataset.copy)].fix); const o = b.textContent; b.textContent = x.copied; setTimeout(() => b.textContent = o, 1200); });
    $('#pdf').onclick = () => { document.title = 'SEO-' + new URL(report.site).hostname; window.print(); };
    $('#dmd').onclick = () => download('seo-report-' + new URL(report.site).hostname + '.md', toMarkdown(report), 'text/markdown');
    $('#dhtml').onclick = () => download('seo-report-' + new URL(report.site).hostname + '.html', `<!doctype html><html lang="${L}" dir="${x.dir}"><meta charset="utf-8"><title>SEO</title><style>${document.querySelector('link[rel=stylesheet]') ? '' : ''}body{font-family:system-ui,Arial;max-width:900px;margin:20px auto}pre{background:#f1f3f7;padding:8px;direction:ltr;white-space:pre-wrap}</style><body>${$('#out').innerHTML.replace(/<button[^>]*>.*?<\/button>/g, '')}</body></html>`, 'text/html');
  }
  $('#setcode').onclick = async () => { planCode = $('#code').value; sessionStorage.setItem('code', planCode); await loadPlan(); render(); };
  const cred = () => ({ site: $('#wpsite').value, user: $('#wpuser').value, appPassword: $('#wppw').value });
  $('#wpplan').onclick = async () => { try { status = '...'; $('#wpstatus').textContent = status; const c = await post('/api/wp/connect', cred()); const p = await post('/api/wp/plan', { ...cred(), tagline: $('#wptag').value }); wpItems = p.items; status = `${c.user}${c.canEditMedia ? '' : ' (no upload permission)'} · ${wpItems.length ? wpItems.length : x.none}`; window.__cred = cred(); render(); } catch (e) { $('#wpstatus').textContent = e.message; $('#wpstatus').className = 'err'; } };
  if ($('#wpapply')) $('#wpapply').onclick = async () => {
    const chosen = [...document.querySelectorAll('[data-i]')].filter(c => c.checked).map(c => { const it = { ...wpItems[Number(c.dataset.i)] }; it.after = $(`[data-edit="${c.dataset.i}"]`).value; return it; });
    try { const r = await post('/api/wp/apply', { ...cred(), items: chosen }); backup = r.backup; status = `OK ${r.done.length} / ✗ ${r.failed.length}`; wpItems = wpItems.filter(i => !r.done.includes(i.id)); render(); } catch (e) { $('#wpstatus').textContent = e.message; $('#wpstatus').className = 'err'; }
  };
  if ($('#wpundo')) $('#wpundo').onclick = async () => { try { const r = await post('/api/wp/undo', { ...cred(), backup }); status = `↺ ${r.restored.length}`; backup = null; render(); } catch (e) { $('#wpstatus').textContent = e.message; } };
}
async function loadPlan() { try { plan = await (await fetch('/api/plan', { headers: { 'x-plan-code': planCode } })).json(); } catch { /* keep */ } }
await loadPlan(); render();
