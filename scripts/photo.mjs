// npm run photo -- <id σκύλου> <φωτογραφία> [κι άλλες...]
// Γράφει data/photos/<id>-<n>.webp και τυπώνει τις διαδρομές.
// Το sharp δεν αντιγράφει EXIF, άρα χάνεται και η τοποθεσία της λήψης.
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const [id, ...files] = process.argv.slice(2);
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id ?? '') || !files.length) {
  console.error('Χρήση: npm run photo -- <id σκύλου> <φωτογραφία> [κι άλλες...]');
  process.exit(1);
}

await mkdir('data/photos', { recursive: true });
const taken = (await readdir('data/photos'))
  .map((f) => f.match(new RegExp(`^${id}-(\\d+)\\.webp$`)))
  .filter(Boolean)
  .map((m) => Number(m[1]));
let n = Math.max(0, ...taken);

for (const file of files) {
  let out;
  try {
    out = await sharp(file)
      .rotate()
      .resize({ width: 1600, height: 2000, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 78 })
      .toBuffer();
  } catch (e) {
    console.error(`${file}: δεν διαβάζεται (${e.message}). Αν είναι HEIC από iPhone, χρειάζεται ως JPG.`);
    process.exit(1);
  }
  const name = `${id}-${++n}.webp`;
  await writeFile(`data/photos/${name}`, out);
  console.log(`./photos/${name}`);
}
