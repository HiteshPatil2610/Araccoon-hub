import { z } from 'zod';
import { isHomeLayout } from './homeLayout';
import { SITE_TEXT_KEYS, siteTextField, type SiteTextKey, type SiteTextPatch } from './siteText';

// One line of plain text: no control characters or line breaks.
const PLAIN = /^[^\p{Cc}]*$/u;
const line = (max: number) => z.string().trim().min(1, 'Enter some text, or reset to the default.').max(max, `Use ${max} characters or fewer.`)
  .regex(PLAIN, 'Use plain text on one line.');
// Optional slots: empty clears the slot (stored as a reset).
const optionalLine = (max: number) => z.string().trim().max(max, `Use ${max} characters or fewer.`)
  .regex(PLAIN, 'Use plain text on one line.');
// A site path (not protocol-relative, no backslashes) or an https:// address.
export const SAFE_LINK = /^(?:\/(?![/\\])[^\s\\]*|https:\/\/[^\s/\\]+(?:\/[^\s\\]*)?)$/;
const optionalLink = (max: number) => optionalLine(max)
  .refine(v => !v || SAFE_LINK.test(v), 'Use a site path such as /articles or a full https:// address.');

const optionalEmail = (max: number) => optionalLine(max)
  .refine(v => !v || z.email().safeParse(v).success, 'Enter a full email address, or leave it empty.');

function fieldSchema(key: SiteTextKey) {
  const f = siteTextField(key);
  if (f.layout) return z.string().refine(isHomeLayout, 'That order could not be read. Reload and try again.').nullable().optional();
  const base = f.link ? optionalLink(f.max) : f.email ? optionalEmail(f.max) : f.optional ? optionalLine(f.max) : line(f.max);
  return base.transform(v => v || null).nullable().optional();
}

/** PUT body: a value sets the text, null (or empty, for optional slots) resets it to the default. */
export const siteTextPatchSchema: z.ZodType<SiteTextPatch> = z.strictObject(
  Object.fromEntries(SITE_TEXT_KEYS.map(k => [k, fieldSchema(k)])),
) as unknown as z.ZodType<SiteTextPatch>;
