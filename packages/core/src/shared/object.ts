export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value === Object(value) && !Array.isArray(value);
}
