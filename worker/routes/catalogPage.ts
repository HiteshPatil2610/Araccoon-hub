import { z } from 'zod';

// Both catalog endpoints retain their array response shape.
export const catalogPage = {
  page: z.coerce.number().int().min(1).max(10_000_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(1000).default(1000),
};
