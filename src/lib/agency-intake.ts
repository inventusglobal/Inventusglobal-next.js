export const consentVersion = '2026-12-v1';
export const consentText = 'I agree that Inventus Global may use these details to respond to my growth audit request.';
const markets = ['mumbai', 'pnw_us', 'lower_mainland_bc'] as const;
export type Market = typeof markets[number];
export function selectedMarket(value: unknown): Market | '' {
  return markets.find(market => market === value) ?? '';
}

export function attribution(raw: Record<string, unknown>) {
  const source: Record<string, string> = {};
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'msclkid', 'fbclid']) {
    const value = field(raw[key], 200);
    if (value) source[key] = value;
  }
  return source;
}

export type Intake = {
  eventId: string; name: string; email: string; company: string; service: string;
  market: Market; message: string; source: Record<string, string>; isTest: boolean;
};

function field(value: unknown, max: number): string {
  if (typeof value !== 'string' || value.length > max) return '';
  return value.trim();
}

export function validateIntake(input: unknown): Intake | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const v = input as Record<string, unknown>;
  const eventId = field(v.eventId, 36);
  const name = field(v.name, 120);
  const email = field(v.email, 254).toLowerCase();
  const company = field(v.company, 160);
  const service = field(v.service, 80);
  const market = field(v.market, 32);
  const message = field(v.message, 3000);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(eventId)
    || !name || !company || !service || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || !markets.includes(market as Market) || v.consent !== true || v.website) return null;
  const source = { ...attribution(v.source && typeof v.source === 'object' ? v.source as Record<string, unknown> : {}), page: '/growth-audit' };
  return { eventId, name, email, company, service, market: market as Market, message, source, isTest: v.isTest === true };
}
