export const dogs = [
  { id: 'dog-1', status: 'available' },
  { id: 'dog-2', status: 'available' },
  { id: 'dog-3', status: 'available' },
  { id: 'dog-4', status: 'available' },
  { id: 'dog-5', status: 'adopted' },
  { id: 'dog-6', status: 'adopted' },
  { id: 'dog-7', status: 'adopted' },
] as const;

export type Dog = (typeof dogs)[number];
export const availableDogs = dogs.filter((dog) => dog.status === 'available');
export const adoptedDogs = dogs.filter((dog) => dog.status === 'adopted');
