// The only file that talks to the backend (docs/API.md in sprii-api).
export type Plan = 'starter' | 'agent' | 'pro';
export type Channel = 'whatsapp' | 'telegram';
export type Store = { id: string; slug: string; name: string; plan: Plan; channel: Channel | null; go_live_at: string | null };

const BASE = process.env.NEXT_PUBLIC_API_URL;
const mock = process.env.NEXT_PUBLIC_MOCK_API === '1';
let token = '';

export type Product = { slug: string; name: string; category: string; priceNgn: number; discountPriceNgn: number | null; discountTitle?: string | null; photos: string[]; sizes: string[]; description: string; soldOut: boolean };
export type Catalog = { paused: boolean; store: { name: string; slug: string }; categories: { slug: string; name: string }[]; products: Product[] };

const demo = (slug: string): Catalog => ({
  paused: slug === 'paused', store: { name: 'Sample Store', slug },
  categories: [{ slug: 'dresses', name: 'Dresses' }, { slug: 'perfume', name: 'Perfume' }],
  products: ([['wrap-dress','Wrap dress',24500,null],['linen-set','Linen co-ord set',38000,null],['leather-slides','Leather slides',20000,16000],['satin-shirt','Satin shirt',21000,null],['pleated-skirt','Pleated skirt',19500,null],['canvas-tote','Canvas tote',15000,12000],['ribbed-tank','Ribbed tank',8500,null],['wide-leg','Wide-leg trousers',27000,null]] as const)
    .map(([ps, name, priceNgn, discountPriceNgn]) => ({ slug: ps, name, category: 'dresses', priceNgn, discountPriceNgn, discountTitle: discountPriceNgn ? 'Weekend sale' : null, photos: [], sizes: ['S', 'M', 'L'], description: 'Demo product.', soldOut: false })),
});

async function call(path: string, body?: object): Promise<any> {
  if (!BASE) throw new Error('The server address is not set.');
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body) headers['Content-Type'] = 'application/json';
  let res: Response;
  try {
    res = await fetch(BASE + path, { method: body ? 'POST' : 'GET', headers, body: body && JSON.stringify(body) });
  } catch { throw new Error('Could not reach Sprii. Check your connection and try again.'); }
  const data = await res.json().catch(() => null);
  if (res.ok && data?.ok !== false) return data;
  const err = data?.error;
  const wait = err?.retryAfterSeconds;
  throw new Error((err?.message || 'Something went wrong. Try again.') + (wait ? ` Try again in ${Math.ceil(wait / 60)} min.` : ''));
}
const fake = async <T>(v: T) => { await new Promise((r) => setTimeout(r, 900)); return v; };

export type Theme = 'bold' | 'clean' | 'soft';
export type OrderLine = { name: string; size: string; qty: number; total: number };
export type Order = { number: string; lines: OrderLine[]; fee: number | null; total: number; bank: string; pay: string };
export const api = {
  // MOCK: the API has no delivery areas or orders yet. Both work on demo data only.
  // MOCK: stores without KYC take bank transfer only. The demo store /s/soft counts as verified.
  paymentMethods(slug: string): string[] {
    return mock && slug === 'soft' ? ['Bank transfer', 'Card', 'Pay on delivery'] : ['Bank transfer'];
  },
  deliveryAreas(_slug: string) {
    return mock ? [{ id: 'yaba', name: 'Yaba', fee: 2500, eta: '1 day' }, { id: 'lekki', name: 'Lekki', fee: 3500, eta: '1 to 2 days' }] : [];
  },
  async placeOrder(_slug: string, o: { lines: OrderLine[]; fee: number | null; [k: string]: unknown }): Promise<Order> {
    if (!mock) throw new Error('Checkout is not connected yet.');
    return fake({ number: 'SP-10482', pay: String(o.pay), lines: o.lines, fee: o.fee, total: o.lines.reduce((n, l) => n + l.total, 0) + (o.fee ?? 0), bank: '[BANK NAME], [ACCOUNT NUMBER] (demo)' });
  },
  // MOCK: the API has no theme or contact details yet. Demo stores /s/bold, /s/clean and /s/soft show each look.
  look(slug: string): { theme: Theme; demo: boolean; hero: string } {
    return { theme: mock && (slug === 'bold' || slug === 'soft') ? slug : 'clean', demo: mock, hero: (mock && process.env.NEXT_PUBLIC_DEMO_HERO) || '' };
  },
  /** Public storefront data. Returns null when there is no such store. */
  async catalog(slug: string): Promise<Catalog | null> {
    if (mock) return demo(slug);
    if (!BASE) throw new Error('The server address is not set.');
    const res = await fetch(`${BASE}/api/public/${encodeURIComponent(slug)}/catalog`, { next: { revalidate: 30 } } as RequestInit);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('Could not load the store.');
    return res.json();
  },
  async sendCode(phone: string) { await (mock ? fake(1) : call('/api/signup/start', { phone })); },
  async verifyCode(phone: string, code: string) {
    if (mock) { if (await fake(code === '000000')) throw new Error('That code is wrong or has expired.'); return; }
    token = (await call('/api/signup/verify', { phone, code })).token;
  },
  async myStores(): Promise<Store[]> { return mock ? [] : (await call('/api/me')).stores; },
  async checkSlug(slug: string): Promise<{ available: boolean; reason?: string }> {
    return mock ? fake({ available: slug !== 'adas-closet', reason: 'taken' }) : call('/api/slug/check?slug=' + encodeURIComponent(slug));
  },
  async createStore(s: { name: string; slug: string; plan: Plan; channel?: Channel }): Promise<Store> {
    return mock ? fake({ ...s, id: 'mock', channel: s.channel ?? null, go_live_at: null }) : (await call('/api/stores', s)).store;
  },
  async goLive(id: string) { await (mock ? fake(1) : call(`/api/stores/${id}/go-live`, {})); },
};
