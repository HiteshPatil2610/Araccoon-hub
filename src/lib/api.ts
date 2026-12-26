import type { UsageSnapshot } from '../../shared/usage';
// The single HTTP boundary for the React app. Owner auth is an HttpOnly cookie
// (sent automatically, unreadable from JS); nothing secret lives in storage.
import type { AnalyticsSummary, AuditEntry, OwnerProfile, PasskeyInfo, Product, PublicProduct } from '../../shared/types';
import type { ProductInput, ProductPatch } from '../../shared/schemas';
import type { SiteText, SiteTextPatch, SiteTextState } from '../../shared/siteText';
import type { Collection, CollectionInput, CollectionPatch, CollectionSummary, PublicCollection } from '../../shared/collections';
import type { PublicSetup, Setup } from '../../shared/setups';
import type { SetupInput } from '../../shared/setupSchema';
import type { ProductImportRequest, ProductImportPreview, OwnerContentSource } from '../../shared/productImport';

export class HttpError extends Error {
  constructor(public status: number, message: string, public fields: Record<string, string> = {}, public correlationId?: string) {
    super(message);
  }
}

export const SESSION_EXPIRED_EVENT = 'araccoon:session-expired';

async function request<T>(method: string, path: string, body?: unknown, opts: { onHeaders?: (headers: Headers) => void; signal?: AbortSignal; timeoutMs?: number; key?: string } = {}): Promise<T> {
  const deadline = AbortSignal.timeout(opts.timeoutMs ?? 15_000);
  const signal = opts.signal ? AbortSignal.any([opts.signal, deadline]) : deadline;
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: body === undefined ? undefined : {
        'Content-Type': 'application/json', ...(opts.key ? { 'Idempotency-Key': opts.key } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      throw new HttpError(0, 'The request timed out. Check your connection and try again.');
    }
    throw new HttpError(0, 'Network error. Check your connection and try again.');
  }
  if (res.status === 401 && path.startsWith('/api/admin/')) {
    window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
  }
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string; fields?: Record<string, string>; correlationId?: string };
    const retry = res.headers.get('retry-after');
    const msg = res.status === 429 && retry ? `${data.error ?? 'Too many requests.'} Try again in ${retry}s.` : data.error ?? `Request failed (${res.status}).`;
    throw new HttpError(res.status, msg, data.fields ?? {}, data.correlationId);
  }
  opts.onHeaders?.(res.headers);
  if (res.status === 204) return undefined as T;
  const type = res.headers.get('content-type') ?? '';
  return (type.includes('application/json') ? res.json() : res.text()) as Promise<T>;
}

async function productPage<T>(path: string, params: URLSearchParams, page: number, size: number) {
  params.set('pageSize', String(size));
  params.set('page', String(page));
  let more: string | null = null;
  const rows = await request<T[]>('GET', `${path}?${params}`, undefined, {
    onHeaders: headers => { more = headers.get('X-Has-More'); },
  });
  return { rows, more: more === null ? rows.length === size : more === 'true' };
}

// Filters, saved lists and surprise picks use the whole catalog. Bound each
// transfer and ignore duplicates if an edit moves a row between requests.
async function catalog<T extends { id: string }>(path: string, params: URLSearchParams): Promise<T[]> {
  const products = new Map<string, T>();
  for (let page = 1; ; page++) {
    const { rows, more } = await productPage<T>(path, params, page, 100);
    for (const row of rows) products.set(row.id, row);
    if (!more) return [...products.values()];
  }
}

type Options = { challengeId: string; options: any };
export interface AuthState { owner: OwnerProfile | null; setupOpen: boolean; turnstileSiteKey: string | null; devLogin: boolean }
export interface OwnerRow { role: OwnerProfile['role']; id: string; email: string; displayName: string; disabled: boolean; createdAt: string; passkeys: number; you: boolean }
export interface SessionRow { id: string; current: boolean; createdAt: string; lastSeenAt: string; userAgent: string | null }
export interface ConversionRow { id: string; productId: string | null; productTitle: string; occurredAt: string; source: 'manual' | 'webhook'; amountCents: number | null; note: string | null }

export const api = {
  // ---- public storefront
  browsePage: (page: number) => productPage<PublicProduct>('/api/products', new URLSearchParams(), page, 24),
  products: (q: { category?: string; search?: string } = {}) => {
    const p = new URLSearchParams();
    if (q.category && q.category !== 'All') p.set('category', q.category);
    if (q.search) p.set('search', q.search);
    return catalog<PublicProduct>('/api/products', p);
  },
  collections: () => request<CollectionSummary[]>('GET', '/api/collections', undefined, { timeoutMs: 5000 }),
  setups: () => request<PublicSetup[]>('GET', '/api/setups', undefined, { timeoutMs: 8000 }),
  collection: (slug: string) => request<PublicCollection>('GET', `/api/collections/${encodeURIComponent(slug)}`),
  stats: () => request<{ clicksToday: number }>('GET', '/api/stats', undefined, { timeoutMs: 5000 }),
  track: (b: { productId: string; clickKey: string; utmSource?: string; utmMedium?: string; referrer?: string }) =>
    request<{ clickId: string; destinationUrl: string }>('POST', '/api/track', b, { timeoutMs: 4000 }),
  siteText: () => request<SiteText>('GET', '/api/site-text', undefined, { timeoutMs: 5000 }),
  redirectUrl: (productId: string, clickKey: string, source = 'storefront') =>
    `/r/${productId}?ck=${clickKey}&utm_source=${encodeURIComponent(source)}&utm_medium=fallback`,

  // ---- auth
  authState: () => request<AuthState>('GET', '/api/auth/state'),
  setupOptions: (b: { email: string; setupToken: string; turnstileToken?: string }) => request<Options>('POST', '/api/auth/setup/options', b),
  setupVerify: (b: { challengeId: string; response: unknown; name: string }) => request<{ owner: OwnerProfile; recoveryCodes: string[] }>('POST', '/api/auth/setup/verify', b),
  inviteOptions: (b: { token: string; turnstileToken?: string }) => request<Options>('POST', '/api/auth/invite/options', b),
  inviteVerify: (b: { token: string; challengeId: string; response: unknown; name: string }) => request<{ owner: OwnerProfile; recoveryCodes: string[] }>('POST', '/api/auth/invite/verify', b),
  loginOptions: (b: { turnstileToken?: string }) => request<Options>('POST', '/api/auth/login/options', b),
  loginVerify: (b: { challengeId: string; response: unknown }) => request<{ owner: OwnerProfile }>('POST', '/api/auth/login/verify', b),
  setupPassword: (b: { email: string; setupToken: string; password: string; turnstileToken?: string }) => request<{ owner: OwnerProfile; recoveryCodes: string[] }>('POST', '/api/auth/setup/password', b),
  passwordLogin:(b: { email: string; password: string; turnstileToken?: string }) => request<{ owner: OwnerProfile }>('POST', '/api/auth/password-login', b),
  recover: (b: { email: string; code: string; turnstileToken?: string }) => request<{ owner: OwnerProfile }>('POST', '/api/auth/recover', b),
  devLogin: (token: string) => request<{ owner: OwnerProfile }>('POST', '/api/auth/dev-login', { token }),
  logout: () => request<{ ok: true }>('POST', '/api/auth/logout', {}),

  // ---- owner: products
  adminProducts: (q: { status?: string; search?: string } = {}) => {
    const p = new URLSearchParams();
    if (q.status && q.status !== 'all') p.set('status', q.status);
    if (q.search) p.set('search', q.search);
    return catalog<Product>('/api/admin/products', p);
  },
  createProduct: (b: ProductInput, key: string) => request<Product>('POST', '/api/admin/products', b, { key }),
  previewProductImport: async (b: ProductImportRequest, signal: AbortSignal): Promise<ProductImportPreview> => {
    const response = await request<unknown>('POST', '/api/admin/product-imports/preview', b, { signal });
    const { productImportPreviewSchema } = await import('../../shared/productImport');
    const parsed = productImportPreviewSchema.safeParse(response);
    if (!parsed.success) throw new HttpError(502, 'The server returned an incomplete product preview. Please try again.');
    return parsed.data;
  },
  createAssistedDraft: (product: ProductInput, source: OwnerContentSource) => request<Product>('POST', '/api/admin/product-imports/draft', { product, source }),
  updateProduct: (product: Product, patch: ProductPatch) => request<Product>('PATCH', `/api/admin/products/${product.id}`, { ...patch, expectedUpdatedAt: product.updatedAt }),
  deleteProduct: (id: string) => request<{ ok: true }>('DELETE', `/api/admin/products/${id}`, {}),
  duplicateProduct: (id: string, key: string) => request<Product>('POST', `/api/admin/products/${id}/duplicate`, {}, { key }),
  bulkProducts: (ids: string[], action: 'publish' | 'draft' | 'archive' | 'feature' | 'unfeature' | 'delete') =>
    request<{ affected: number }>('POST', '/api/admin/products/bulk', { ids, action }),
  checkProductLinks: () => request<{ queued: number }>('POST', '/api/admin/products/check-links', {}),
  uploadImage: (file: File, onProgress: (pct: number) => void) => new Promise<{ url: string; publicId: string }>((resolve, reject) => {
    // XHR exposes real transfer progress for the file upload.
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/admin/products/images/upload');
    xhr.timeout = 60_000;
    xhr.responseType = 'json';
    xhr.upload.onprogress = e => e.lengthComputable && onProgress(Math.round(e.loaded / e.total * 100));
    xhr.onload = () => {
      if (xhr.status === 401) window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
      if (xhr.status === 201 && xhr.response?.url && xhr.response?.publicId) resolve(xhr.response);
      else reject(new HttpError(xhr.status, xhr.response?.error ?? 'The upload failed. Try again.'));
    };
    xhr.ontimeout = () => reject(new Error('Upload timed out. Select the image again to retry.'));
    xhr.onerror = () => reject(new Error('Upload failed. Check your connection and try again.'));
    xhr.send(file);
  }),

  // ---- owner: collections
  adminCollections: () => request<Collection[]>('GET', '/api/admin/collections'),
  createCollection: (b: CollectionInput) => request<Collection>('POST', '/api/admin/collections', b),
  updateCollection: (id: string, b: CollectionPatch) => request<Collection>('PATCH', `/api/admin/collections/${id}`, b),
  deleteCollection: (id: string) => request<{ ok: true }>('DELETE', `/api/admin/collections/${id}`, {}),

  // ---- owner: setups
  adminSetups: () => request<Setup[]>('GET', '/api/admin/setups'),
  createSetup: (b: SetupInput) => request<Setup>('POST', '/api/admin/setups', b),
  updateSetup: (id: string, b: SetupInput) => request<Setup>('PUT', `/api/admin/setups/${id}`, b),
  orderSetups: (ids: string[]) => request<Setup[]>('POST', '/api/admin/setups/order', { ids }),
  deleteSetup: (id: string) => request<{ ok: true }>('DELETE', `/api/admin/setups/${id}`, {}),

  // ---- owner: site text
  adminSiteText: () => request<SiteTextState>('GET', '/api/admin/site-text'),
  updateSiteText: (b: SiteTextPatch) => request<SiteTextState>('PUT', '/api/admin/site-text', b),

  // ---- owner: analytics
  usage: () => request<UsageSnapshot>('GET', '/api/admin/analytics/usage'),
  analytics: (days: number) => request<AnalyticsSummary>('GET', `/api/admin/analytics?days=${days}`),
  exportCsv: async (days: number, through: string) => {
    const res = await fetch(`/api/admin/analytics/export?days=${days}&through=${encodeURIComponent(through)}`, { credentials: 'same-origin', signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new HttpError(res.status, 'Export failed.');
    const name = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? `araccoon_clicks_${days}d.csv`;
    return { blob: await res.blob(), name, truncated: res.headers.get('x-export-truncated') === 'true' };
  },
  conversions: () => request<ConversionRow[]>('GET', '/api/admin/analytics/conversions'),
  addConversion: (b: { productId: string; amountCents?: number; note?: string; reportDay?: string }, key: string) => request<{ id: string }>('POST', '/api/admin/analytics/conversions', b, { key }),
  deleteConversion: (id: string) => request<{ ok: true }>('DELETE', `/api/admin/analytics/conversions/${id}`, {}),
  resetAnalytics: () => request<{ ok: true }>('POST', '/api/admin/analytics/reset', { confirm: 'RESET' }),

  // ---- owner: account & security
  me: () => request<OwnerProfile>('GET', '/api/admin/me'),
  updateMe: (displayName: string) => request<OwnerProfile>('PATCH', '/api/admin/me', { displayName }),
  setPassword: (b: { currentPassword?: string; newPassword: string }) => request<OwnerProfile>('PUT', '/api/admin/password', b),
  removePassword: () => request<OwnerProfile>('DELETE', '/api/admin/password', {}),
  passkeys: () => request<PasskeyInfo[]>('GET', '/api/admin/passkeys'),
  passkeyOptions: () => request<Options>('POST', '/api/admin/passkeys/options', {}),
  passkeyVerify: (b: { challengeId: string; response: unknown; name: string }) => request<{ ok: true }>('POST', '/api/admin/passkeys/verify', b),
  renamePasskey: (id: string, name: string) => request<{ ok: true }>('PATCH', `/api/admin/passkeys/${encodeURIComponent(id)}`, { name }),
  deletePasskey: (id: string) => request<{ ok: true }>('DELETE', `/api/admin/passkeys/${encodeURIComponent(id)}`, {}),
  recoveryStatus: () => request<{ total: number; unused: number }>('GET', '/api/admin/recovery-codes/status'),
  regenerateRecoveryCodes: () => request<{ recoveryCodes: string[] }>('POST', '/api/admin/recovery-codes', {}),
  sessions: () => request<SessionRow[]>('GET', '/api/admin/sessions'),
  revokeSession: (id: string) => request<{ ok: true }>('DELETE', `/api/admin/sessions/${id}`, {}),
  revokeOtherSessions: () => request<{ revoked: number }>('POST', '/api/admin/sessions/revoke-others', {}),
  owners: () => request<OwnerRow[]>('GET', '/api/admin/owners'),
  inviteOwner: (email: string, role: 'editor' | 'viewer') => request<{ inviteUrl: string; expiresInHours: number }>('POST', '/api/admin/owners/invite', { email, role }),
  changeRole: (id: string, role: OwnerRow['role']) => request<{ ok: true }>('PATCH', `/api/admin/owners/${id}/role`, { role }),
  disableOwner: (id: string) => request<{ ok: true }>('POST', `/api/admin/owners/${id}/disable`, {}),
  enableOwner: (id: string) => request<{ ok: true }>('POST', `/api/admin/owners/${id}/enable`, {}),
  activity: (before?: string) => request<AuditEntry[]>('GET', `/api/admin/activity${before ? `?before=${before}` : ''}`),
};

/** Save a Blob as a file download (object URL is revoked right after). */
export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
