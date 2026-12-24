import { z } from 'zod';
import { ROOM_KEYS, type Room } from './shelves';
import { MAX_SETUP_FINDS } from './setups';
import { productInputSchema } from './schemas';

// Kept apart from setups.ts so the storefront does not load the validator.
const text = (max: number) => z.string().trim().max(max, `Must be at most ${max} characters.`);
const percent = z.number().finite().min(0).max(100).transform(n => Math.round(n * 100) / 100).nullable().default(null);

export const setupInputSchema = z.strictObject({
  title: text(80).min(1, 'Title is required.'),
  line: text(160).default(''),
  story: text(600).default(''),
  room: z.enum(ROOM_KEYS as [Room, ...Room[]]).default('desk'),
  photoUrl: productInputSchema.shape.imageUrl.nullable().default(null),
  photoPublicId: productInputSchema.shape.imagePublicId,
  photoAlt: text(200).default(''),
  status: z.enum(['draft', 'published']).default('draft'),
  items: z.array(z.strictObject({ productId: z.uuid(), x: percent, y: percent, note: text(160).default('') })
    .refine(i => (i.x === null) === (i.y === null), 'A point needs both positions.'))
    .max(MAX_SETUP_FINDS, `A setup holds at most ${MAX_SETUP_FINDS} finds.`)
    .refine(list => new Set(list.map(i => i.productId.toLowerCase())).size === list.length, 'A find can only be listed once.')
    .default([]),
});
export type SetupInput = z.infer<typeof setupInputSchema>;

export const setupOrderSchema = z.strictObject({ ids: z.array(z.uuid()).min(1).max(200).refine(ids => new Set(ids).size === ids.length, 'Each setup can be listed once.') });
export const SETUP_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
