import { createOnce } from '../lib/idempotency';
import { readPhoto } from '../lib/imageUpload';
import { catalogPage } from './catalogPage';
import { Hono } from 'hono';
import { z } from 'zod';
import { ApiError, body, fail, limit, type AppEnv, type Ctx } from '../app';
import { requireOwner } from '../auth/sessions';
import { audit } from '../lib/audit';
import { releaseImage, releaseImages } from '../lib/releaseImage';
import { getProduct, insertProduct, listProducts, nextProductVersion, toProduct, updateProduct } from '../repo/products';
import { bulkActionSchema, productInputSchema, productPatchSchema, type ProductPatch } from '../../shared/schemas';
import { prepareAffiliateLink } from '../lib/affiliateLinks';
import { enqueueListings } from '../lib/jobs';

export const adminProductRoutes = new Hono<AppEnv>();
adminProductRoutes.use('*', requireOwner({ access: 'content' }));

const ownerKey = (c: Ctx) => c.get('session')!.ownerId;

/** Server-only checks on top of the shared schema: trusted link + image origin. */
async function checkProduct(c: Ctx, input: ProductPatch, current?: NonNullable<Awaited<ReturnType<typeof getProduct>>>): Promise<ProductPatch> {
  const { config, images } = c.get('deps');
  const out = { ...input };
  if (input.affiliateUrl !== undefined || (current && (input.affiliateTag !== undefined || input.subId !== undefined))) {
    const tag = input.affiliateTag !== undefined ? input.affiliateTag : current?.affiliate_tag;
    const subId = input.subId !== undefined ? input.subId : current?.sub_id;
    let url: string | null;
    try {
      url = await prepareAffiliateLink(input.affiliateUrl ?? current!.affiliate_url, config, tag, subId);
    } catch (error) {
      if (error instanceof ApiError) throw new ApiError(error.status, error.message, { affiliateUrl: error.fields?.url || error.message });
      throw error;
    }
    if (!url) {
      fail(400, 'Please check the highlighted fields.', {
        affiliateUrl: `Use an https link on: ${config.allowedHosts.join(', ')}.`,
      });
    }
    out.affiliateUrl = url;
  }
  if (input.imagePublicId) {
    if (!input.imageUrl || !images.isOwnImage(input.imageUrl, input.imagePublicId)) {
      fail(400, 'Please check the highlighted fields.', { imageUrl: 'The uploaded image could not be verified. Upload it again.' });
    }
    out.imageUrl = images.deliveryUrl(input.imagePublicId);
  }
  return out;
}

const listQuery = z.object({
  ...catalogPage,
  pageSize: catalogPage.pageSize.default(50),
  status: z.enum(['all', 'draft', 'published', 'archived']).default('all'),
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(60).optional(),
});

adminProductRoutes.get('/', async (c) => {
  const q = listQuery.parse(c.req.query());
  const rows = await listProducts(c.get('db'), {
    limit: q.pageSize + 1, offset: (q.page - 1) * q.pageSize,
    statuses: q.status === 'all' ? ['draft', 'published', 'archived'] : [q.status],
    search: q.search || undefined,
    category: q.category || undefined,
  });
  const { allowedHosts } = c.get('deps').config;
  c.header('X-Has-More', String(rows.length > q.pageSize));
  return c.json(rows.slice(0, q.pageSize).map(r => toProduct(r, allowedHosts)));
});

adminProductRoutes.post('/', async (c) => {
  await limit(c, 'owner-write', ownerKey(c), 60, 60);
  const input = productInputSchema.parse(await checkProduct(c, productInputSchema.parse(await body(c, z.unknown()))));
  const row = await createOnce(c, 'product.create', input, db => insertProduct(db, input), getProduct);
  return c.json(toProduct(row, c.get('deps').config.allowedHosts), 201);
});

const editSchema = productPatchSchema.extend({ expectedUpdatedAt: z.iso.datetime().optional() });

adminProductRoutes.patch('/:id', async (c) => {
  await limit(c, 'owner-write', ownerKey(c), 60, 60);
  const before = await getProduct(c.get('db'), c.req.param('id'));
  if (!before) fail(404, 'Product not found.');
  const { expectedUpdatedAt, ...input } = await body(c, editSchema);
  const conflict = 'This product changed since you opened it. Copy your edits, then close the editor, reload Products and reopen it.';
  if (expectedUpdatedAt && Date.parse(expectedUpdatedAt) !== before.updated_at.getTime()) fail(409, conflict);
  const patch = await checkProduct(c, input, before);
  const row = await updateProduct(c.get('db'), before.id, patch, before.updated_at);
  if (!row) fail(409, conflict);
  if (before.image_public_id && before.image_public_id !== row.image_public_id) await releaseImage(c, before.image_public_id);
  await audit(c, 'product.update', 'success', before.id);
  return c.json(toProduct(row, c.get('deps').config.allowedHosts));
});

// Runs one batch of the listing check now (the daily job does the same); a few runs cover a small catalog.
adminProductRoutes.post('/check-links', async (c) => {
  await limit(c, 'link-check', ownerKey(c), 6, 3600);
  const publish = c.get('deps').publish;
  if (!publish) fail(503, 'Listing checks are unavailable.');
  const queued = await enqueueListings(c.get('db'), publish).catch(() => fail(503, 'Could not queue listing checks.'));
  await audit(c, 'product.links_queued', 'success');
  return c.json({ queued }, 202);
});

adminProductRoutes.post('/:id/duplicate', async (c) => {
  await limit(c, 'owner-write', ownerKey(c), 60, 60);
  const src = await getProduct(c.get('db'), c.req.param('id'));
  if (!src) fail(404, 'Product not found.');
  const row = await createOnce(c, 'product.duplicate', { id: src.id }, db => insertProduct(db, {
    title: `${src.title.slice(0, 190)} (copy)`, description: src.description, category: src.category,
    rating: Number(src.rating), reviewCount: src.review_count, imageUrl: src.image_url, imagePublicId: src.image_public_id, imageFit: src.image_fit,
    affiliateUrl: src.affiliate_url, affiliateTag: src.affiliate_tag, subId: src.sub_id, badge: src.badge, pickNote: src.pick_note,
    brand: src.brand, productType: src.product_type, tier: src.tier, specs: src.specs,
    // A copy is usually another listing or variant, so its price must be checked afresh.
    priceInr: null, featured: false, status: 'draft', sortOrder: src.sort_order,
  }), getProduct);
  return c.json(toProduct(row, c.get('deps').config.allowedHosts), 201);
});

adminProductRoutes.delete('/:id', async (c) => {
  await limit(c, 'owner-write', ownerKey(c), 60, 60);
  const { rows } = await c.get('db').query<{ id: string; image_public_id: string | null }>(
    'DELETE FROM products WHERE id = $1 RETURNING id, image_public_id', [z.uuid().parse(c.req.param('id'))]
  );
  if (!rows[0]) fail(404, 'Product not found.');
  await releaseImage(c, rows[0].image_public_id);
  await audit(c, 'product.delete', 'success', rows[0].id);
  return c.json({ ok: true });
});

adminProductRoutes.post('/bulk', async (c) => {
  await limit(c, 'owner-write', ownerKey(c), 60, 60);
  const { ids, action } = await body(c, bulkActionSchema);
  const db = c.get('db');
  let affected = 0;
  if (action === 'delete') {
    const { rows } = await db.query<{ image_public_id: string | null }>(
      'DELETE FROM products WHERE id = ANY($1) RETURNING image_public_id', [ids]
    );
    affected = rows.length;
    await releaseImages(c, rows.map(row => row.image_public_id));
  } else {
    const set = {
      publish: "status = 'published'", draft: "status = 'draft'", archive: "status = 'archived'",
      feature: 'featured = true', unfeature: 'featured = false',
    }[action];
    affected = (await db.query(`UPDATE products SET ${set}, updated_at = ${nextProductVersion} WHERE id = ANY($1)`, [ids])).rowCount;
  }
  await audit(c, `product.bulk_${action}`, 'success', `${affected} product(s)`);
  return c.json({ affected });
});

adminProductRoutes.post('/images/upload', async (c) => {
  await limit(c, 'upload', ownerKey(c), 30, 60);
  const { images } = c.get('deps');
  if (!images.configured) fail(503, 'Image uploads are not configured yet.');
  const file = await readPhoto(c.req.raw, c.get('deadline'));
  const publicId = await images.upload(file).catch(() => null);
  if (!publicId) fail(502, 'The image service could not save this photo. Try again.');
  await audit(c, 'product.image_uploaded', 'success', publicId);
  return c.json({ publicId, url: images.deliveryUrl(publicId) }, 201);
});
