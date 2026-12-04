// ينسخ ملفات اللعبة من app/ إلى www/ ليأخذها Capacitor
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'app');
const dest = path.join(root, 'www');

if (!fs.existsSync(path.join(src, 'index.html'))) {
  console.error('app/index.html غير موجود - تأكد من رفع مجلد app كاملاً');
  process.exit(1);
}
fs.rmSync(dest, { recursive: true, force: true });
fs.cpSync(src, dest, { recursive: true });
console.log('تم تجهيز www/ بنجاح');
