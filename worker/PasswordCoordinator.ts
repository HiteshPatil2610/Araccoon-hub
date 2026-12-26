import { DurableObject } from 'cloudflare:workers';
import { hashKeyed, verifyKeyed, type PasswordWork } from './lib/passwordWork';

// A single named object runs each synchronous 19 MiB Argon2id operation in
// sequence. No storage, public fetch handler, or retained credential state.
export class PasswordCoordinator extends DurableObject<Env> implements PasswordWork {
  hashKeyed(input: string) {
    return hashKeyed(input);
  }

  verifyKeyed(input: string, stored: string | null) {
    return verifyKeyed(input, stored);
  }
}
