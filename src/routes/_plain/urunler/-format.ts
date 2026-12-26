import type { Price } from '@/services/products';

// { amount: 59.9, currency: 'TRY' } → "₺59,90" (Turkish format, like the shops)
export const price = (p: Price | null) =>
  p ? p.amount.toLocaleString('tr-TR', { style: 'currency', currency: p.currency }) : '—';

// "Acılı 107 g" → number and unit joined by a no-break space, so "g" never ends up alone on the next line
export const productName = (name: string) =>
  name.replace(/(\d) (?=(?:kg|g|ml|cl|L)(?!\p{L}))/gu, '$1\u00a0');
