const SECRET_KEYS: ReadonlySet<string> = new Set(['password', 'confirmPassword']);

/** Deep copy with secrets replaced. Not even their length survives. */
export function sanitize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitize);
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [
      key,
      SECRET_KEYS.has(key) ? '[redacted]' : sanitize(entry),
    ]),
  );
}
