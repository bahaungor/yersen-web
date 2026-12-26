import { api } from '@/lib/http';
import { queryOptions } from '@tanstack/react-query';

// --- DEFINE & EXPORT TYPES ---
// Shop id (from the API) → name shown on screen
export const SHOPS = { migros: 'Migros', a101: 'A101', carrefoursa: 'CarrefourSA' } as const;
export type Shop = keyof typeof SHOPS;
// hasOwn, not `in`: ?market=toString must not count as a shop
export const isShop = (v: unknown): v is Shop => typeof v === 'string' && Object.hasOwn(SHOPS, v);

export type Price = { amount: number; currency: string };
export type Nutrient = { per100: number | null; ra?: number }; // ra = % of daily intake (some shops only)

export type Product = {
  id: string;
  shop: Shop;
  name: string;
  brand: string | null;
  price: Price | null;
  imageUrl: string | null;
  // what it holds from the visitor's avoid list: [] = none, null = no ingredient list (unknown)
  avoided: string[] | null;
};

// One state the product had. A new one starts when anything in it changes
export type ProductVersion = Pick<Product, 'name' | 'brand' | 'price' | 'imageUrl'> & {
  ingredients: string | null;
  info: Record<string, string>; // other label lines: origin, storage...
  nutrition: Record<string, Nutrient> | null; // energyKcal, fat, sugars... (keys from the scraper)
  firstSeenAt: string;
  lastSeenAt: string;
};

// where an additive sits in `ingredients` (to underline it)
export type Span = { code: string; start: number; end: number };

export type ProductDetail = Product &
  Omit<ProductVersion, 'firstSeenAt'> & {
    url: string; // the product's page at the shop
    detected: string[] | null; // every additive found on the label
    spans: Span[];
    swap: Product | null; // same shop and category, none of the avoid list (only when this one has some)
    history: ProductVersion[]; // newest first
  };

// The list page's URL: /urunler?q=cips&market=migros&sayfa=2&gizle=1
export type ProductFilters = { q?: string; market?: Shop; sayfa?: number; gizle?: boolean };

// -- DEFINE SERVER CALLS & ADD OPTIONAL CANCEL SIGNAL TO GET REQUESTS --
// avoid = the visitor's list (lib/preferences.ts): theirs, so not in the shareable URL
const avoidParam = (avoid: string[]): Record<string, string> => (avoid.length ? { avoid: avoid.join(',') } : {});

// GET /products → 50 per page; hasMore = there is a next page
export const getProducts = ({ q, market, sayfa, gizle }: ProductFilters, avoid: string[], signal?: AbortSignal) => {
  const params: Record<string, string> = {
    ...(q && { q }),
    ...(market && { shop: market }),
    ...(sayfa && { page: String(sayfa) }),
    ...(gizle && { hide: '1' }),
    ...avoidParam(avoid),
  };
  return api<{ items: Product[]; hasMore: boolean }>(`/products?${new URLSearchParams(params)}`, { signal });
};

// → 404 PRODUCT_NOT_FOUND (the error screen shows the server's message)
export const getProduct = (id: string, avoid: string[], signal?: AbortSignal) =>
  api<ProductDetail>(`/products/${encodeURIComponent(id)}?${new URLSearchParams(avoidParam(avoid))}`, { signal });

// POST /products/:id/report → 204 | 400 FIELD_REQUIRED / FIELD_TOO_LONG | 429 TOO_MANY_ATTEMPTS
export const reportProduct = ({ id, message }: { id: string; message: string }) =>
  api<null>(`/products/${encodeURIComponent(id)}/report`, { method: 'POST', json: { message } });

//-- DEFINE QUERIES FOR READS (CACHED/RETRIED/REFRESHED. USED BY LOADER) --
export const productsQuery = (filters: ProductFilters, avoid: string[]) =>
  queryOptions({
    queryKey: ['products', filters, avoid],
    queryFn: ({ signal }) => getProducts(filters, avoid, signal),
  });

export const productQuery = (id: string, avoid: string[]) =>
  queryOptions({
    queryKey: ['products', id, avoid],
    queryFn: ({ signal }) => getProduct(id, avoid, signal),
  });
