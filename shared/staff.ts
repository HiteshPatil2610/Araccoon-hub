import { z } from 'zod';

export const inviteStaffSchema = z.strictObject({
  email: z.string().trim().toLowerCase().email().max(254),
  role: z.enum(['editor', 'viewer']).default('editor'),
});
export const changeRoleSchema = z.strictObject({ role: z.enum(['admin', 'editor', 'viewer']) });
