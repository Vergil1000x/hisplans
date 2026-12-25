import fs from 'node:fs';
import path from 'node:path';

const publicDir = path.join(process.cwd(), 'public');
const exts = ['webp', 'avif', 'jpg', 'jpeg', 'png', 'gif', 'svg', 'bmp'];

let found = null;
for (const ext of exts) {
  const file = path.join(publicDir, `background_img.${ext}`);
  if (fs.existsSync(file)) {
    found = `./background_img.${ext}`;
    break;
  }
}

const outPath = path.join(publicDir, 'bg-config.json');
fs.writeFileSync(outPath, JSON.stringify({ url: found }), 'utf8');
console.log('[detect-bg] background image:', found ?? 'none (using white fallback)');
