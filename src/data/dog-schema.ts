import { z } from 'astro/zod';

export const DOG_SEXES = ['male', 'female'] as const;
export const DOG_STATUSES = ['available', 'pending', 'adopted'] as const;
export const DOG_SIZES = ['small', 'medium', 'large'] as const;

const ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const PHOTO_PATH_PATTERN = /^\.\/photos\/[a-z0-9]+(-[a-z0-9]+)*-\d+\.webp$/;
const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

const nonEmptyText = z.string().trim().min(1);

const photoPathSchema = z
  .string()
  .regex(
    PHOTO_PATH_PATTERN,
    'Photo path must look like ./photos/<id>-<n>.webp (run npm run photo first).',
  );

const youtubeIdSchema = z
  .string()
  .regex(YOUTUBE_ID_PATTERN, 'Video must be an 11-character YouTube video ID.');

function uniqueList(items: string[]): boolean {
  return new Set(items).size === items.length;
}

export const adoptionUpdateSchema = z.strictObject({
  text: nonEmptyText.optional(),
  photos: z
    .array(photoPathSchema)
    .refine(uniqueList, 'Duplicate photo paths are not allowed.')
    .default([]),
  videos: z
    .array(youtubeIdSchema)
    .refine(uniqueList, 'Duplicate video IDs are not allowed.')
    .default([]),
});

export const contactSchema = z.strictObject({
  note: nonEmptyText.optional(),
  phone: nonEmptyText.optional(),
  email: z.string().trim().pipe(z.email()).optional(),
});

// English translations are required for every free-text field present on a dog.
export const englishTranslationSchema = z.strictObject({
  name: nonEmptyText,
  age: nonEmptyText.optional(),
  breed: nonEmptyText.optional(),
  description: nonEmptyText.optional(),
  temperament: nonEmptyText.optional(),
  health: nonEmptyText.optional(),
  contactNote: nonEmptyText.optional(),
  adoptionUpdateText: nonEmptyText.optional(),
});

export const dogSchema = z
  .strictObject({
    id: z
      .string()
      .regex(
        ID_PATTERN,
        'ID must use lowercase letters, digits and hyphens only.',
      ),
    name: nonEmptyText,
    sex: z.enum(DOG_SEXES),
    status: z.enum(DOG_STATUSES),
    photos: z
      .array(photoPathSchema)
      .min(1, 'A dog must have at least one photo.')
      .refine(uniqueList, 'Duplicate photo paths are not allowed.'),
    age: nonEmptyText.optional(),
    size: z.enum(DOG_SIZES).optional(),
    breed: nonEmptyText.optional(),
    description: nonEmptyText.optional(),
    temperament: nonEmptyText.optional(),
    health: nonEmptyText.optional(),
    videos: z
      .array(youtubeIdSchema)
      .refine(uniqueList, 'Duplicate video IDs are not allowed.')
      .default([]),
    contact: contactSchema.optional(),
    adoptionUpdate: adoptionUpdateSchema.optional(),
    en: englishTranslationSchema,
  })
  .superRefine((dog, ctx) => {
    const pairs: Array<[string | undefined, string | undefined, string]> = [
      [dog.age, dog.en.age, 'age'],
      [dog.breed, dog.en.breed, 'breed'],
      [dog.description, dog.en.description, 'description'],
      [dog.temperament, dog.en.temperament, 'temperament'],
      [dog.health, dog.en.health, 'health'],
      [dog.contact?.note, dog.en.contactNote, 'contactNote'],
      [
        dog.adoptionUpdate?.text,
        dog.en.adoptionUpdateText,
        'adoptionUpdateText',
      ],
    ];
    for (const [elVal, enVal, key] of pairs) {
      if (elVal !== undefined && enVal === undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['en', key],
          message: `English translation (en.${key}) is required when the Greek field is set.`,
        });
      } else if (elVal === undefined && enVal !== undefined) {
        ctx.addIssue({
          code: 'custom',
          path: ['en', key],
          message: `English translation (en.${key}) cannot be set when the Greek field is absent.`,
        });
      }
    }
  });

export type Dog = z.infer<typeof dogSchema>;
export type DogSex = Dog['sex'];
export type DogStatus = Dog['status'];
export type DogSize = NonNullable<Dog['size']>;

export function extractYouTubeId(input: string): string {
  const value = input.trim();
  if (YOUTUBE_ID_PATTERN.test(value)) return value;

  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    throw new Error(`Invalid YouTube video ID or URL: "${input}"`);
  }

  const host = url.hostname.replace(/^www\./, '').toLowerCase();
  const parts = url.pathname.split('/').filter(Boolean);
  let id: string | null = null;

  if (host === 'youtu.be') {
    id = parts[0] ?? null;
  } else if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    if (parts[0] === 'watch') {
      id = url.searchParams.get('v');
    } else if (
      parts[0] === 'shorts' ||
      parts[0] === 'embed' ||
      parts[0] === 'live'
    ) {
      id = parts[1] ?? null;
    }
  }

  if (id && YOUTUBE_ID_PATTERN.test(id)) return id;
  throw new Error(`Could not extract a YouTube video ID from: "${input}"`);
}

const GREEK_MAP: Record<string, string> = {
  α: 'a',
  β: 'v',
  γ: 'g',
  δ: 'd',
  ε: 'e',
  ζ: 'z',
  η: 'i',
  θ: 'th',
  ι: 'i',
  κ: 'k',
  λ: 'l',
  μ: 'm',
  ν: 'n',
  ξ: 'x',
  ο: 'o',
  π: 'p',
  ρ: 'r',
  σ: 's',
  ς: 's',
  τ: 't',
  υ: 'y',
  φ: 'f',
  χ: 'ch',
  ψ: 'ps',
  ω: 'o',
};

export function slugifyDogId(name: string): string {
  const normalized = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ου/g, 'ou')
    .replace(/αι/g, 'ai')
    .replace(/ει/g, 'ei')
    .replace(/οι/g, 'oi')
    .replace(/./g, (ch) => GREEK_MAP[ch] ?? ch);

  const slug = normalized.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return slug || 'dog';
}

function formatZodIssues(
  issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>,
): string {
  return issues
    .map((issue) => {
      const path = issue.path.length ? `${issue.path.join('.')}: ` : '';
      return `${path}${issue.message}`;
    })
    .join('; ');
}

export function parseDogRecord(raw: unknown, label = 'dog'): Dog {
  const result = dogSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(`${label}: ${formatZodIssues(result.error.issues)}`);
  }
  return result.data;
}

export function parseDogsJsonl(text: string): Dog[] {
  const dogs: Dog[] = [];
  const seenIds = new Set<string>();
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index].trim();
    if (!line) continue;

    let parsed: unknown;
    try {
      parsed = JSON.parse(line);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(
        `data/dogs.jsonl line ${index + 1}: invalid JSON (${message})`,
      );
    }

    const dog = parseDogRecord(parsed, `data/dogs.jsonl line ${index + 1}`);
    if (seenIds.has(dog.id)) {
      throw new Error(
        `data/dogs.jsonl line ${index + 1}: duplicate dog id "${dog.id}"`,
      );
    }
    seenIds.add(dog.id);
    dogs.push(dog);
  }

  return dogs;
}

// Keep serialized lines compact by omitting empty optional fields.
export function serializeDog(dog: Dog): string {
  const out: Record<string, unknown> = {
    id: dog.id,
    name: dog.name,
    sex: dog.sex,
    status: dog.status,
    photos: dog.photos,
  };

  if (dog.age !== undefined) out.age = dog.age;
  if (dog.size !== undefined) out.size = dog.size;
  if (dog.breed !== undefined) out.breed = dog.breed;
  if (dog.description !== undefined) out.description = dog.description;
  if (dog.temperament !== undefined) out.temperament = dog.temperament;
  if (dog.health !== undefined) out.health = dog.health;
  if (dog.videos.length > 0) out.videos = dog.videos;

  if (dog.contact) {
    const contact: Record<string, unknown> = {};
    if (dog.contact.note !== undefined) contact.note = dog.contact.note;
    if (dog.contact.phone !== undefined) contact.phone = dog.contact.phone;
    if (dog.contact.email !== undefined) contact.email = dog.contact.email;
    if (Object.keys(contact).length > 0) out.contact = contact;
  }

  if (dog.adoptionUpdate) {
    const update: Record<string, unknown> = {};
    if (dog.adoptionUpdate.text !== undefined) {
      update.text = dog.adoptionUpdate.text;
    }
    if (dog.adoptionUpdate.photos.length > 0) {
      update.photos = dog.adoptionUpdate.photos;
    }
    if (dog.adoptionUpdate.videos.length > 0) {
      update.videos = dog.adoptionUpdate.videos;
    }
    if (Object.keys(update).length > 0) {
      out.adoptionUpdate = update;
    }
  }

  const en: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(dog.en)) {
    if (value !== undefined) en[key] = value;
  }
  out.en = en;

  return JSON.stringify(out);
}

export function formatDogsJsonl(dogs: Dog[]): string {
  if (dogs.length === 0) return '';
  return dogs.map(serializeDog).join('\n') + '\n';
}
