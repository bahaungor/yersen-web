import { api } from '@/lib/http';

export type DemoRequest = { name: string; email: string; company: string; message: string };

// POST /api/contact:
//  → 204
//  → 400 FIELD_REQUIRED / FIELD_TOO_LONG / EMAIL_INVALID
//  → 429 TOO_MANY_ATTEMPTS
export const requestDemo = (request: DemoRequest) => api<null>('/contact', { method: 'POST', json: request });