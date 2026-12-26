import type { Price } from '@/services/products';

// { amount: 59.9, currency: 'TRY' } → "₺59,90" (Turkish format, like the shops)
export const price = (p: Price | null) =>
  p ? p.amount.toLocaleString('tr-TR', { style: 'currency', currency: p.currency }) : '—';
