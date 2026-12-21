// Manage data/dogs.jsonl through a validated CLI/API instead of hand-editing JSONL.
// Usage: npm run dog -- <list|get|add|edit|remove|validate> [options]
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  extractYouTubeId,
  formatDogsJsonl,
  parseDogRecord,
  parseDogsJsonl,
  slugifyDogId,
} from '../src/data/dog-schema.ts';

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

const UNSETTABLE_FIELDS = new Set([
  'age',
  'size',
  'breed',
  'description',
  'temperament',
  'health',
  'videos',
  'contact',
  'adoptionUpdate',
]);

function getDataDir(dataDir) {
  return resolve(dataDir ?? process.env.DOGS_DATA_DIR ?? 'data');
}

function getJsonlPath(dataDir) {
  return join(getDataDir(dataDir), 'dogs.jsonl');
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
  const tempPath = `${filePath}.${process.pid}.tmp`;
  await writeFile(tempPath, formatDogsJsonl(dogs), 'utf8');
  await rename(tempPath, filePath);
}

export async function listDogs(filter = {}, dataDir) {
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
  if (!videos) return undefined;
  return videos.map(extractYouTubeId);
}

export async function addDog(input, dataDir) {
  const dogs = await readDogs(dataDir);
  const existingIds = new Set(dogs.map((dog) => dog.id));

  const record = { ...input };
  if (!record.id && typeof record.name === 'string' && record.name.trim()) {
    record.id = uniqueId(slugifyDogId(record.name), existingIds);
  }
  if (Array.isArray(record.videos)) {
    record.videos = normalizeVideos(record.videos);
  }

  const dog = parseDogRecord(record, 'add');
  if (existingIds.has(dog.id)) {
    throw new Error(`A dog with id "${dog.id}" already exists.`);
  }

  const next = [...dogs, dog];
  await writeDogs(next, dataDir);
  return dog;
}

export async function editDog(id, patch, options = {}, dataDir) {
  const dogs = await readDogs(dataDir);
  const index = dogs.findIndex((dog) => dog.id === id);
  if (index === -1) throw new Error(`Dog not found: "${id}"`);

  const current = structuredClone(dogs[index]);
  const updated = { ...current, ...patch, id: current.id };

  if (patch.contact !== undefined) {
    updated.contact = {
      ...(current.contact ?? {}),
      ...patch.contact,
    };
  }

  if (patch.adoptionUpdate !== undefined) {
    updated.adoptionUpdate = {
      ...(current.adoptionUpdate ?? { photos: [] }),
      ...patch.adoptionUpdate,
    };
  }

  if (options.addPhotos?.length) {
    updated.photos = [...new Set([...updated.photos, ...options.addPhotos])];
  }
  if (options.removePhotos?.length) {
    const drop = new Set(options.removePhotos);
    updated.photos = updated.photos.filter((p) => !drop.has(p));
  }

  if (Array.isArray(updated.videos)) {
    updated.videos = normalizeVideos(updated.videos);
  }
  if (options.addVideos?.length) {
    const added = normalizeVideos(options.addVideos);
    updated.videos = [...new Set([...updated.videos, ...added])];
  }
  if (options.removeVideos?.length) {
    const drop = new Set(normalizeVideos(options.removeVideos));
    updated.videos = updated.videos.filter((v) => !drop.has(v));
  }

  if (options.addUpdatePhotos?.length || options.removeUpdatePhotos?.length) {
    const prev = updated.adoptionUpdate ?? { photos: [] };
    let photos = [...(prev.photos ?? [])];
    if (options.addUpdatePhotos?.length) {
      photos = [...new Set([...photos, ...options.addUpdatePhotos])];
    }
    if (options.removeUpdatePhotos?.length) {
      const drop = new Set(options.removeUpdatePhotos);
      photos = photos.filter((p) => !drop.has(p));
    }
    updated.adoptionUpdate = { ...prev, photos };
  }

  for (const field of options.unset ?? []) {
    if (!UNSETTABLE_FIELDS.has(field)) {
      throw new Error(`Cannot unset field "${field}".`);
    }
    if (field === 'videos') {
      updated[field] = [];
    } else {
      delete updated[field];
    }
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
      updated.adoptionUpdate.photos.length === 0)
  ) {
    delete updated.adoptionUpdate;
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
    const badFiles = (await readdir(photosDir)).filter(
      (name) => !name.endsWith('.webp'),
    );
    if (badFiles.length > 0) {
      throw new Error(
        `data/photos/ must contain only processed .webp files (found: ${badFiles.join(', ')})`,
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
    '  add [--id <slug>] --name <name> --sex male|female --status available|pending|adopted [fields...] [--json <json> | --stdin]',
    '  edit <id> [fields...] [--add-photo <path>] [--remove-photo <path>] [--add-video <id|url>] [--remove-video <id|url>] [--add-update-photo <path>] [--remove-update-photo <path>] [--unset <field>] [--json <json> | --stdin]',
    '  remove <id>',
    '  validate',
    '',
    'Optional fields:',
    '  --age <text> --size small|medium|large --breed <text> --description <text>',
    '  --temperament <text> --health <text> --photo <path> --video <id|url>',
    '  --contact-note <text> --contact-phone <phone> --contact-email <email>',
    '  --update-text <text> --update-photo <path>',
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
    addPhoto: [],
    removePhoto: [],
    addVideo: [],
    removeVideo: [],
    addUpdatePhoto: [],
    removeUpdatePhoto: [],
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
  ]);

  const listFlagMap = {
    photo: 'photo',
    video: 'video',
    'update-photo': 'updatePhoto',
    'add-photo': 'addPhoto',
    'remove-photo': 'removePhoto',
    'add-video': 'addVideo',
    'remove-video': 'removeVideo',
    'add-update-photo': 'addUpdatePhoto',
    'remove-update-photo': 'removeUpdatePhoto',
    unset: 'unset',
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg.startsWith('--')) {
      throw new Error(`Unexpected argument: "${arg}"`);
    }
    const key = arg.slice(2);
    if (key === 'stdin') {
      useStdin = true;
      continue;
    }

    const value = args[++i];
    if (value === undefined) {
      throw new Error(`Missing value for --${key}`);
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

  let base = {};
  if (useStdin) {
    const text = (await readStdin()).trim();
    if (!text) throw new Error('--stdin was passed, but stdin was empty.');
    base = JSON.parse(text);
  } else if (jsonInput !== null) {
    base = JSON.parse(jsonInput);
  }

  const patch = { ...base };
  for (const [key, value] of Object.entries(scalar)) {
    if (key === 'update-text') {
      patch.adoptionUpdate = { ...(patch.adoptionUpdate ?? {}), text: value };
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

  return {
    patch,
    options: {
      addPhotos: lists.addPhoto,
      removePhotos: lists.removePhoto,
      addVideos: lists.addVideo,
      removeVideos: lists.removeVideo,
      addUpdatePhotos: lists.addUpdatePhoto,
      removeUpdatePhotos: lists.removeUpdatePhoto,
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
        'add does not accept --add-*, --remove-*, or --unset flags (use --photo, --video, --update-photo).',
      );
    }
    const dog = await addDog(patch);
    console.log(JSON.stringify(dog, null, 2));
    return;
  }

  if (command === 'edit') {
    const [id, ...flagArgs] = rest;
    if (!id || id.startsWith('--')) {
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
