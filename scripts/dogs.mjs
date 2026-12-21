// Manage data/dogs.jsonl through a validated CLI/API instead of hand-editing JSONL.
// Usage: npm run dog -- <list|get|add|edit|remove|validate> [options]
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import {
  mkdir,
  readFile,
  readdir,
  rename,
  unlink,
  writeFile,
} from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOG_STATUSES,
  extractYouTubeId,
  formatDogsJsonl,
  parseDogRecord,
  parseDogsJsonl,
  slugifyDogId,
} from '../src/data/dog-schema.ts';

const DEFAULT_DATA_DIR = fileURLToPath(new URL('../data', import.meta.url));
const VALID_STATUSES = new Set(DOG_STATUSES);

const UNSETTABLE_FIELDS = new Set([
  'age',
  'size',
  'breed',
  'description',
  'temperament',
  'health',
  'videos',
  'contact',
  'contact.note',
  'contact.phone',
  'contact.email',
  'adoptionUpdate',
  'adoptionUpdate.text',
  'adoptionUpdate.photos',
  'adoptionUpdate.videos',
  'en.age',
  'en.breed',
  'en.description',
  'en.temperament',
  'en.health',
  'en.contactNote',
  'en.adoptionUpdateText',
]);

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getDataDir(dataDir) {
  return resolve(dataDir ?? process.env.DOGS_DATA_DIR ?? DEFAULT_DATA_DIR);
}

function getJsonlPath(dataDir) {
  return join(getDataDir(dataDir), 'dogs.jsonl');
}

function validateDogPhotos(dogs, dataDir) {
  const missing = [];
  for (const dog of dogs) {
    const paths = [...dog.photos, ...(dog.adoptionUpdate?.photos ?? [])];
    for (const relPath of paths) {
      if (!existsSync(resolve(dataDir, relPath))) {
        missing.push(`${dog.id}: missing photo ${relPath}`);
      }
    }
  }
  if (missing.length > 0) {
    throw new Error(missing.join('\n'));
  }
}

export async function readDogs(dataDir) {
  const filePath = getJsonlPath(dataDir);
  if (!existsSync(filePath)) return [];
  const text = await readFile(filePath, 'utf8');
  return parseDogsJsonl(text);
}

async function writeDogs(dogs, dataDir) {
  const dir = getDataDir(dataDir);
  await mkdir(dir, { recursive: true });
  validateDogPhotos(dogs, dir);

  const filePath = getJsonlPath(dir);
  const tempPath = `${filePath}.${randomUUID()}.tmp`;
  try {
    await writeFile(tempPath, formatDogsJsonl(dogs), 'utf8');
    await rename(tempPath, filePath);
  } catch (error) {
    await unlink(tempPath).catch(() => {});
    throw error;
  }
}

export async function listDogs(filter = {}, dataDir) {
  if (filter.status !== undefined && !VALID_STATUSES.has(filter.status)) {
    throw new Error(
      `Invalid status "${filter.status}" (expected: ${DOG_STATUSES.join(', ')}).`,
    );
  }
  const dogs = await readDogs(dataDir);
  if (!filter.status) return dogs;
  return dogs.filter((dog) => dog.status === filter.status);
}

export async function getDog(id, dataDir) {
  const dogs = await readDogs(dataDir);
  const dog = dogs.find((item) => item.id === id);
  if (!dog) throw new Error(`Dog not found: "${id}"`);
  return dog;
}

function uniqueId(base, existingIds) {
  if (!existingIds.has(base)) return base;
  let n = 2;
  while (existingIds.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

function normalizeVideos(videos) {
  if (!Array.isArray(videos)) {
    throw new Error('videos must be an array of YouTube IDs or URLs.');
  }
  return [...new Set(videos.map(extractYouTubeId))];
}

function normalizePhotos(photos) {
  if (!Array.isArray(photos)) {
    throw new Error('photos must be an array of photo paths.');
  }
  return [...new Set(photos)];
}

export async function addDog(input, dataDir) {
  if (!isPlainObject(input)) {
    throw new Error('Dog input must be a JSON object.');
  }
  const dogs = await readDogs(dataDir);
  const existingIds = new Set(dogs.map((dog) => dog.id));

  const record = structuredClone(input);
  if (!record.id && typeof record.name === 'string' && record.name.trim()) {
    record.id = uniqueId(slugifyDogId(record.name), existingIds);
  }
  if (record.photos !== undefined) {
    record.photos = normalizePhotos(record.photos);
  }
  if (record.videos !== undefined) {
    record.videos = normalizeVideos(record.videos);
  }
  if (isPlainObject(record.adoptionUpdate)) {
    if (record.adoptionUpdate.photos !== undefined) {
      record.adoptionUpdate.photos = normalizePhotos(
        record.adoptionUpdate.photos,
      );
    }
    if (record.adoptionUpdate.videos !== undefined) {
      record.adoptionUpdate.videos = normalizeVideos(
        record.adoptionUpdate.videos,
      );
    }
  }

  const dog = parseDogRecord(record, 'add');
  if (existingIds.has(dog.id)) {
    throw new Error(`A dog with id "${dog.id}" already exists.`);
  }

  const next = [...dogs, dog];
  await writeDogs(next, dataDir);
  return dog;
}

const PAIRED_EN_FIELD = {
  age: 'age',
  breed: 'breed',
  description: 'description',
  temperament: 'temperament',
  health: 'health',
  contact: 'contactNote',
  'contact.note': 'contactNote',
  adoptionUpdate: 'adoptionUpdateText',
  'adoptionUpdate.text': 'adoptionUpdateText',
};

function applyUnset(updated, field) {
  if (!UNSETTABLE_FIELDS.has(field)) {
    throw new Error(`Cannot unset field "${field}".`);
  }
  if (field === 'videos') {
    updated.videos = [];
  } else if (field.startsWith('contact.')) {
    const key = field.slice('contact.'.length);
    if (updated.contact) delete updated.contact[key];
  } else if (field.startsWith('adoptionUpdate.')) {
    const key = field.slice('adoptionUpdate.'.length);
    if (updated.adoptionUpdate) {
      if (key === 'photos' || key === 'videos') {
        updated.adoptionUpdate[key] = [];
      } else {
        delete updated.adoptionUpdate[key];
      }
    }
  } else if (field.startsWith('en.')) {
    const key = field.slice('en.'.length);
    if (updated.en) delete updated.en[key];
  } else {
    delete updated[field];
  }

  const pairedEn = PAIRED_EN_FIELD[field];
  if (pairedEn && updated.en) {
    delete updated.en[pairedEn];
  }
}

export async function editDog(id, patch, options = {}, dataDir) {
  if (!isPlainObject(patch)) {
    throw new Error('Edit patch must be a JSON object.');
  }
  if ('id' in patch && patch.id !== id) {
    throw new Error('Cannot change a dog id with edit.');
  }

  const dogs = await readDogs(dataDir);
  const index = dogs.findIndex((dog) => dog.id === id);
  if (index === -1) throw new Error(`Dog not found: "${id}"`);

  const current = structuredClone(dogs[index]);
  const updated = { ...current, ...patch, id: current.id };

  if (patch.photos !== undefined) {
    updated.photos = normalizePhotos(patch.photos);
  }
  if (patch.videos !== undefined) {
    updated.videos = normalizeVideos(patch.videos);
  }

  if ('contact' in patch) {
    if (patch.contact === null) {
      delete updated.contact;
      if (updated.en) delete updated.en.contactNote;
    } else if (isPlainObject(patch.contact)) {
      updated.contact = { ...(current.contact ?? {}), ...patch.contact };
    }
  }

  if ('adoptionUpdate' in patch) {
    if (patch.adoptionUpdate === null) {
      delete updated.adoptionUpdate;
      if (updated.en) delete updated.en.adoptionUpdateText;
    } else if (isPlainObject(patch.adoptionUpdate)) {
      const merged = {
        ...(current.adoptionUpdate ?? { photos: [], videos: [] }),
        ...patch.adoptionUpdate,
      };
      if (merged.photos !== undefined) {
        merged.photos = normalizePhotos(merged.photos);
      }
      if (merged.videos !== undefined) {
        merged.videos = normalizeVideos(merged.videos);
      }
      updated.adoptionUpdate = merged;
    }
  }

  if ('en' in patch) {
    if (patch.en === null) {
      delete updated.en;
    } else if (isPlainObject(patch.en)) {
      updated.en = { ...(updated.en ?? {}), ...patch.en };
    }
  }

  if (options.addPhotos?.length) {
    updated.photos = normalizePhotos([...updated.photos, ...options.addPhotos]);
  }
  if (options.removePhotos?.length) {
    const drop = new Set(options.removePhotos);
    updated.photos = updated.photos.filter((p) => !drop.has(p));
  }

  if (options.addVideos?.length) {
    updated.videos = normalizeVideos([...updated.videos, ...options.addVideos]);
  }
  if (options.removeVideos?.length) {
    const drop = new Set(normalizeVideos(options.removeVideos));
    updated.videos = updated.videos.filter((v) => !drop.has(v));
  }

  if (
    options.addUpdatePhotos?.length ||
    options.removeUpdatePhotos?.length ||
    options.addUpdateVideos?.length ||
    options.removeUpdateVideos?.length
  ) {
    const prev = updated.adoptionUpdate ?? { photos: [], videos: [] };
    let photos = [...(prev.photos ?? [])];
    let videos = [...(prev.videos ?? [])];

    if (options.addUpdatePhotos?.length) {
      photos = normalizePhotos([...photos, ...options.addUpdatePhotos]);
    }
    if (options.removeUpdatePhotos?.length) {
      const drop = new Set(options.removeUpdatePhotos);
      photos = photos.filter((p) => !drop.has(p));
    }
    if (options.addUpdateVideos?.length) {
      videos = normalizeVideos([...videos, ...options.addUpdateVideos]);
    }
    if (options.removeUpdateVideos?.length) {
      const drop = new Set(normalizeVideos(options.removeUpdateVideos));
      videos = videos.filter((v) => !drop.has(v));
    }

    updated.adoptionUpdate = { ...prev, photos, videos };
  }

  for (const field of options.unset ?? []) {
    applyUnset(updated, field);
  }

  if (
    updated.contact &&
    !updated.contact.note &&
    !updated.contact.phone &&
    !updated.contact.email
  ) {
    delete updated.contact;
  }

  if (
    updated.adoptionUpdate &&
    !updated.adoptionUpdate.text &&
    (!updated.adoptionUpdate.photos ||
      updated.adoptionUpdate.photos.length === 0) &&
    (!updated.adoptionUpdate.videos ||
      updated.adoptionUpdate.videos.length === 0)
  ) {
    delete updated.adoptionUpdate;
  }

  if (updated.en && Object.values(updated.en).every((v) => v === undefined)) {
    delete updated.en;
  }

  const validated = parseDogRecord(updated, `edit ${id}`);
  const next = [...dogs];
  next[index] = validated;
  await writeDogs(next, dataDir);
  return validated;
}

export async function removeDog(id, dataDir) {
  const dogs = await readDogs(dataDir);
  const next = dogs.filter((dog) => dog.id !== id);
  if (next.length === dogs.length) {
    throw new Error(`Dog not found: "${id}"`);
  }
  await writeDogs(next, dataDir);
  return { removed: id };
}

export async function validateDogs(dataDir) {
  const dir = getDataDir(dataDir);
  const dogs = await readDogs(dir);
  validateDogPhotos(dogs, dir);

  const photosDir = join(dir, 'photos');
  if (existsSync(photosDir)) {
    const files = await readdir(photosDir);
    const badFiles = files.filter((name) => !name.endsWith('.webp'));
    if (badFiles.length > 0) {
      throw new Error(
        `data/photos/ must contain only processed .webp files (found: ${badFiles.join(', ')})`,
      );
    }

    const referenced = new Set();
    for (const dog of dogs) {
      for (const relPath of [
        ...dog.photos,
        ...(dog.adoptionUpdate?.photos ?? []),
      ]) {
        referenced.add(basename(relPath));
      }
    }
    const unused = files.filter((name) => !referenced.has(name));
    if (unused.length > 0) {
      throw new Error(
        `Unused photo files in data/photos/ (delete them or add them to a dog): ${unused.join(', ')}`,
      );
    }
  }

  return dogs;
}

function usage() {
  return [
    'Usage: npm run dog -- <command> [options]',
    '',
    'Commands:',
    '  list [--status available|pending|adopted]',
    '  get <id>',
    '  add [--id <slug>] --name <name> --name-en <name> --sex male|female --status available|pending|adopted --photo <path> [fields...] [--json <json> | --stdin]',
    '  edit <id> [fields...] [--add-photo <path>] [--remove-photo <path>] [--add-video <id|url>] [--remove-video <id|url>] [--add-update-photo <path>] [--remove-update-photo <path>] [--add-update-video <id|url>] [--remove-update-video <id|url>] [--unset <field>] [--json <json> | --stdin]',
    '  remove <id>',
    '  validate',
    '',
    'Optional fields:',
    '  --age <text> --size small|medium|large --breed <text> --description <text>',
    '  --temperament <text> --health <text> --photo <path> --video <id|url>',
    '  --contact-note <text> --contact-phone <phone> --contact-email <email>',
    '  --update-text <text> --update-photo <path> --update-video <id|url>',
    '  --age-en <text> --breed-en <text> --description-en <text>',
    '  --temperament-en <text> --health-en <text> --contact-note-en <text> --update-text-en <text>',
    '',
    'Unsettable fields (with edit --unset):',
    `  ${[...UNSETTABLE_FIELDS].join(', ')}`,
  ].join('\n');
}

function readStdin() {
  return new Promise((resolvePromise, rejectPromise) => {
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => {
      data += chunk;
    });
    process.stdin.on('end', () => resolvePromise(data));
    process.stdin.on('error', rejectPromise);
  });
}

async function parseFlags(args) {
  const scalar = {};
  const lists = {
    photo: [],
    video: [],
    updatePhoto: [],
    updateVideo: [],
    addPhoto: [],
    removePhoto: [],
    addVideo: [],
    removeVideo: [],
    addUpdatePhoto: [],
    removeUpdatePhoto: [],
    addUpdateVideo: [],
    removeUpdateVideo: [],
    unset: [],
  };
  let jsonInput = null;
  let useStdin = false;

  const scalarFlags = new Set([
    'id',
    'name',
    'sex',
    'status',
    'age',
    'size',
    'breed',
    'description',
    'temperament',
    'health',
    'contact-note',
    'contact-phone',
    'contact-email',
    'update-text',
    'name-en',
    'age-en',
    'breed-en',
    'description-en',
    'temperament-en',
    'health-en',
    'contact-note-en',
    'update-text-en',
  ]);

  const listFlagMap = {
    photo: 'photo',
    video: 'video',
    'update-photo': 'updatePhoto',
    'update-video': 'updateVideo',
    'add-photo': 'addPhoto',
    'remove-photo': 'removePhoto',
    'add-video': 'addVideo',
    'remove-video': 'removeVideo',
    'add-update-photo': 'addUpdatePhoto',
    'remove-update-photo': 'removeUpdatePhoto',
    'add-update-video': 'addUpdateVideo',
    'remove-update-video': 'removeUpdateVideo',
    unset: 'unset',
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg.startsWith('--')) {
      throw new Error(`Unexpected argument: "${arg}"`);
    }

    const eqIndex = arg.indexOf('=');
    const key = eqIndex === -1 ? arg.slice(2) : arg.slice(2, eqIndex);
    if (key === 'stdin') {
      if (eqIndex !== -1) throw new Error('--stdin does not take a value.');
      useStdin = true;
      continue;
    }

    let value;
    if (eqIndex !== -1) {
      value = arg.slice(eqIndex + 1);
    } else {
      value = args[++i];
      if (value === undefined || value.startsWith('--')) {
        throw new Error(`Missing value for --${key}`);
      }
    }

    if (key === 'json') {
      jsonInput = value;
    } else if (scalarFlags.has(key)) {
      scalar[key] = value;
    } else if (key in listFlagMap) {
      lists[listFlagMap[key]].push(value);
    } else {
      throw new Error(`Unknown option: --${key}`);
    }
  }

  if (useStdin && jsonInput !== null) {
    throw new Error('Use either --stdin or --json, not both.');
  }

  let base = {};
  if (useStdin) {
    const text = (await readStdin()).trim();
    if (!text) throw new Error('--stdin was passed, but stdin was empty.');
    base = JSON.parse(text);
  } else if (jsonInput !== null) {
    base = JSON.parse(jsonInput);
  }

  if (!isPlainObject(base)) {
    throw new Error('JSON input must be an object.');
  }

  const patch = { ...base };
  const enFlagMap = {
    'name-en': 'name',
    'age-en': 'age',
    'breed-en': 'breed',
    'description-en': 'description',
    'temperament-en': 'temperament',
    'health-en': 'health',
    'contact-note-en': 'contactNote',
    'update-text-en': 'adoptionUpdateText',
  };

  for (const [key, value] of Object.entries(scalar)) {
    if (key === 'update-text') {
      patch.adoptionUpdate = { ...(patch.adoptionUpdate ?? {}), text: value };
    } else if (key in enFlagMap) {
      patch.en = { ...(patch.en ?? {}), [enFlagMap[key]]: value };
    } else if (key.startsWith('contact-')) {
      const subKey = key.slice('contact-'.length);
      patch.contact = { ...(patch.contact ?? {}), [subKey]: value };
    } else {
      patch[key] = value;
    }
  }
  if (lists.photo.length) patch.photos = lists.photo;
  if (lists.video.length) patch.videos = lists.video;
  if (lists.updatePhoto.length) {
    patch.adoptionUpdate = {
      ...(patch.adoptionUpdate ?? {}),
      photos: lists.updatePhoto,
    };
  }
  if (lists.updateVideo.length) {
    patch.adoptionUpdate = {
      ...(patch.adoptionUpdate ?? {}),
      videos: lists.updateVideo,
    };
  }

  return {
    patch,
    options: {
      addPhotos: lists.addPhoto,
      removePhotos: lists.removePhoto,
      addVideos: lists.addVideo,
      removeVideos: lists.removeVideo,
      addUpdatePhotos: lists.addUpdatePhoto,
      removeUpdatePhotos: lists.removeUpdatePhoto,
      addUpdateVideos: lists.addUpdateVideo,
      removeUpdateVideos: lists.removeUpdateVideo,
      unset: lists.unset,
    },
  };
}

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  if (!command || command === '--help' || command === '-h') {
    console.log(usage());
    process.exit(command ? 0 : 1);
  }

  if (command === 'list') {
    const { patch, options } = await parseFlags(rest);
    const badKeys = Object.keys(patch).filter((k) => k !== 'status');
    const hasEditOpts = Object.values(options).some((v) => v.length > 0);
    if (badKeys.length || hasEditOpts) {
      throw new Error(
        'list accepts only --status <available|pending|adopted>.',
      );
    }
    const dogs = await listDogs({ status: patch.status });
    console.log(JSON.stringify(dogs, null, 2));
    return;
  }

  if (command === 'get') {
    if (rest.length !== 1 || rest[0].startsWith('-')) {
      throw new Error('Usage: npm run dog -- get <id>');
    }
    console.log(JSON.stringify(await getDog(rest[0]), null, 2));
    return;
  }

  if (command === 'add') {
    const { patch, options } = await parseFlags(rest);
    if (Object.values(options).some((v) => v.length > 0)) {
      throw new Error(
        'add does not accept --add-*, --remove-*, or --unset flags (use --photo, --video, --update-photo, --update-video).',
      );
    }
    const dog = await addDog(patch);
    console.log(JSON.stringify(dog, null, 2));
    return;
  }

  if (command === 'edit') {
    const [id, ...flagArgs] = rest;
    if (!id || id.startsWith('-')) {
      throw new Error('Usage: npm run dog -- edit <id> [options]');
    }
    const { patch, options } = await parseFlags(flagArgs);
    const dog = await editDog(id, patch, options);
    console.log(JSON.stringify(dog, null, 2));
    return;
  }

  if (command === 'remove') {
    if (rest.length !== 1 || rest[0].startsWith('-')) {
      throw new Error('Usage: npm run dog -- remove <id>');
    }
    console.log(JSON.stringify(await removeDog(rest[0])));
    return;
  }

  if (command === 'validate') {
    if (rest.length > 0) {
      throw new Error('Usage: npm run dog -- validate');
    }
    const dogs = await validateDogs();
    console.log(`OK (${dogs.length} ${dogs.length === 1 ? 'dog' : 'dogs'})`);
    return;
  }

  throw new Error(`Unknown command: "${command}"\n\n${usage()}`);
}

const isMain =
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
}
