import { Hono } from 'hono';
import { body, fail, ipKey, limit, type AppEnv, type Ctx } from '../app';
import { requireOwner } from '../auth/sessions';
import { audit } from '../lib/audit';
import { releaseImage } from '../lib/releaseImage';
import { UnknownProductError } from '../repo/collections';
import { deleteSetup, getSetup, insertSetup, listPublicSetups, listSetups, orderSetups, updateSetup } from '../repo/setups';
import { setupInputSchema, setupOrderSchema, type SetupInput } from '../../shared/setupSchema';

// Visitors: published setups. Finds are named by id only; the catalog carries their public details.
export const publicSetupRoutes = new Hono<AppEnv>();

publicSetupRoutes.get('/', async (c) => {
  await limit(c, 'catalog', ipKey(c), 300, 60, true);
  const list = await listPublicSetups(c.get('db'));
  c.header('Cache-Control', 'public, max-age=30');
  return c.json(list.map(({ updatedAt: _updatedAt, ...setup }) => setup));
});

export const adminSetupRoutes = new Hono<AppEnv>();
adminSetupRoutes.use('*', requireOwner({ access: 'content' }));

const ownerKey = (c: Ctx) => c.get('session')!.ownerId;

/** Uploaded photos must come from this site's own image folder, as for products. */
async function readSetup(c: Ctx): Promise<SetupInput> {
  const input = await body(c, setupInputSchema) as SetupInput;
  if (!input.photoUrl) return { ...input, photoPublicId: null };
  if (!input.photoPublicId) return input;
  const { images } = c.get('deps');
  if (!images.isOwnImage(input.photoUrl, input.photoPublicId)) fail(400, 'Please check the highlighted fields.', { photoUrl: 'The uploaded photo could not be verified. Upload it again.' });
  return { ...input, photoUrl: images.deliveryUrl(input.photoPublicId, 2000) };
}

async function withKnownProducts<T>(write: () => Promise<T>): Promise<T> {
  try {
    return await write();
  } catch (err) {
    if (err instanceof UnknownProductError) fail(400, 'Please check the highlighted fields.', { items: 'One of the chosen finds no longer exists. Reload and try again.' });
    throw err;
  }
}

adminSetupRoutes.get('/', async (c) => c.json(await listSetups(c.get('db'))));

adminSetupRoutes.post('/', async (c) => {
  await limit(c, 'owner-write', ownerKey(c), 60, 60);
  const input = await readSetup(c);
  const created = await withKnownProducts(() => insertSetup(c.get('db'), input));
  await audit(c, 'setup.create', 'success', created.id);
  return c.json(created, 201);
});

adminSetupRoutes.post('/order', async (c) => {
  await limit(c, 'owner-write', ownerKey(c), 60, 60);
  const { ids } = await body(c, setupOrderSchema);
  await orderSetups(c.get('db'), ids);
  await audit(c, 'setup.order', 'success');
  return c.json(await listSetups(c.get('db')));
});

adminSetupRoutes.put('/:id', async (c) => {
  await limit(c, 'owner-write', ownerKey(c), 60, 60);
  const before = await getSetup(c.get('db'), c.req.param('id'));
  if (!before) fail(404, 'Setup not found.');
  const input = await readSetup(c);
  const updated = await withKnownProducts(() => updateSetup(c.get('db'), before.id, input));
  if (!updated) fail(404, 'Setup not found.');
  if (before.photoPublicId !== updated.photoPublicId) await releaseImage(c, before.photoPublicId);
  await audit(c, 'setup.update', 'success', before.id);
  return c.json(updated);
});

adminSetupRoutes.delete('/:id', async (c) => {
  await limit(c, 'owner-write', ownerKey(c), 60, 60);
  const before = await getSetup(c.get('db'), c.req.param('id'));
  if (!before || !(await deleteSetup(c.get('db'), before.id))) fail(404, 'Setup not found.');
  await releaseImage(c, before.photoPublicId);
  await audit(c, 'setup.delete', 'success', before.id);
  return c.json({ ok: true });
});
