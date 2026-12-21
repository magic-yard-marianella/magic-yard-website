// npm run photo -- <id> <photo> [more photos...]
// Writes data/photos/<id>-<n>.webp and prints the paths.
// sharp leaves out the EXIF data, which can include where the photo was taken.
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import bmp from 'bmp-js';
import decodeHeic from 'heic-decode';
import sharp from 'sharp';

const photosDir = fileURLToPath(new URL('../data/photos', import.meta.url));
const [id, ...files] = process.argv.slice(2);
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id ?? '') || !files.length) {
  console.error('Usage: npm run photo -- <id> <photo> [more photos...]');
  process.exit(1);
}

async function openPhoto(file) {
  const buffer = await readFile(file);

  if (buffer.subarray(0, 2).toString() === 'BM') {
    const { data, width, height } = bmp.decode(buffer);
    // BMP stores pixels in ABGR order. Convert them to RGB for Sharp.
    const rgb = Buffer.alloc(width * height * 3);
    for (
      let source = 0, target = 0;
      source < data.length;
      source += 4, target += 3
    ) {
      rgb[target] = data[source + 3];
      rgb[target + 1] = data[source + 2];
      rgb[target + 2] = data[source + 1];
    }
    return sharp(rgb, { raw: { width, height, channels: 3 } });
  }

  const image = sharp(buffer);
  const { format, compression } = await image.metadata();

  // Sharp's prebuilt binaries support AVIF but not HEVC-compressed iPhone photos.
  if (format === 'heif' && compression === 'hevc') {
    const { data, width, height } = await decodeHeic({ buffer });
    return sharp(data, { raw: { width, height, channels: 4 } });
  }

  return image;
}

// Process all inputs before writing so a failing file leaves no partial batch on disk.
const outputs = [];
for (const file of files) {
  try {
    const image = await openPhoto(file);
    const out = await image
      .rotate()
      .resize({
        width: 1600,
        height: 2000,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: 78 })
      .toBuffer();
    outputs.push(out);
  } catch (e) {
    console.error(`${file}: can't be read (${e.message}).`);
    process.exit(1);
  }
}

await mkdir(photosDir, { recursive: true });
const taken = (await readdir(photosDir))
  .map((f) => f.match(new RegExp(`^${id}-(\\d+)\\.webp$`)))
  .filter(Boolean)
  .map((m) => Number(m[1]));
let n = Math.max(0, ...taken);

for (const out of outputs) {
  const name = `${id}-${++n}.webp`;
  await writeFile(join(photosDir, name), out);
  console.log(`./photos/${name}`);
}
