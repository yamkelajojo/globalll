let counter = 0;

const randomSuffix = (length: number): string => {
  const bytes = new Uint8Array(Math.ceil(length / 2));
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('').slice(0, length);
};

export const createId = (prefix: string, length = 12): string => {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${randomSuffix(length)}`.slice(
    0,
    prefix.length + 1 + length,
  );
};

export const resetIdCounter = (): void => {
  counter = 0;
};

export const idempotencyKey = (): string => randomSuffix(32);
