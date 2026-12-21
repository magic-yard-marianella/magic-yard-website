import type { ImageMetadata } from 'astro';
import rawDogsJsonl from '../../data/dogs.jsonl?raw';
import {
  SEX_LABELS,
  SIZE_LABELS,
  STATUS_LABELS,
  parseDogsJsonl,
  type Dog,
  type DogSex,
  type DogSize,
  type DogStatus,
} from './dog-schema';

export { SEX_LABELS, SIZE_LABELS, STATUS_LABELS };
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

export function formatDogSummary(dog: Dog): string {
  return [
    SEX_LABELS[dog.sex],
    dog.age,
    dog.size ? SIZE_LABELS[dog.size] : undefined,
  ]
    .filter(Boolean)
    .join(', ');
}
