import { changeRoleSchema, inviteStaffSchema } from '../../shared/staff';
import { Hono } from 'hono';
import { z } from 'zod';
import { body, fail, limit, type AppEnv, type Ctx } from '../app';
import { createSession, requireOwner, revokeAllSessions, endSession } from '../auth/sessions';
import { audit } from '../lib/audit';
import { randomToken, sha256Hex } from '../lib/crypto';
import { PASSWORD_MAX, PASSWORD_MIN } from '../lib/password';
import { finishRegistration, issueRecoveryCodes, ownerProfile, registrationOptions } from './auth';
import type { AuditEntry, PasskeyInfo } from '../../shared/types';

export const adminSecurityRoutes = new Hono<AppEnv>();
const ownerId = (c: Ctx) => c.get('session')!.ownerId;

// ---- current owner (recovery sessions allowed so the UI can prompt for a passkey)
adminSecurityRoutes.get('/me', requireOwner({ access: 'self', allowRecoverySession: true }), async (c) => {
  const s = c.get('session')!;
  return c.json(await ownerProfile(c.get('db'), s.ownerId, s.needsPasskey));
});

adminSecurityRoutes.patch('/me', requireOwner({ access: 'self' }), async (c) => {
  const input = await body(c, z.strictObject({ displayName: z.string().trim().max(80) }));
  await c.get('db').query('UPDATE owners SET display_name = $2 WHERE id = $1', [ownerId(c), input.displayName]);
  return c.json(await ownerProfile(c.get('db'), ownerId(c), false));
});

// ---- passkeys
adminSecurityRoutes.get('/passkeys', requireOwner({ access: 'self', allowRecoverySession: true }), async (c) => {
  const { rows } = await c.get('db').query<{ id: string; name: string; created_at: Date; last_used_at: Date | null; backed_up: boolean }>(
    'SELECT id, name, created_at, last_used_at, backed_up FROM passkeys WHERE owner_id = $1 ORDER BY created_at', [ownerId(c)]
  );
  return c.json(rows.map((r): PasskeyInfo => ({
    id: r.id, name: r.name, createdAt: r.created_at.toISOString(), lastUsedAt: r.last_used_at?.toISOString() ?? null, backedUp: r.backed_up,
  })));
});

adminSecurityRoutes.post('/passkeys/options', requireOwner({ access: 'self', allowRecoverySession: true }), async (c) => {
  await limit(c, 'passkey-add', ownerId(c), 10, 900);
  const { rows } = await c.get('db').query<{ id: string; email: string; display_name: string }>(
    'SELECT id, email, display_name FROM owners WHERE id = $1', [ownerId(c)]
  );
  return c.json(await registrationOptions(c, rows[0]!, `owner:${ownerId(c)}`));
});

adminSecurityRoutes.post('/passkeys/verify', requireOwner({ access: 'self', allowRecoverySession: true }), async (c) => {
  await limit(c, 'passkey-add', ownerId(c), 10, 900);
  const input = await body(c, z.strictObject({ challengeId: z.uuid(), response: z.record(z.string(), z.unknown()), name: z.string().trim().max(60).default('Passkey') }));
  const session = c.get('session')!;
  await finishRegistration(c, input.challengeId, input.response, input.name, `owner:${session.ownerId}`);
  if (session.needsPasskey) {
    await revokeAllSessions(c.get('db'), session.ownerId);
    await createSession(c, session.ownerId);
  }
  await audit(c, 'security.passkey_added', 'success');
  return c.json({ ok: true }, 201);
});

adminSecurityRoutes.patch('/passkeys/:id', requireOwner({ access: 'self' }), async (c) => {
  const input = await body(c, z.strictObject({ name: z.string().trim().min(1).max(60) }));
  const { rowCount } = await c.get('db').query('UPDATE passkeys SET name = $3 WHERE id = $1 AND owner_id = $2', [c.req.param('id'), ownerId(c), input.name]);
  if (!rowCount) fail(404, 'Passkey not found.');
  return c.json({ ok: true });
});

adminSecurityRoutes.delete('/passkeys/:id', requireOwner({ access: 'self' }), async (c) => {
  const db = c.get('db');
  const result = await db.tx(async (t) => {
    await t.query('SELECT id FROM owners WHERE id = $1 FOR UPDATE', [ownerId(c)]);
    const { rows } = await t.query<{ n: string; has_password: boolean }>(
      `SELECT (SELECT count(*) FROM passkeys WHERE owner_id = $1) AS n,
              (SELECT password_hash IS NOT NULL FROM owners WHERE id = $1) AS has_password`, [ownerId(c)]
    );
    if (Number(rows[0]!.n) <= 1 && !rows[0]!.has_password) return 'last' as const;
    const del = await t.query('DELETE FROM passkeys WHERE id = $1 AND owner_id = $2', [c.req.param('id'), ownerId(c)]);
    return del.rowCount ? ('ok' as const) : ('missing' as const);
  });
  if (result === 'last') fail(409, 'You cannot remove your only sign-in method. Set a password or add another passkey first.');
  if (result === 'missing') fail(404, 'Passkey not found.');
  await audit(c, 'security.passkey_removed', 'success');
  return c.json({ ok: true });
});

// ---- password. Setting one needs the current password if one exists, except in a
// recovery-code session, where a new password completes recovery (like a new passkey).
adminSecurityRoutes.put('/password', requireOwner({ access: 'self', allowRecoverySession: true }), async (c) => {
  await limit(c, 'password-set', ownerId(c), 10, 900);
  const input = await body(c, z.strictObject({
    currentPassword: z.string().max(PASSWORD_MAX).optional(),
    newPassword: z.string().min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`).max(PASSWORD_MAX),
  }));
  const { passwords } = c.get('deps');
  const session = c.get('session')!;
  const db = c.get('db');
  const { rows } = await db.query<{ email: string; password_hash: string | null }>('SELECT email, password_hash FROM owners WHERE id = $1', [session.ownerId]);
  const owner = rows[0]!;
  if (input.newPassword.trim().toLowerCase() === owner.email) fail(400, 'Choose a password that is not your email address.');
  if (owner.password_hash && !session.needsPasskey) {
    if (!(await passwords.verify(input.currentPassword ?? '', owner.password_hash))) {
      await audit(c, 'security.password_changed', 'failure');
      fail(400, 'Your current password is incorrect.');
    }
  }
  const passwordHash = await passwords.hash(input.newPassword);
  await db.tx(async tx => {
    const updated = await tx.query(
      `UPDATE owners SET password_hash = $2, password_updated_at = now()
       WHERE id = $1 AND password_hash IS NOT DISTINCT FROM $3 AND disabled_at IS NULL`,
      [session.ownerId, passwordHash, owner.password_hash],
    );
    if (!updated.rowCount) fail(409, 'Your account changed. Sign in again.');
    await revokeAllSessions(tx, session.ownerId);
  });
  await createSession(c, session.ownerId);
  await audit(c, owner.password_hash ? 'security.password_changed' : 'security.password_set', 'success');
  return c.json(await ownerProfile(db, session.ownerId, false));
});

adminSecurityRoutes.delete('/password', requireOwner({ access: 'self' }), async (c) => {
  const db = c.get('db');
  const removed = await db.tx(async (t) => {
    await t.query('SELECT id FROM owners WHERE id = $1 FOR UPDATE', [ownerId(c)]);
    const { rows } = await t.query<{ n: string }>('SELECT count(*) AS n FROM passkeys WHERE owner_id = $1', [ownerId(c)]);
    if (Number(rows[0]!.n) === 0) return false;
    await t.query('UPDATE owners SET password_hash = NULL, password_updated_at = now() WHERE id = $1', [ownerId(c)]);
    return true;
  });
  if (!removed) fail(409, 'Add a passkey before removing your password, or you would be locked out.');
  await audit(c, 'security.password_removed', 'success');
  return c.json(await ownerProfile(db, ownerId(c), false));
});

// ---- recovery codes (old set is invalidated; new codes are shown once)
adminSecurityRoutes.post('/recovery-codes', requireOwner({ access: 'self' }), async (c) => {
  await limit(c, 'recovery-regen', ownerId(c), 5, 3600);
  const codes = await issueRecoveryCodes(c, ownerId(c));
  await audit(c, 'security.recovery_codes_regenerated', 'success');
  return c.json({ recoveryCodes: codes });
});

adminSecurityRoutes.get('/recovery-codes/status', requireOwner({ access: 'self' }), async (c) => {
  const { rows } = await c.get('db').query<{ total: string; unused: string }>(
    'SELECT count(*) AS total, count(*) FILTER (WHERE used_at IS NULL) AS unused FROM recovery_codes WHERE owner_id = $1', [ownerId(c)]
  );
  return c.json({ total: Number(rows[0]!.total), unused: Number(rows[0]!.unused) });
});

// ---- sessions
adminSecurityRoutes.get('/sessions', requireOwner({ access: 'self' }), async (c) => {
  const { rows } = await c.get('db').query<{ id_hash: string; created_at: Date; last_seen_at: Date; user_agent: string | null }>(
    `SELECT id_hash, created_at, last_seen_at, user_agent FROM sessions
      WHERE owner_id = $1 AND revoked_at IS NULL AND expires_at > now() ORDER BY last_seen_at DESC`, [ownerId(c)]
  );
  const current = c.get('session')!.idHash;
  return c.json(rows.map(r => ({
    id: r.id_hash.slice(0, 16), current: r.id_hash === current, createdAt: r.created_at.toISOString(),
    lastSeenAt: r.last_seen_at.toISOString(), userAgent: r.user_agent,
  })));
});

adminSecurityRoutes.delete('/sessions/:id', requireOwner({ access: 'self' }), async (c) => {
  const prefix = c.req.param('id');
  if (!/^[0-9a-f]{16}$/.test(prefix)) fail(400, 'Invalid session id.');
  const { rowCount } = await c.get('db').query(
    `UPDATE sessions SET revoked_at = now() WHERE owner_id = $1 AND left(id_hash, 16) = $2 AND revoked_at IS NULL`, [ownerId(c), prefix]
  );
  if (!rowCount) fail(404, 'Session not found.');
  await audit(c, 'security.session_revoked', 'success');
  return c.json({ ok: true });
});

adminSecurityRoutes.post('/sessions/revoke-others', requireOwner({ access: 'self' }), async (c) => {
  const n = await revokeAllSessions(c.get('db'), ownerId(c), c.get('session')!.idHash);
  await audit(c, 'security.sessions_revoked', 'success', `${n}`);
  return c.json({ revoked: n });
});

// ---- staff administration
adminSecurityRoutes.get('/owners', requireOwner(), async (c) => {
  const { rows } = await c.get('db').query<{ id: string; role: string; email: string; display_name: string; disabled_at: Date | null; created_at: Date; passkeys: string }>(
    `SELECT o.id, o.role, o.email, o.display_name, o.disabled_at, o.created_at, count(p.id) AS passkeys
       FROM owners o LEFT JOIN passkeys p ON p.owner_id = o.id GROUP BY o.id ORDER BY o.created_at`
  );
  return c.json(rows.map(r => ({
    id: r.id, role: r.role, email: r.email, displayName: r.display_name, disabled: r.disabled_at !== null,
    createdAt: r.created_at.toISOString(), passkeys: Number(r.passkeys), you: r.id === ownerId(c),
  })));
});

adminSecurityRoutes.post('/owners/invite', requireOwner(), async (c) => {
  await limit(c, 'invite-create', ownerId(c), 10, 3600);
  const input = await body(c, inviteStaffSchema);
  const existing = await c.get('db').query(
    `SELECT 1 FROM owners WHERE email = $1 AND (disabled_at IS NOT NULL OR password_hash IS NOT NULL
      OR EXISTS (SELECT 1 FROM passkeys WHERE owner_id = owners.id))`, [input.email],
  );
  if (existing.rowCount) fail(409, 'This account already exists. Manage it in Staff access.');
  const token = randomToken(32);
  await c.get('db').query(
    `INSERT INTO owner_invites (token_hash, email, created_by, role, expires_at) VALUES ($1, $2, $3, $4, now() + interval '48 hours')`,
    [await sha256Hex(token), input.email, ownerId(c), input.role]
  );
  await audit(c, 'security.owner_invited', 'success');
  const origin = new URL(c.get('deps').config.passkey.origin).origin;
  return c.json({ inviteUrl: `${origin}/admin/invite#${token}`, expiresInHours: 48 }, 201);
});

// Serialize cross-admin changes and recheck the actor under the lock. Two admins
// cannot simultaneously remove one another and leave the site without an admin.
async function changeAccess(c: Ctx, target: string, role?: 'admin' | 'editor' | 'viewer') {
  if (target === ownerId(c)) fail(400, 'You cannot change your own access.');
  await limit(c, 'staff-access', ownerId(c), 20, 900);
  await c.get('db').tx(async db => {
    await db.query('SELECT pg_advisory_xact_lock($1)', [4204201339]);
    const actor = await db.query("SELECT 1 FROM owners WHERE id = $1 AND role = 'admin' AND disabled_at IS NULL", [ownerId(c)]);
    if (!actor.rowCount) fail(403, 'Admin access required.');
    const result = role
      ? await db.query('UPDATE owners SET role = $2 WHERE id = $1 AND disabled_at IS NULL', [target, role])
      : await db.query('UPDATE owners SET disabled_at = now() WHERE id = $1 AND disabled_at IS NULL', [target]);
    if (!result.rowCount) fail(404, 'Owner not found or disabled.');
    await revokeAllSessions(db, target);
    await db.query('UPDATE owner_invites SET used_at = now() WHERE created_by = $1 AND used_at IS NULL', [target]);
  });
  await audit(c, role ? 'security.role_changed' : 'security.owner_disabled', 'success', role ? target + ':' + role : target);
}

adminSecurityRoutes.patch('/owners/:id/role', requireOwner(), async c => {
  const { role } = await body(c, changeRoleSchema);
  await changeAccess(c, z.uuid().parse(c.req.param('id')), role);
  return c.json({ ok: true });
});

adminSecurityRoutes.post('/owners/:id/disable', requireOwner(), async (c) => {
  await changeAccess(c, z.uuid().parse(c.req.param('id')));
  return c.json({ ok: true });
});

adminSecurityRoutes.post('/owners/:id/enable', requireOwner(), async (c) => {
  const { rowCount } = await c.get('db').query('UPDATE owners SET disabled_at = NULL WHERE id = $1 AND disabled_at IS NOT NULL', [z.uuid().parse(c.req.param('id'))]);
  if (!rowCount) fail(404, 'Owner not found or not disabled.');
  await audit(c, 'security.owner_enabled', 'success', c.req.param('id'));
  return c.json({ ok: true });
});

// ---- activity log
adminSecurityRoutes.get('/activity', requireOwner(), async (c) => {
  const q = z.object({ before: z.coerce.number().int().positive().optional(), limit: z.coerce.number().int().min(1).max(200).default(50) }).parse(c.req.query());
  const { rows } = await c.get('db').query<{ id: string; occurred_at: Date; actor: string | null; action: string; target: string | null; result: 'success' | 'failure' }>(
    `SELECT a.id, a.occurred_at, coalesce(nullif(o.display_name, ''), o.email) AS actor, a.action, a.target, a.result
       FROM audit_events a LEFT JOIN owners o ON o.id = a.actor_id
      WHERE ($1::bigint IS NULL OR a.id < $1) ORDER BY a.id DESC LIMIT $2`, [q.before ?? null, q.limit]
  );
  return c.json(rows.map((r): AuditEntry => ({
    id: String(r.id), occurredAt: r.occurred_at.toISOString(), actor: r.actor, action: r.action, target: r.target, result: r.result,
  })));
});

adminSecurityRoutes.post('/logout', requireOwner({ access: 'self', allowRecoverySession: true }), async (c) => {
  await endSession(c);
  return c.json({ ok: true });
});
