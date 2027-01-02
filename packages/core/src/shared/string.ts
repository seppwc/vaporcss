const LOWERCASE_VENDOR_PREFIX = /^ms(?=[A-Z])/;

/** Converts a camelCase CSS property name, such as `WebkitUserSelect` or `msTransform`, to kebab-case. */
export function kebabize(value: string): string {
  return value
    .replace(LOWERCASE_VENDOR_PREFIX, "Ms")
    .replace(
      /[A-Z]+(?![a-z])|[A-Z]/g,
      (match) => `-${match.toLowerCase()}`
    );
}
