// npm run photo -- <name> <photo> [more photos...]
// Writes data/photos/<name>-<n>.webp and prints the paths.
// sharp leaves out the EXIF data, which can include where the photo was taken.
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const [id, ...files] = process.argv.slice(2);
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id ?? '') || !files.length) {
  console.error('Usage: npm run photo -- <name> <photo> [more photos...]');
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
      .resize({
        width: 1600,
        height: 2000,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: 78 })
      .toBuffer();
  } catch (e) {
    console.error(
      `${file}: can't be read (${e.message}). If it is a HEIC photo from an iPhone, a JPG is needed.`,
    );
    process.exit(1);
  }
  const name = `${id}-${++n}.webp`;
  await writeFile(`data/photos/${name}`, out);
  console.log(`./photos/${name}`);
}
