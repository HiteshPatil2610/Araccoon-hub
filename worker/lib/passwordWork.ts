import { argon2id } from '@noble/hashes/argon2.js';
import { safeEqual, toBase64Url } from './crypto';

const COST = { m: 19 * 1024, t: 2, p: 1, dkLen: 32, version: 0x13 };
const PREFIX = '$argon2id$v=19$m=19456,t=2,p=1$';
const SALT_BYTES = 16;
const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/=+$/, '');
const decode = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), ch => ch.charCodeAt(0));

export async function hashKeyed(input: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const hash = argon2id(input, salt, COST);
  return PREFIX + b64(salt) + '$' + b64(hash);
}

export async function verifyKeyed(input: string, stored: string | null): Promise<boolean> {
  // Legacy records use base64url. Never accept an unbounded work factor from storage.
  const old = /^pbkdf2-sha256\$100000\$([\w-]{22})\$([\w-]{43})$/.exec(stored ?? '');
  if (old) {
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(input), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({
      name: 'PBKDF2', hash: 'SHA-256', salt: decode(old[1]!), iterations: 100_000,
    }, material, 256);
    return safeEqual(toBase64Url(new Uint8Array(bits)), old[2]!);
  }
  const parts = stored?.startsWith(PREFIX) ? stored.slice(PREFIX.length).split('$') : [];
  const valid = parts.length === 2 && /^[A-Za-z0-9+/]{22}$/.test(parts[0]!) && /^[A-Za-z0-9+/]{43}$/.test(parts[1]!);
  // Unknown accounts and malformed records still pay the normal verification cost.
  const salt = valid ? decode(parts[0]!) : new Uint8Array(SALT_BYTES);
  const actual = b64(argon2id(input, salt, COST));
  return valid && safeEqual(actual, parts[1]!);
}

export const localPasswordWork = { hashKeyed, verifyKeyed };
export type PasswordWork = typeof localPasswordWork;
