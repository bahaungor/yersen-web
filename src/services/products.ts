import { api } from '@/lib/http';
import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';

// --- DEFINE & EXPORT TYPES ---
// Shop id (from the API) → name shown on screen
export const SHOPS = {
  migros: 'Migros',
  a101: 'A101',
  carrefoursa: 'CarrefourSA',
  sokmarket: 'Şok',
} as const;
export type Shop = keyof typeof SHOPS;
// hasOwn, not `in`: ?market=toString must not count as a shop
export const isShop = (v: unknown): v is Shop => typeof v === 'string' && Object.hasOwn(SHOPS, v);

export type Price = { amount: number; currency: string };
export type Nutrient = { per100: number | null; ra?: number }; // ra = % of daily intake (some shops only)

export type Product = {
  id: string;
  shop: Shop; // the cheapest shop selling it (or the chosen market's)
  name: string;
  brand: string | null;
  price: Price | null;
  imageUrl: string | null;
  // what it holds from the visitor's list, ready to show ("Palm yağı + 2 katkı"): '' = none, null = no ingredient list
  avoided: string | null;
};

// The product's label: one for every shop selling it
export type Label = {
  ingredients: string | null;
  info: Record<string, string>; // other label lines: allergens, origin, storage...
  nutrition: Record<string, Nutrient> | null; // energyKcal, fat, sugars... (keys from the scraper)
};

// One version of the label. changed = the label really changed (not just a more complete reading of it)
export type LabelVersion = Label & { changed: boolean; firstSeenAt: string };

// One shop selling it
export type Listing = { shop: Shop; price: Price | null };

// where an item from the visitor's list sits in `ingredients` (to underline it)
export type Span = { start: number; end: number };

export type ProductDetail = Product &
  Label & {
    listings: Listing[]; // cheapest first
    found: string[]; // names of what it holds from the visitor's list
    spans: Span[];
    lastSeenAt: string; // when a shop page was last read
    swap: Product | null; // same shop and category, none of the avoid list (only when this one has some)
    history: LabelVersion[]; // newest first
  };

// The list page's URL: /urunler?q=cips&market=migros&gizle=true
export type ProductFilters = { q?: string; market?: Shop; gizle?: boolean };

// -- DEFINE SERVER CALLS & ADD OPTIONAL CANCEL SIGNAL TO GET REQUESTS --
// avoid = the groups the visitor avoids (lib/preferences.ts): theirs, so not in the shareable URL
const avoidParam = (avoid: string[]): Record<string, string> =>
  avoid.length ? { avoid: avoid.join(',') } : {};

// GET /products → 50 per page; hasMore = there is a next page
export const getProducts = (
  { q, market, gizle }: ProductFilters,
  avoid: string[],
  page: number,
  signal?: AbortSignal,
) => {
  const params: Record<string, string> = {
    ...(q && { q }),
    ...(market && { shop: market }),
    page: String(page),
    ...(gizle && { hide: '1' }),
    ...avoidParam(avoid),
  };
  return api<{ items: Product[]; hasMore: boolean }>(`/products?${new URLSearchParams(params)}`, {
    signal,
  });
};

// → 404 PRODUCT_NOT_FOUND (the error screen shows the server's message)
export const getProduct = (id: string, avoid: string[], signal?: AbortSignal) =>
  api<ProductDetail>(
    `/products/${encodeURIComponent(id)}?${new URLSearchParams(avoidParam(avoid))}`,
    { signal },
  );

// form = message + the bot check's field (components/turnstile)
// POST /products/:id/report → 204 | 400 FIELD_REQUIRED / FIELD_TOO_LONG | 403 BOT_CHECK_FAILED | 429 TOO_MANY_ATTEMPTS
export const reportProduct = (id: string, form: FormData) =>
  api<null>(`/products/${encodeURIComponent(id)}/report`, {
    method: 'POST',
    json: Object.fromEntries(form),
  });

//-- DEFINE QUERIES FOR READS (CACHED/RETRIED/REFRESHED. USED BY LOADER) --
// Pages load while scrolling, 10 at most (= 500 products, the API's limit too): after that, searching is faster.
// Products change monthly: never re-fetch all loaded pages in the background
export const productsQuery = (filters: ProductFilters, avoid: string[]) =>
  infiniteQueryOptions({
    queryKey: ['products', filters, avoid] as const,
    queryFn: ({ pageParam, signal }) => getProducts(filters, avoid, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (last, pages) =>
      last.hasMore && pages.length < 10 ? pages.length + 1 : undefined,
    staleTime: Infinity,
  });

export const productQuery = (id: string, avoid: string[]) =>
  queryOptions({
    queryKey: ['products', id, avoid],
    queryFn: ({ signal }) => getProduct(id, avoid, signal),
  });
