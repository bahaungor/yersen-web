import { api } from '@/lib/http';

export const CONTACT = 'crew@greenide.com';

// POST /api/contact:
//  → 204
//  → 400 FIELD_REQUIRED / FIELD_TOO_LONG / EMAIL_INVALID
//  → 403 BOT_CHECK_FAILED
//  → 429 TOO_MANY_ATTEMPTS
export const sendMessage = (form: FormData) =>
  api<null>('/contact', { method: 'POST', json: Object.fromEntries(form) });
