// The only file that talks to the backend (docs/API.md in sprii-api).
export type Plan = 'starter' | 'agent' | 'pro';
export type Channel = 'whatsapp' | 'telegram';
export type Store = { id: string; slug: string; name: string; plan: Plan; channel: Channel | null; go_live_at: string | null };

const BASE = process.env.NEXT_PUBLIC_API_URL;
const mock = process.env.NEXT_PUBLIC_MOCK_API === '1';
let token = '';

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

export const api = {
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
