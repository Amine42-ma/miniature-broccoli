// يبني مجلد www/ من الملفات الموجودة في المستوى الأول (بدون مجلدات في المستودع).
// يعمل تلقائياً قبل `npm run check` في GitHub Actions، فلا يحتاج ملف build-apk.yml لأي تعديل.
const fs = require('fs');
const path = require('path');
const root = __dirname;
const map = {
  'index.html': 'www/index.html',
  'app.js': 'www/js/app.js',
  'style.css': 'www/css/style.css',
  'knowledge.json': 'www/knowledge.json',
  'supabase-schema.sql': 'www/supabase-schema.sql'
};
for (const [src, dst] of Object.entries(map)) {
  const from = path.join(root, src);
  const to = path.join(root, dst);
  if (!fs.existsSync(from)) continue;
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  console.log('www <-', src, '=>', dst);
}
const need = ['www/index.html', 'www/js/app.js', 'www/css/style.css'];
const missing = need.filter(f => !fs.existsSync(path.join(root, f)));
if (missing.length) {
  console.error('ملفات ناقصة، ارفع هذه الملفات إلى جذر المستودع: ' + missing.join(', '));
  process.exit(1);
}
