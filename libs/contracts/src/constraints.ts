/**
 * Single source for every number that appears in a schema.
 * Changing a value here changes frontend, backend and localized messages.
 */
export const CONSTRAINTS = {
  name: { min: 3, max: 50 },
  password: { min: 8, max: 64 },
  age: { min: 18, max: 120 },
} as const;
