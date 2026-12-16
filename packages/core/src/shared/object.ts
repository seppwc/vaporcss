export function isPlainObject(value: unknown): value is Record<string, any> {
  return value === Object(value) && !Array.isArray(value);
}
