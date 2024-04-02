export function hash(key: string, value: string): string {
  const s = key + value;
  let a = 1;
  let c = 0;
  let h;
  let o;
  if (s) {
    a = 0;
    for (h = s.length - 1; h >= 0; h--) {
      o = s.charCodeAt(h);
      a = ((a << 6) & 268435455) + o + (o << 14);
      c = a & 266338304;
      a = c !== 0 ? a ^ (c >> 21) : a;
    }
  }
  return a.toString(16);
}

export const kebabize = (str: string) =>
  str.replace(
    /[A-Z]+(?![a-z])|[A-Z]/g,
    ($, ofs) => (ofs ? "-" : "") + $.toLowerCase()
  );

export function createTaggedHash(tag: string, key: string, value: string) {
  return `${tag}-${hash(key, value)}`;
}

export function generateCSSRule(
  tag: string,
  key: string,
  value: string
): string {
  return `.${tag}{${kebabize(key)}: ${value};}`;
}



