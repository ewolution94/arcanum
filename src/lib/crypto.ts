/* The locking and unlocking, all of it in the browser.
 *
 * A secret is sealed with AES-256-GCM. The key is 32 random bytes the browser makes on the spot and
 * writes into the link's fragment — the one part of a web address browsers keep to themselves. With
 * a passphrase on, a second 32 bytes come from PBKDF2 over the passphrase, and both halves feed one
 * HKDF that produces the key that actually opens the secret: neither the link alone nor the
 * passphrase alone is enough. The salt rides in the fragment too, so the server holds no part of
 * either half.
 *
 * Nothing here ever touches the network. The server sees the blob, the IV and a deadline.
 */

const enc = new TextEncoder();
const dec = new TextDecoder();

/** Deliberately slow, so a passphrase someone guesses at is expensive to guess at. */
const ITERATIONS = 600_000;
const INFO = enc.encode('arcanum v1');

export const b64 = (bytes: Uint8Array): string => {
  let out = '';
  for (const byte of bytes) out += String.fromCharCode(byte);
  return btoa(out);
};
export const unb64 = (text: string): Uint8Array => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const b64url = (bytes: Uint8Array) => b64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = (text: string) => unb64(text.replace(/-/g, '+').replace(/_/g, '/'));

const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const join = (a: Uint8Array, b: Uint8Array) => {
  const out = new Uint8Array(a.length + b.length);
  out.set(a, 0);
  out.set(b, a.length);
  return out;
};

async function passphraseHalf(passphrase: string, salt: Uint8Array): Promise<Uint8Array> {
  const base = await crypto.subtle.importKey('raw', enc.encode(passphrase.normalize('NFKC')), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: ITERATIONS },
    base,
    256
  );
  return new Uint8Array(bits);
}

async function aesKey(linkKey: Uint8Array, passHalf: Uint8Array | null): Promise<CryptoKey> {
  const material = passHalf ? join(linkKey, passHalf) : linkKey;
  const hkdf = await crypto.subtle.importKey('raw', material as BufferSource, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32) as BufferSource, info: INFO as BufferSource },
    hkdf,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export type Sealed = {
  /** For the server. */
  blob: string;
  iv: string;
  pass: boolean;
  /** For the link, after the `#`. Never sent anywhere. */
  fragment: string;
};

/** Lock a secret. With a passphrase, its salt goes into the fragment beside the key. */
export async function seal(text: string, passphrase: string | null): Promise<Sealed> {
  const linkKey = random(32);
  const salt = passphrase ? random(16) : null;
  const half = passphrase && salt ? await passphraseHalf(passphrase, salt) : null;
  const key = await aesKey(linkKey, half);
  const iv = random(12);
  const blob = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as BufferSource, additionalData: INFO as BufferSource }, key, enc.encode(text))
  );
  return {
    blob: b64(blob),
    iv: b64(iv),
    pass: salt != null,
    fragment: salt ? `${b64url(linkKey)}.${b64url(salt)}` : b64url(linkKey),
  };
}

/** What the reader's fragment holds. A fragment that is not ours gives null. */
export function readFragment(fragment: string): { linkKey: Uint8Array; salt: Uint8Array | null } | null {
  const raw = fragment.replace(/^#/, '').replace(/^k=/, '');
  if (!raw) return null;
  const [keyPart, saltPart] = raw.split('.');
  try {
    const linkKey = unb64url(keyPart);
    if (linkKey.length !== 32) return null;
    const salt = saltPart ? unb64url(saltPart) : null;
    if (salt && salt.length !== 16) return null;
    return { linkKey, salt };
  } catch {
    return null;
  }
}

/** The wrong passphrase, or a link that was tampered with, fails here and nowhere else. */
export class CannotOpen extends Error {
  constructor() {
    super('cannot open');
    this.name = 'CannotOpen';
  }
}

export async function unseal(
  blob: string,
  iv: string,
  linkKey: Uint8Array,
  salt: Uint8Array | null,
  passphrase: string | null
): Promise<string> {
  const half = salt ? await passphraseHalf(passphrase ?? '', salt) : null;
  const key = await aesKey(linkKey, half);
  try {
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: unb64(iv) as BufferSource, additionalData: INFO as BufferSource },
      key,
      unb64(blob) as BufferSource
    );
    return dec.decode(plain);
  } catch {
    throw new CannotOpen();
  }
}

/** The generator behind the create page's Generate button: 20 characters, no lookalikes. */
export function makePassword(length = 20): string {
  const alphabet = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789-_';
  const bytes = crypto.getRandomValues(new Uint32Array(length));
  let out = '';
  for (const n of bytes) out += alphabet[n % alphabet.length];
  return out;
}
