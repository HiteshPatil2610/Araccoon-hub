import { hmacHex } from './crypto';
import type { PasswordWork } from './passwordWork';
import { ApiError } from '../app';

export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;

export function needsUpgrade(stored: string): boolean {
  return stored.startsWith('pbkdf2-sha256$');
}

// Only the keyed digest crosses the private binding. Never log RPC errors or
// switch to cheaper hashing if the binding is unavailable or out of quota.
export function passwordService(work: () => PasswordWork, pepper: string) {
  async function run<T>(password: string, action: (backend: PasswordWork, input: string) => Promise<T>) {
    const input = await hmacHex(pepper, `password|${password.normalize('NFKC')}`);
    try {
      return await action(work(), input);
    } catch {
      throw new ApiError(503, 'Password service temporarily unavailable. Try again or use a passkey.');
    }
  }
  return {
    hash: (password: string) => run(password, (backend, input) => backend.hashKeyed(input)),
    verify: (password: string, stored: string | null) => run(password, (backend, input) => backend.verifyKeyed(input, stored)),
  };
}
