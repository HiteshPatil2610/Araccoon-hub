import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { Resend } from 'resend';
import { globalSetup, globalTeardown } from '../tests/support/globalPostgres';
import { createTestContext, type TestContext } from '../tests/support/testApp';

type Preview = {
  from: 'Raccoon Hub <onboarding@resend.dev>';
  to: ['delivered@resend.dev'];
  template: { id: string; variables: Record<string, string> };
  idempotencyKey: string;
};

// The simulator must never see the invitation link, account address or recovery codes.
export async function previewMessages(ctx: TestContext): Promise<Preview[]> {
  const { browser } = await ctx.setupOwner();
  const role = 'editor';
  const invitation = await browser.post('/api/admin/owners/invite', { email: 'staff@example.test', role });
  if (invitation.status !== 201 || invitation.body.expiresInHours !== 48) throw new Error('Test invitation failed.');
  const security = await browser.post('/api/admin/recovery-codes');
  if (security.status !== 200 || security.body.recoveryCodes?.length !== 10) throw new Error('Test code regeneration failed.');

  const create = (id: string, variables: Record<string, string>): Preview => ({
    from: 'Raccoon Hub <onboarding@resend.dev>',
    to: ['delivered@resend.dev'],
    template: { id, variables },
    idempotencyKey: id + '/' + randomUUID(),
  });
  return [
    create('rh-test-staff-invite', { ROLE: role, HOURS: String(invitation.body.expiresInHours) }),
    create('rh-test-security', { NOTICE: 'New recovery codes were generated for your test account.' }),
  ];
}

export async function verifySend(message: Preview, send: (message: Preview) => Promise<string>) {
  const id = await send(message);
  if (!id || await send(message) !== id) throw new Error('Resend did not confirm a single email ID.');
  return id;
}

async function main() {
  const liveTest = process.argv.includes('--send');
  // Use a separate sending-only test key. Never pick up setup credentials automatically.
  const key = process.env.RESEND_TEST_SENDING_KEY;
  if (liveTest && !key) throw new Error('Set RESEND_TEST_SENDING_KEY for an explicit simulator send.');
  if (process.env.TEST_DATABASE_ADMIN_URL) throw new Error('Email previews require a fresh disposable cluster.');
  process.env.REQUIRE_INTEGRATION_TESTS = '1';
  let messages: Preview[];
  try {
    await globalSetup();
    const ctx = await createTestContext();
    try { messages = await previewMessages(ctx); }
    finally { await ctx.close(); }
  } finally { await globalTeardown(); }

  if (!liveTest) {
    console.log(JSON.stringify(messages));
    return;
  }
  const resend = new Resend(key);
  for (const message of messages) {
    const id = await verifySend(message, async ({ idempotencyKey, ...payload }) => {
      const { data, error } = await resend.emails.send(payload, { idempotencyKey, signal: AbortSignal.timeout(10000) });
      if (error || !data) throw new Error('Resend simulator send failed. Check the sending key and template status.');
      return data.id;
    });
    console.info({ event: 'email.preview', template: message.template.id, id });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
