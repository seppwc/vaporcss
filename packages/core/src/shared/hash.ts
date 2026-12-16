export function hash(key: string, value: string): string {
  const input = key + value;
  let hashValue = 1;
  let overflow = 0;

  if (input) {
    hashValue = 0;
    for (let index = input.length - 1; index >= 0; index--) {
      const charCode = input.charCodeAt(index);
      hashValue = ((hashValue << 6) & 268435455) + charCode + (charCode << 14);
      overflow = hashValue & 266338304;
      hashValue = overflow !== 0 ? hashValue ^ (overflow >> 21) : hashValue;
    }
  }

  return hashValue.toString(16);
}
