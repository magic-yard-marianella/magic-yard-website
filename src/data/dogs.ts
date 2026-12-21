import type { ImageMetadata } from 'astro';
import rawDogsJsonl from '../../data/dogs.jsonl?raw';
import {
  parseDogsJsonl,
  type Dog,
  type DogSex,
  type DogSize,
  type DogStatus,
} from './dog-schema';
import { t, type Lang } from './i18n';

export type { Dog, DogSex, DogSize, DogStatus };

const photoModules = import.meta.glob<{ default: ImageMetadata }>(
  '/data/photos/*.webp',
  { eager: true },
);

export const dogs: readonly Dog[] = (() => {
  const parsed = parseDogsJsonl(rawDogsJsonl);
  for (const dog of parsed) {
    for (const path of [...dog.photos, ...(dog.adoptionUpdate?.photos ?? [])]) {
      resolveDogPhoto(path);
    }
  }
  return parsed;
})();

// Keep available dogs ahead of pending ones so pending listings don't crowd the home preview.
export const availableDogs = dogs
  .filter((dog) => dog.status !== 'adopted')
  .sort(
    (a, b) => Number(a.status === 'pending') - Number(b.status === 'pending'),
  );
export const adoptedDogs = dogs.filter((dog) => dog.status === 'adopted');

export function resolveDogPhoto(relPath: string): ImageMetadata {
  const key = `/data/${relPath.slice(2)}`;
  const mod = photoModules[key];
  if (!mod) {
    throw new Error(`Missing dog photo asset: ${relPath}`);
  }
  return mod.default;
}

export function localizeDog(dog: Dog, lang: Lang): Dog {
  if (lang !== 'en') return dog;
  const { en } = dog;
  return {
    ...dog,
    name: en.name,
    age: en.age ?? dog.age,
    breed: en.breed ?? dog.breed,
    description: en.description ?? dog.description,
    temperament: en.temperament ?? dog.temperament,
    health: en.health ?? dog.health,
    contact: dog.contact
      ? { ...dog.contact, note: en.contactNote ?? dog.contact.note }
      : undefined,
    adoptionUpdate: dog.adoptionUpdate
      ? {
          ...dog.adoptionUpdate,
          text: en.adoptionUpdateText ?? dog.adoptionUpdate.text,
        }
      : undefined,
  };
}

export function formatDogSummary(dog: Dog, lang: Lang): string {
  const copy = t(lang);
  const localized = localizeDog(dog, lang);
  return [
    copy.sex[localized.sex],
    localized.age,
    localized.size ? copy.size[localized.size] : undefined,
  ]
    .filter(Boolean)
    .join(', ');
}
