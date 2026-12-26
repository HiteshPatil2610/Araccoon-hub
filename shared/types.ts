// Shapes exchanged between the API and the React app.

import type { ProductSpec } from './productCopy';
import type { Tier } from './productFacts';
import type { PriceBand } from './priceBands';

export type ProductStatus = 'draft' | 'published' | 'archived';
export type Device = 'Mobile' | 'Desktop' | 'Tablet';

export const CATEGORIES = [
  'Tech & Gadgets',
  'Desk & Office',
  'Home & Living',
  'Quirky Finds',
  'Fun & Novelty',
] as const;

/** How a product photo sits in its frame: whole, for cut-outs on white, or filling it, for photos of a scene. */
export type ImageFit = 'contain' | 'cover';

/** What visitors see. Affiliate URLs are never exposed — visitors go through /r/:id. */
export interface PublicProduct {
  id: string;
  title: string;
  description: string;
  category: string;
  rating: number;
  reviewCount: number;
  imageUrl: string;
  imageFit: ImageFit;
  badge: string | null;
  pickNote: string | null; // the owner's reason for choosing it, in their own words
  brand: string | null;
  productType: string | null; // narrower than category, e.g. "Mouse"; finds of one type can be compared
  tier: Tier | null; // the owner's judgement (budget / value for money / premium), never a price
  specs: ProductSpec[]; // comparable rows such as { name: 'Weight', value: '99 g' }
  priceBand: PriceBand | null; // from the owner-only Amazon price; never the price itself
  featured: boolean;
  store: string; // e.g. "amazon.in", for the "View on Amazon.in" label
  createdAt: string;
}

/** Whether Amazon still has the listing: 'gone' = Amazon answered "not found"; 'unknown' = could not be told (blocked, short link, error). */
export type ListingStatus = 'ok' | 'gone' | 'unknown';

/** Full record for the owner hub. */
export interface Product extends PublicProduct {
  imagePublicId: string | null;
  affiliateUrl: string;
  affiliateTag: string | null;
  subId: string | null;
  status: ProductStatus;
  sortOrder: number;
  updatedAt: string;
  priceInr: number | null; // Amazon price in whole rupees when last seen
  priceCheckedAt: string | null;
  linkHealthy: boolean; // destination passes the current trusted-host policy
  /** Last listing check; status is null until the link has been checked since it last changed. */
  listing: { status: ListingStatus | null; checkedAt: string | null };
}

export interface ClickRecord {
  id: string;
  productId: string | null;
  productTitle: string;
  category: string;
  occurredAt: string;
  referrer: string;
  device: Device;
  country: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
}

export interface AnalyticsSummary {
  retentionDays?: number;
  range: { from: string; to: string; days: number; timezone: string };
  generatedAt: string;
  totals: {
    clicks: number;
    visitorDays: number; // distinct daily anonymous fingerprints (not people)
    conversions: number;
    conversionRate: number; // percent
    clicksToday: number;
    previousPeriodClicks: number;
  };
  byDay: { date: string; clicks: number; conversions: number }[];
  topProducts: { reportKey: string; productId: string | null; title: string; clicks: number; conversions: number; conversionRate: number; imageUrl: string | null }[];
  breakdowns: {
    category: { key: string; clicks: number; percentage: number }[];
    device: { key: string; clicks: number; percentage: number }[];
    referrer: { key: string; clicks: number; percentage: number }[];
    country: { key: string; clicks: number; percentage: number }[];
  };
  recentClicks: ClickRecord[];
}

export type StaffRole = 'admin' | 'editor' | 'viewer';

export interface OwnerProfile {
  role: StaffRole;
  id: string;
  email: string;
  displayName: string;
  needsPasskey: boolean; // signed in via recovery code — must add a passkey or set a new password
  hasPassword: boolean;
}

export interface PasskeyInfo {
  id: string;
  name: string;
  createdAt: string;
  lastUsedAt: string | null;
  backedUp: boolean;
}

export interface AuditEntry {
  id: string;
  occurredAt: string;
  actor: string | null;
  action: string;
  target: string | null;
  result: 'success' | 'failure';
}

export interface ApiError {
  error: string;
  correlationId?: string;
  fields?: Record<string, string>;
}
